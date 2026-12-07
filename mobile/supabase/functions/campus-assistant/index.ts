
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const GEMINI_MODEL = "gemini-1.5-flash";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const respond = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  try {
    if (req.method !== "POST") {
      return respond({ error: "Method not allowed." }, 405);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

    if (!geminiApiKey) {
      return respond({ error: "AI service is not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required." }, 401);
    }

    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data: { user }, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !user) {
      return respond({ error: "Invalid or expired session." }, 401);
    }

    const body = await req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return respond({ error: "Please send a message." }, 400);
    }

    if (messages.length > 20) {
      return respond({ error: "Too many messages." }, 400);
    }

    const contents = messages.map((message: any) => {
      if (
        !message ||
        !["user", "model"].includes(message.role) ||
        typeof message.text !== "string" ||
        message.text.length > 4000
      ) {
        throw new Error("Invalid message format.");
      }

      return {
        role: message.role,
        parts: [{ text: message.text }],
      };
    });

    const systemInstruction = `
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

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 700,
          },
        }),
      },
    );

    const result = await geminiResponse.json();

    if (!geminiResponse.ok) {
      console.error("Gemini API error:", result);
      return respond({
        error: "AI service is temporarily unavailable. Please try again.",
      }, 502);
    }

    const answer =
      result.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text ?? "")
        .join("")
        .trim();

    if (!answer) {
      return respond({
        error: "I couldn't generate a response. Please try again.",
      }, 502);
    }

    return respond({ reply: answer });
  } catch (error) {
    console.error("Campus assistant error:", error);

    return respond({
      error: "Something went wrong. Please try again.",
    }, 500);
  }
});
