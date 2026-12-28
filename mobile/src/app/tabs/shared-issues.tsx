import {
  getSharedCampusIssues,
  toggleRequestUpvote,
  type SharedCampusIssue,
} from '@/lib/governance';
import {
  formatLocation,
  formatRequestStatus,
  formatShortId,
  formatTimestamp,
} from '@/lib/operations';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

export default function SharedIssuesScreen() {
  const insets = useSafeAreaInsets();
  const [issues, setIssues] = useState<SharedCampusIssue[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadIssues = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    try {
      const rows = await getSharedCampusIssues();
      setIssues(rows);
      setError(null);
    } catch (err) {
      setError(
        toFriendlyError(err, 'Unable to load shared campus issues right now.')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadIssues(false);
    }, [loadIssues])
  );

  const buildings = useMemo(() => {
    const unique = Array.from(
      new Set(issues.map((item) => item.building.trim()).filter(Boolean))
    );
    return ['All', ...unique];
  }, [issues]);

  const visibleIssues = useMemo(() => {
    if (selectedBuilding === 'All') return issues;
    return issues.filter((item) => item.building.trim() === selectedBuilding);
  }, [issues, selectedBuilding]);

  const handleToggleUpvote = async (issue: SharedCampusIssue) => {
    if (busyId) return;
    setBusyId(issue.requestId);

    const previousUpvoted = issue.viewerHasUpvoted;
    const optimisticUpvoted = !previousUpvoted;

    setIssues((prev) =>
      prev
        .map((item) =>
          item.requestId === issue.requestId
            ? {
                ...item,
                viewerHasUpvoted: optimisticUpvoted,
                upvoteCount: Math.max(
                  0,
                  item.upvoteCount + (optimisticUpvoted ? 1 : -1)
                ),
              }
            : item
        )
        .sort((a, b) => b.upvoteCount - a.upvoteCount)
    );

    try {
      const confirmedUpvoted = await toggleRequestUpvote({
        requestId: issue.requestId,
        universityId: issue.universityId,
        currentlyUpvoted: previousUpvoted,
      });

      if (confirmedUpvoted !== optimisticUpvoted) {
        await loadIssues(true);
      }
    } catch (err) {
      await loadIssues(true);
      Alert.alert(
        'Upvote failed',
        toFriendlyError(err, 'Could not update upvote. Please try again.')
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={TAP_HIT_SLOP}
        >
          <Ionicons name="arrow-back" size={22} color="#17253C" />
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>
          Shared campus issues
        </Text>
        <TouchableOpacity
          onPress={() => router.navigate('/tabs/create-request')}
          style={styles.newBtn}
          hitSlop={TAP_HIT_SLOP}
        >
          <Text style={styles.newBtnText}>+ Report</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 88 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadIssues(true)}
            tintColor="#2878E5"
          />
        }
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>DUPLICATE DEFLECTION</Text>
          <Text style={styles.heroTitle}>Upvote an existing report</Text>
          <Text style={styles.heroBody}>
            Seeing the same Wi-Fi, water, or electrical fault in your hostel?
            Upvote it so wardens see real demand without duplicate tickets.
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {buildings.map((building) => {
            const active = selectedBuilding === building;
            return (
              <TouchableOpacity
                key={building}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedBuilding(building)}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {building}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color="#2878E5" />
            <Text style={styles.stateText}>Loading shared issues...</Text>
          </View>
        ) : error ? (
          <View style={styles.stateBox}>
            <Ionicons name="alert-circle-outline" size={34} color="#D34E4E" />
            <Text style={styles.stateTitle}>Could not load feed</Text>
            <Text style={styles.stateText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => void loadIssues(true)}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : visibleIssues.length === 0 ? (
          <View style={styles.stateBox}>
            <Ionicons name="flame-outline" size={36} color="#94A3B8" />
            <Text style={styles.stateTitle}>No open shared issues</Text>
            <Text style={styles.stateText}>
              No active campus issues match this filter right now.
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => router.navigate('/tabs/create-request')}
            >
              <Text style={styles.retryText}>Report an issue</Text>
            </TouchableOpacity>
          </View>
        ) : (
          visibleIssues.map((issue) => {
            const isBusy = busyId === issue.requestId;
            return (
              <View key={issue.requestId} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardMetaCol}>
                    <Text style={styles.refText} numberOfLines={1}>
                      {formatShortId(issue.requestId)} · {issue.serviceName}
                    </Text>
                    <Text style={styles.title} numberOfLines={2}>
                      {issue.title}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.upvoteBtn,
                      issue.viewerHasUpvoted && styles.upvoteBtnActive,
                    ]}
                    disabled={isBusy}
                    onPress={() => void handleToggleUpvote(issue)}
                  >
                    <Ionicons
                      name={
                        issue.viewerHasUpvoted ? 'arrow-up' : 'arrow-up-outline'
                      }
                      size={16}
                      color={issue.viewerHasUpvoted ? '#FFFFFF' : '#2878E5'}
                    />
                    <Text
                      style={[
                        styles.upvoteCount,
                        issue.viewerHasUpvoted && styles.upvoteCountActive,
                      ]}
                    >
                      {issue.upvoteCount}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color="#7C899B" />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {formatLocation(issue.building, issue.room)}
                  </Text>
                </View>

                <View style={styles.cardBottom}>
                  <Text style={styles.statusPill} numberOfLines={1}>
                    {formatRequestStatus(issue.rawStatus)} ·{' '}
                    {formatTimestamp(issue.createdAt)}
                  </Text>

                  <TouchableOpacity
                    hitSlop={TAP_HIT_SLOP}
                    onPress={() =>
                      router.push({
                        pathname: '/tabs/request-details',
                        params: { requestId: issue.requestId },
                      })
                    }
                  >
                    <Text style={styles.detailsLink}>Details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  topBar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: '#17253C',
  },
  newBtn: {
    backgroundColor: '#2878E5',
    paddingHorizontal: 12,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 9,
  },
  newBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  content: { padding: 18, gap: 12 },
  heroCard: { backgroundColor: '#173D70', borderRadius: 18, padding: 18 },
  heroEyebrow: {
    color: '#BBD2ED',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 5,
  },
  heroBody: {
    color: '#DCEAFF',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  filterRow: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5ECF5',
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 18,
  },
  chipActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#5A6B82' },
  chipTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#EDF0F5',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardMetaCol: { flex: 1 },
  refText: { fontSize: 10, fontWeight: '700', color: '#8995A6' },
  title: { fontSize: 14, fontWeight: '800', color: '#17253C', marginTop: 3 },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CFE1FC',
    backgroundColor: '#EEF5FF',
  },
  upvoteBtnActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  upvoteCount: { fontSize: 12, fontWeight: '800', color: '#2878E5' },
  upvoteCountActive: { color: '#FFFFFF' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  metaText: { flex: 1, fontSize: 11, color: '#64748B' },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  statusPill: { flex: 1, fontSize: 10, color: '#64748B', fontWeight: '600' },
  detailsLink: { fontSize: 12, fontWeight: '800', color: '#2878E5' },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: { fontSize: 14, fontWeight: '800', color: '#17253C' },
  stateText: { fontSize: 12, color: '#8995A6', textAlign: 'center' },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 10,
  },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});