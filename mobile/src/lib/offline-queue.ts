import { saveRequest, uploadIssuePhoto } from '@/lib/requests';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const QUEUE_KEY = 'rezark:offline-request-queue:v1';
const PHOTO_KEY_PREFIX = 'rezark:offline-photo:';
const MAX_OFFLINE_PHOTO_BASE64_CHARS = 2_200_000; // ~1.6 MB binary safety cap for AsyncStorage

export type QueuedRequestItem = {
  clientRequestId: string;
  title: string;
  service: string;
  serviceId: string | null;
  assetId: string | null;
  description: string;
  building: string;
  room: string;
  priority: 'Low' | 'Normal' | 'Urgent';
  queuedAt: string;
  hasPhoto: boolean;
  photoMimeType: string | null;
  photoExtension: string | null;
  lastError: string | null;
};

export type SyncQueueSummary = {
  syncedCount: number;
  remainingCount: number;
  photoWarnings: number;
};

export function isLikelyNetworkError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`.toLowerCase()
      : String(error ?? '').toLowerCase();

  return (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('timed out') ||
    message.includes('timeout') ||
    message.includes('offline') ||
    message.includes('internet connection') ||
    message.includes('unable to resolve host') ||
    message.includes('fetch failed')
  );
}

async function readQueue(): Promise<QueuedRequestItem[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedRequestItem[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(items: QueuedRequestItem[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

export async function getQueuedRequests(): Promise<QueuedRequestItem[]> {
  return readQueue();
}

export async function enqueueOfflineRequest(input: {
  clientRequestId?: string;
  title: string;
  service: string;
  serviceId?: string | null;
  assetId?: string | null;
  description: string;
  building: string;
  room: string;
  priority: 'Low' | 'Normal' | 'Urgent';
  photo?: {
    base64: string;
    mimeType: string;
    extension: string;
  } | null;
}): Promise<{ item: QueuedRequestItem; photoSkippedForSize: boolean }> {
  const clientRequestId = input.clientRequestId || Crypto.randomUUID();
  let hasPhoto = false;
  let photoSkippedForSize = false;
  let photoMimeType: string | null = null;
  let photoExtension: string | null = null;

  if (input.photo?.base64) {
    if (input.photo.base64.length <= MAX_OFFLINE_PHOTO_BASE64_CHARS) {
      await AsyncStorage.setItem(
        `${PHOTO_KEY_PREFIX}${clientRequestId}`,
        input.photo.base64
      );
      hasPhoto = true;
      photoMimeType = input.photo.mimeType;
      photoExtension = input.photo.extension;
    } else {
      photoSkippedForSize = true;
    }
  }

  const item: QueuedRequestItem = {
    clientRequestId,
    title: input.title.trim(),
    service: input.service.trim(),
    serviceId: input.serviceId ?? null,
    assetId: input.assetId ?? null,
    description: input.description.trim(),
    building: input.building.trim(),
    room: input.room.trim(),
    priority: input.priority,
    queuedAt: new Date().toISOString(),
    hasPhoto,
    photoMimeType,
    photoExtension,
    lastError: null,
  };

  const current = await readQueue();
  const deduped = current.filter((q) => q.clientRequestId !== clientRequestId);
  await writeQueue([item, ...deduped]);

  return { item, photoSkippedForSize };
}

export async function removeQueuedRequest(
  clientRequestId: string
): Promise<void> {
  const current = await readQueue();
  await writeQueue(current.filter((q) => q.clientRequestId !== clientRequestId));
  await AsyncStorage.removeItem(`${PHOTO_KEY_PREFIX}${clientRequestId}`);
}

export async function syncOfflineRequests(): Promise<SyncQueueSummary> {
  const queue = await readQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0, photoWarnings: 0 };
  }

  let syncedCount = 0;
  let photoWarnings = 0;
  const remaining: QueuedRequestItem[] = [];

  for (const item of queue) {
    try {
      const created = await saveRequest({
        title: item.title,
        service: item.service,
        serviceId: item.serviceId,
        assetId: item.assetId,
        clientRequestId: item.clientRequestId,
        description: item.description,
        building: item.building,
        room: item.room,
        priority: item.priority,
        photoAttached: item.hasPhoto,
      });

      if (item.hasPhoto && item.photoMimeType && item.photoExtension) {
        try {
          const base64 = await AsyncStorage.getItem(
            `${PHOTO_KEY_PREFIX}${item.clientRequestId}`
          );
          if (base64) {
            await uploadIssuePhoto(
              created.id,
              base64,
              item.photoMimeType,
              item.photoExtension
            );
          }
        } catch {
          photoWarnings += 1;
        }
      }

      await AsyncStorage.removeItem(`${PHOTO_KEY_PREFIX}${item.clientRequestId}`);
      syncedCount += 1;
    } catch (error) {
      remaining.push({
        ...item,
        lastError:
          error instanceof Error ? error.message : 'Waiting for connection',
      });
    }
  }

  await writeQueue(remaining);

  return {
    syncedCount,
    remainingCount: remaining.length,
    photoWarnings,
  };
}
export function isNetworkError(err: unknown): boolean {
  const message =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';

  const normalized = message.toLowerCase();
  return (
    normalized.includes('network request failed') ||
    normalized.includes('failed to fetch') ||
    normalized.includes('fetch failed') ||
    normalized.includes('networkerror') ||
    normalized.includes('no internet') ||
    normalized.includes('timed out') ||
    normalized.includes('econnrefused')
  );
}