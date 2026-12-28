import { createClient } from "npm:@supabase/supabase-js@2";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:8081",
  "http://localhost:19006",
];

const MAX_BODY_BYTES = 64 * 1024; // 64 KB pre-parse cap
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 4_000;
const MAX_TOTAL_CHARS = 12_000;
const UPSTREAM_TIMEOUT_MS = 20_000;

// Per-isolate sliding-window guard (supplement with Postgres RPC limiter in Sprint 2)
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const userRequestLog = new Map<string, number[]>();

const SYSTEM_INSTRUCTION = `
You are Rezark AI, the intelligent campus assistant
inside the Rezark Campus mobile application.

Your responsibilities:
- Help students understand campus services.
- Explain how to raise and track service requests.
- Help users identify the correct service for their problem.
- Answer general questions in natural English, Hindi or Hinglish.
- Ask follow-up questions when information is missing.
- Be concise, clear, polite and practical.

Important rules:
- Never invent university policies, fees, contacts or service availability.
- You do not currently have access to live student accounts,
  request records or university databases.
- Never claim that you submitted, cancelled or updated a request.
- If you do not know a campus-specific answer, say so honestly.
- For urgent safety issues, advise the student to contact
  university authorities or local emergency services.
- Do not request passwords, OTPs or sensitive personal information.
- You are an AI assistant, not a human university employee.
`;

class HttpError extends Error {
  status: number;
  extraHeaders?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    extraHeaders?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.extraHeaders = extraHeaders;
  }
}

function getAllowedOrigins(): Set<string> {
  const configured = Deno.env.get("ALLOWED_ORIGINS");
  const list = configured
    ? configured.split(",").map((item) => item.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  return new Set(list);
}

function buildCorsHeaders(origin: string | null, allowed: Set<string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (origin && allowed.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (userRequestLog.get(userId) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    userRequestLog.set(userId, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  userRequestLog.set(userId, recent);

  // Prevent unbounded map growth inside long-lived isolates
  if (userRequestLog.size > 2_000) {
    for (const [key, timestamps] of userRequestLog.entries()) {
      const valid = timestamps.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        userRequestLog.delete(key);
      } else {
        userRequestLog.set(key, valid);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

async function readJsonWithByteLimit(req: Request, maxBytes: number): Promise<unknown> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (!Number.isFinite(declaredLength) || declaredLength < 0) {
      throw new HttpError(400, "Invalid Content-Length header.");
    }
    if (declaredLength > maxBytes) {
      throw new HttpError(413, "Request payload is too large.");
    }
  }

  if (!req.body) {
    throw new HttpError(400, "Request body is required.");
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new HttpError(413, "Request payload is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const rawText = new TextDecoder().decode(merged);
  try {
    return JSON.parse(rawText);
  } catch {
    throw new HttpError(400, "Invalid JSON payload.");
  }
}

function validateAndFormatMessages(rawBody: unknown) {
  if (!rawBody || typeof rawBody !== "object" || !("messages" in rawBody)) {
    throw new HttpError(400, "Please send a message.");
  }

  const messages = (rawBody as { messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new HttpError(400, "Please send a message.");
  }

  if (messages.length > MAX_MESSAGES) {
    throw new HttpError(400, `Conversation exceeds ${MAX_MESSAGES} messages.`);
  }

  let totalChars = 0;
  const contents = messages.map((message) => {
    if (!message || typeof message !== "object") {
      throw new HttpError(400, "Invalid message format.");
    }

    const { role, text } = message as { role?: unknown; text?: unknown };
    if (role !== "user" && role !== "model") {
      throw new HttpError(400, "Invalid message role.");
    }
    if (typeof text !== "string") {
      throw new HttpError(400, "Invalid message text.");
    }

    const trimmed = text.trim();
    if (trimmed.length === 0) {
      throw new HttpError(400, "Message cannot be empty.");
    }
    if (trimmed.length > MAX_MESSAGE_CHARS) {
      throw new HttpError(400, `Each message must be under ${MAX_MESSAGE_CHARS} characters.`);
    }

    totalChars += trimmed.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      throw new HttpError(400, "Total conversation length is too large.");
    }

    return {
      role,
      parts: [{ text: trimmed }],
    };
  });

  // Gemini 3.x rejects requests ending with a prefilled model turn
  if (contents[contents.length - 1].role !== "user") {
    throw new HttpError(400, "The latest message must be from the user.");
  }

  return contents;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  const allowedOrigins = getAllowedOrigins();
  const corsHeaders = buildCorsHeaders(origin, allowedOrigins);

  const respond = (
    data: unknown,
    status = 200,
    extraHeaders?: Record<string, string>,
  ) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        ...(extraHeaders ?? {}),
      },
    });

  // Reject disallowed browser origins explicitly; native mobile apps omit Origin
  if (origin && !allowedOrigins.has(origin)) {
    return respond({ error: "Origin not allowed." }, 403);
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return respond({ error: "Method not allowed." }, 405);
    }

    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return respond({ error: "Content-Type must be application/json." }, 415);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const geminiModel = Deno.env.get("GEMINI_MODEL")?.trim() || DEFAULT_GEMINI_MODEL;

    if (!supabaseUrl || !supabaseAnonKey || !geminiApiKey) {
      return respond({ error: "AI service is not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required." }, 401);
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      return respond({ error: "Authentication required." }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return respond({ error: "Invalid or expired session." }, 401);
    }

    const rate = checkRateLimit(user.id);
    if (!rate.allowed) {
      return respond(
        { error: "Too many requests. Please wait a moment and try again." },
        429,
        { "Retry-After": String(rate.retryAfterSec) },
      );
    }

    const body = await readJsonWithByteLimit(req, MAX_BODY_BYTES);
    const contents = validateAndFormatMessages(body);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    let geminiResponse: Response;
    try {
      geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiApiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }],
            },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 700,
            },
          }),
        },
      );
    } catch (fetchErr) {
      if (fetchErr instanceof DOMException && fetchErr.name === "AbortError") {
        return respond(
          { error: "AI service timed out. Please try again." },
          504,
        );
      }
      throw fetchErr;
    } finally {
      clearTimeout(timeoutId);
    }

    let result: {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      error?: { code?: number; status?: string };
    } = {};

    try {
      result = await geminiResponse.json();
    } catch {
      console.error("Gemini API returned non-JSON body", {
        status: geminiResponse.status,
      });
      return respond(
        { error: "AI service is temporarily unavailable. Please try again." },
        502,
      );
    }

    if (!geminiResponse.ok) {
      console.error("Gemini API error", {
        status: geminiResponse.status,
        model: geminiModel,
        errorStatus: result.error?.status ?? "UNKNOWN",
      });
      return respond(
        { error: "AI service is temporarily unavailable. Please try again." },
        502,
      );
    }

    const answer = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!answer) {
      return respond(
        { error: "I couldn't generate a response. Please try again." },
        502,
      );
    }

    return respond({ reply: answer });
  } catch (error) {
    if (error instanceof HttpError) {
      return respond({ error: error.message }, error.status, error.extraHeaders);
    }

    console.error("Campus assistant unexpected error:", error instanceof Error ? error.name : "UnknownError");
    return respond({ error: "Something went wrong. Please try again." }, 500);
  }
});