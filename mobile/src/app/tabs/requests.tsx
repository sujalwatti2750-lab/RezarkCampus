import {
  getQueuedRequests,
  removeQueuedRequest,
  syncOfflineRequests,
  type QueuedRequestItem,
} from '@/lib/offline-queue';
import { formatShortId } from '@/lib/operations';
import { getRequests, type ServiceRequest } from '@/lib/requests';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { glassSurface, heroGradient, primaryGradient, screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

const filters = ['All', 'Active', 'Completed'] as const;
type Filter = (typeof filters)[number];

function formatDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getCategoryStyle(service: string) {
  const value = service.toLowerCase();

  if (value.includes('electric')) {
    return { icon: 'flash-outline' as const, bg: '#FFF1DA', color: '#C47C16' };
  }
  if (value.includes('plumb')) {
    return { icon: 'water-outline' as const, bg: '#E5F2FF', color: '#2878C7' };
  }
  if (value.includes('clean')) {
    return { icon: 'sparkles-outline' as const, bg: '#E5F6EC', color: '#32945B' };
  }
  if (value.includes('wifi') || value.includes('network')) {
    return { icon: 'wifi-outline' as const, bg: '#F0EAFF', color: '#8056C9' };
  }

  return { icon: 'construct-outline' as const, bg: '#EAF2FF', color: '#2878E5' };
}

function getStatusStyle(status: ServiceRequest['status']) {
  switch (status) {
    case 'Completed':
      return { bg: '#E7F6ED', color: '#27834C' };
    case 'Awaiting Confirmation':
      return { bg: '#F0EAFC', color: '#7754B8' };
    case 'In Progress':
    case 'Assigned':
      return { bg: '#E7F1FF', color: '#2878D5' };
    case 'Approved':
      return { bg: '#EAF5FF', color: '#2878C7' };
    case 'Under Review':
      return { bg: '#FFF4DF', color: '#B47A1C' };
    case 'Disputed':
    case 'Rejected':
      return { bg: '#FCEAEA', color: '#D34E4E' };
    default:
      return { bg: '#F0F2F5', color: '#68778B' };
  }
}

export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState<Filter>('All');
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [queuedItems, setQueuedItems] = useState<QueuedRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    try {
      const pendingBefore = await getQueuedRequests();
      if (pendingBefore.length > 0) {
        await syncOfflineRequests();
      }

      const [pendingAfter, liveRequests] = await Promise.all([
        getQueuedRequests(),
        getRequests(),
      ]);

      setQueuedItems(pendingAfter);
      setRequests(liveRequests);
      setLoadError(null);
    } catch (error) {
      const pending = await getQueuedRequests();
      setQueuedItems(pending);
      setLoadError(
        toFriendlyError(error, 'Unable to refresh live requests right now.')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchAll(false);
    }, [fetchAll])
  );

  const handleManualSync = async () => {
    if (syncingQueue) return;
    setSyncingQueue(true);
    try {
      const summary = await syncOfflineRequests();
      await fetchAll(false);
      if (summary.syncedCount > 0) {
        Alert.alert(
          'Offline requests synced',
          `${summary.syncedCount} queued request(s) uploaded successfully.`
        );
      } else if (summary.remainingCount > 0) {
        Alert.alert(
          'Still waiting for connection',
          'Could not reach campus servers yet. Your drafts remain safely saved.'
        );
      }
    } finally {
      setSyncingQueue(false);
    }
  };

  const handleDiscardQueued = (item: QueuedRequestItem) => {
    Alert.alert(
      'Discard offline draft?',
      `Remove "${item.title}" from the offline outbox?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await removeQueuedRequest(item.clientRequestId);
              setQueuedItems(await getQueuedRequests());
            })();
          },
        },
      ]
    );
  };

  const activeRequests = requests.filter(
    (request) =>
      !['Completed', 'Rejected', 'Cancelled'].includes(request.status)
  );

  const completedRequests = requests.filter(
    (request) => request.status === 'Completed'
  );

  const filteredRequests = requests.filter((request) => {
    if (selectedFilter === 'Active') {
      return !['Completed', 'Rejected', 'Cancelled'].includes(request.status);
    }
    if (selectedFilter === 'Completed') return request.status === 'Completed';
    return true;
  });

  const openCreateRequest = () => router.navigate('/tabs/create-request');
  const openRequest = (requestId: string) => {
    router.push({
      pathname: '/tabs/request-details',
      params: { requestId },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <FadeIn style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 16) + 88 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchAll(true)}
            tintColor="#2878E5"
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>CAMPUS SERVICES</Text>
            <Text style={styles.heading}>My requests</Text>
            <Text style={styles.subtitle}>
              Track live requests and offline drafts.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openCreateRequest}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={25} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {queuedItems.length > 0 ? (
          <View style={styles.offlineBox}>
            <View style={styles.offlineHeader}>
              <View style={styles.offlineTitleRow}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color="#B45309"
                />
                <Text style={styles.offlineTitle}>
                  Pending offline sync ({queuedItems.length})
                </Text>
              </View>

              <TouchableOpacity
                style={styles.syncNowBtn}
                onPress={() => void handleManualSync()}
                disabled={syncingQueue}
              >
                {syncingQueue ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.syncNowText}>Sync now</Text>
                )}
              </TouchableOpacity>
            </View>

            {queuedItems.map((item) => (
              <View key={item.clientRequestId} style={styles.queuedCard}>
                <View style={styles.queuedInfo}>
                  <Text style={styles.queuedTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.queuedSub}>
                    {`${item.building} \u00B7 ${item.room} \u00B7 ${item.priority}`}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleDiscardQueued(item)}
                  style={styles.discardBtn} hitSlop={TAP_HIT_SLOP}
                >
                  <Ionicons name="trash-outline" size={16} color="#B45309" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryEyebrow}>YOUR ACTIVITY</Text>
              <Text style={styles.summaryHeading}>Request overview</Text>
            </View>
            <View style={styles.summaryIcon}>
              <Ionicons name="clipboard-outline" size={21} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{requests.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{activeRequests.length}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{completedRequests.length}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text style={styles.sectionTitle}>All activity</Text>
          <View style={styles.filterRow}>
            {filters.map((filter) => {
              const active = selectedFilter === filter;
              const count =
                filter === 'All'
                  ? requests.length
                  : filter === 'Active'
                    ? activeRequests.length
                    : completedRequests.length;

              return (
                <TouchableOpacity
                  key={filter}
                  style={[styles.filterButton, active && styles.filterActive]}
                  onPress={() => setSelectedFilter(filter)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.filterTextActive,
                    ]}
                  >
                    {filter}
                  </Text>
                  <Text
                    style={[
                      styles.filterCount,
                      active && styles.filterCountActive,
                    ]}
                  >
                    {count}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Recent requests</Text>
          <Text style={styles.countText}>
            {loading ? 'Loading' : `${filteredRequests.length} requests`}
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#2878E5" />
            <Text style={styles.loadingText}>Loading your requests...</Text>
          </View>
        ) : loadError && requests.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cloud-offline-outline" size={34} color="#D34E4E" />
            <Text style={styles.emptyTitle}>Could not load requests</Text>
            <Text style={styles.emptySubtitle}>{loadError}</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => void fetchAll(true)}
            >
              <Text style={styles.emptyButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredRequests.length > 0 ? (
          <View style={styles.requestList}>
            {filteredRequests.map((request) => {
              const category = getCategoryStyle(request.service);
              const status = getStatusStyle(request.status);

              return (
                <TouchableOpacity
                  key={request.id}
                  style={styles.requestCard}
                  activeOpacity={0.85}
                  onPress={() => openRequest(request.id)}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.requestIcon,
                        { backgroundColor: category.bg },
                      ]}
                    >
                      <Ionicons
                        name={category.icon}
                        size={23}
                        color={category.color}
                      />
                    </View>

                    <View style={styles.requestInfo}>
                      <Text style={styles.requestTitle} numberOfLines={1}>
                        {request.title}
                      </Text>
                      <Text style={styles.categoryText}>{request.service}</Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color="#A5AFBD"
                    />
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.detailsRow}>
                    <View>
                      <Text style={styles.metaLabel}>REFERENCE</Text>
                      <Text style={styles.metaValue}>
                        {formatShortId(request.id)}
                      </Text>
                    </View>
                    <View style={styles.dateColumn}>
                      <Text style={styles.metaLabel}>SUBMITTED</Text>
                      <Text style={styles.metaValue}>
                        {formatDate(request.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardBottom}>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: status.bg },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: status.color },
                        ]}
                      />
                      <Text
                        style={[styles.statusText, { color: status.color }]}
                      >
                        {request.status}
                      </Text>
                    </View>
                    <Text style={styles.viewDetails}>View details</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="file-tray-outline" size={32} color="#6683AA" />
            </View>
            <Text style={styles.emptyTitle}>No requests yet</Text>
            <Text style={styles.emptySubtitle}>
              Submit a new request or scan a room QR sticker to get started.
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={openCreateRequest}
            >
              <Text style={styles.emptyButtonText}>Create request</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      </FadeIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC', ...screenBackground },
  container: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 38 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heading: {
    color: '#17253C',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 5,
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 4,
  },
  addButton: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#2878E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    gap: 10,
  },
  offlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offlineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  offlineTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  syncNowBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  syncNowText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  queuedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 11,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    ...glassSurface,
  },
  queuedInfo: { flex: 1, paddingRight: 8 },
  queuedTitle: { fontSize: 12, fontWeight: '800', color: '#17253C' },
  queuedSub: { fontSize: 10, color: '#92400E', marginTop: 3 },
  discardBtn: { padding: 6 },
  summaryCard: {
    backgroundColor: '#173D70',
    borderRadius: 20,
    padding: 19,
    ...heroGradient,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryEyebrow: {
    color: '#BBD2ED',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  summaryHeading: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#2B5385',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2B5385',
  },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 28, backgroundColor: '#2B5385' },
  statNumber: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  statLabel: { color: '#C5D6EA', fontSize: 10, marginTop: 3 },
  filterSection: { marginTop: 24 },
  sectionTitle: {
    color: '#17253C',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  filterRow: { flexDirection: 'row', gap: 9 },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    paddingVertical: 11,
    borderRadius: 12,
  },
  filterActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  filterText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  filterTextActive: { color: '#FFFFFF' },
  filterCount: { fontSize: 10, fontWeight: '800', color: '#94A3B8' },
  filterCountActive: { color: '#DCEAFF' },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  listTitle: { color: '#17253C', fontSize: 16, fontWeight: '800' },
  countText: { color: '#8995A6', fontSize: 11 },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    gap: 10,
    ...glassSurface,
  },
  loadingText: { color: '#8995A6', fontSize: 12 },
  requestList: { gap: 12 },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    ...glassSurface,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  requestIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestInfo: { flex: 1 },
  requestTitle: { fontSize: 14, fontWeight: '800', color: '#17253C' },
  categoryText: { fontSize: 11, color: '#8995A6', marginTop: 3 },
  cardDivider: {
    height: 1,
    backgroundColor: '#F0F3F7',
    marginVertical: 13,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  dateColumn: { alignItems: 'flex-end' },
  metaLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9AA5B4',
    letterSpacing: 1,
  },
  metaValue: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: '800' },
  viewDetails: { fontSize: 11, fontWeight: '800', color: '#2878E5' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    ...glassSurface,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#17253C',
    marginTop: 14,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#8995A6',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  emptyButton: {
    marginTop: 16,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
    ...primaryGradient,
  },
  emptyButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});