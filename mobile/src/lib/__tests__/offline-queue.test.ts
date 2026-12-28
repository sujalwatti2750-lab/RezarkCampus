import {
  enqueueOfflineRequest,
  getQueuedRequests,
  isLikelyNetworkError,
  removeQueuedRequest,
  syncOfflineRequests,
} from '@/lib/offline-queue';
import { saveRequest, uploadIssuePhoto } from '@/lib/requests';

const mockStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStorage.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStorage.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => '11111111-1111-4111-8111-111111111111'),
}));

jest.mock('@/lib/requests', () => ({
  saveRequest: jest.fn(),
  uploadIssuePhoto: jest.fn(),
}));

const mockedSaveRequest = saveRequest as jest.MockedFunction<typeof saveRequest>;
const mockedUploadIssuePhoto = uploadIssuePhoto as jest.MockedFunction<
  typeof uploadIssuePhoto
>;

describe('offline-queue', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
  });

  test('detects network errors and ignores domain/RLS errors', () => {
    expect(isLikelyNetworkError(new Error('Network request failed'))).toBe(true);
    expect(isLikelyNetworkError(new Error('TypeError: Failed to fetch'))).toBe(
      true
    );
    expect(isLikelyNetworkError(new Error('Request timed out'))).toBe(true);
    expect(
      isLikelyNetworkError(new Error('new row violates row-level security'))
    ).toBe(false);
  });

  test('deduplicates queued items by clientRequestId for idempotency', async () => {
    const id = '22222222-2222-4222-8222-222222222222';

    await enqueueOfflineRequest({
      clientRequestId: id,
      title: 'Broken fan',
      service: 'Electrical repair',
      description: 'Fan not spinning',
      building: 'Hostel Block A',
      room: '204',
      priority: 'Urgent',
    });

    await enqueueOfflineRequest({
      clientRequestId: id,
      title: 'Broken fan (updated)',
      service: 'Electrical repair',
      description: 'Fan not spinning at all',
      building: 'Hostel Block A',
      room: '204',
      priority: 'Urgent',
    });

    const queue = await getQueuedRequests();
    expect(queue).toHaveLength(1);
    expect(queue[0].clientRequestId).toBe(id);
    expect(queue[0].title).toBe('Broken fan (updated)');
  });

  test('skips oversized photo while still queueing request text', async () => {
    const hugeBase64 = 'A'.repeat(2_300_000);

    const result = await enqueueOfflineRequest({
      clientRequestId: '33333333-3333-4333-8333-333333333333',
      title: 'Water leak',
      service: 'Plumbing repair',
      description: 'Pipe leaking near sink',
      building: 'Hostel Block B',
      room: '102',
      priority: 'Normal',
      photo: {
        base64: hugeBase64,
        mimeType: 'image/jpeg',
        extension: 'jpg',
      },
    });

    expect(result.photoSkippedForSize).toBe(true);
    expect(result.item.hasPhoto).toBe(false);
    expect(await getQueuedRequests()).toHaveLength(1);
  });

  test('syncOfflineRequests forwards clientRequestId, uploads photo, and clears storage', async () => {
    const id = '44444444-4444-4444-8444-444444444444';

    await enqueueOfflineRequest({
      clientRequestId: id,
      title: 'Wi-Fi down',
      service: 'Hostel Wi-Fi',
      description: 'No signal in corridor 2',
      building: 'Hostel Block A',
      room: 'Corridor 2',
      priority: 'Urgent',
      photo: {
        base64: 'ZmFrZS1pbWFnZS1ieXRlcw==',
        mimeType: 'image/jpeg',
        extension: 'jpg',
      },
    });

    mockedSaveRequest.mockResolvedValueOnce({
      id: 'srv-req-1',
      title: 'Wi-Fi down',
      service: 'Hostel Wi-Fi',
      description: 'No signal in corridor 2',
      building: 'Hostel Block A',
      room: 'Corridor 2',
      priority: 'Urgent',
      status: 'Submitted',
      photoAttached: true,
      createdAt: new Date().toISOString(),
    });
    mockedUploadIssuePhoto.mockResolvedValueOnce('path/to/photo.jpg');

    const summary = await syncOfflineRequests();

    expect(summary).toEqual({
      syncedCount: 1,
      remainingCount: 0,
      photoWarnings: 0,
    });
    expect(mockedSaveRequest).toHaveBeenCalledWith(
      expect.objectContaining({ clientRequestId: id })
    );
    expect(mockedUploadIssuePhoto).toHaveBeenCalledWith(
      'srv-req-1',
      'ZmFrZS1pbWFnZS1ieXRlcw==',
      'image/jpeg',
      'jpg'
    );
    expect(await getQueuedRequests()).toHaveLength(0);
    expect(mockStorage.has(`rezark:offline-photo:${id}`)).toBe(false);
  });

  test('retains failed items with lastError while clearing succeeded items', async () => {
    await enqueueOfflineRequest({
      clientRequestId: '55555555-5555-4555-8555-555555555555',
      title: 'First request',
      service: 'General maintenance',
      description: 'Door hinge loose',
      building: 'Block C',
      room: '301',
      priority: 'Low',
    });

    await enqueueOfflineRequest({
      clientRequestId: '66666666-6666-4666-8666-666666666666',
      title: 'Second request',
      service: 'General maintenance',
      description: 'Window latch stuck',
      building: 'Block C',
      room: '302',
      priority: 'Normal',
    });

    // Queue is newest-first: Second request is processed first, then First request
    mockedSaveRequest
      .mockResolvedValueOnce({
        id: 'srv-req-2',
        title: 'Second request',
        service: 'General maintenance',
        description: 'Window latch stuck',
        building: 'Block C',
        room: '302',
        priority: 'Normal',
        status: 'Submitted',
        photoAttached: false,
        createdAt: new Date().toISOString(),
      })
      .mockRejectedValueOnce(new Error('Network request failed'));

    const summary = await syncOfflineRequests();

    expect(summary).toEqual({
      syncedCount: 1,
      remainingCount: 1,
      photoWarnings: 0,
    });

    const remaining = await getQueuedRequests();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].clientRequestId).toBe(
      '55555555-5555-4555-8555-555555555555'
    );
    expect(remaining[0].lastError).toBe('Network request failed');
  });

  test('removeQueuedRequest clears both draft and stored photo', async () => {
    const id = '77777777-7777-4777-8777-777777777777';

    await enqueueOfflineRequest({
      clientRequestId: id,
      title: 'Draft to delete',
      service: 'General maintenance',
      description: 'Test draft',
      building: 'Block A',
      room: '101',
      priority: 'Low',
      photo: {
        base64: 'ZmFrZQ==',
        mimeType: 'image/png',
        extension: 'png',
      },
    });

    expect(mockStorage.has(`rezark:offline-photo:${id}`)).toBe(true);

    await removeQueuedRequest(id);

    expect(await getQueuedRequests()).toHaveLength(0);
    expect(mockStorage.has(`rezark:offline-photo:${id}`)).toBe(false);
  });
});