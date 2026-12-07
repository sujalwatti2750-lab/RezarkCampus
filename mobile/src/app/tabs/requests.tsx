
import { getRequests, ServiceRequest } from '@/lib/requests';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const filters = ['All', 'Active', 'Completed'] as const;
type Filter = (typeof filters)[number];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-IN', {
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
  if (value.includes('appliance')) {
    return { icon: 'desktop-outline' as const, bg: '#F0EAFF', color: '#8056C9' };
  }
  if (value.includes('carpentry')) {
    return { icon: 'hammer-outline' as const, bg: '#FFF0E8', color: '#C56D3C' };
  }

  return { icon: 'construct-outline' as const, bg: '#EAF2FF', color: '#2878E5' };
}

function getStatusStyle(status: ServiceRequest['status']) {
  switch (status) {
    case 'Completed':
      return { bg: '#E7F6ED', color: '#27834C' };
    case 'In Progress':
      return { bg: '#E7F1FF', color: '#2878D5' };
    case 'Approved':
      return { bg: '#EAF5FF', color: '#2878C7' };
    case 'Under Review':
      return { bg: '#FFF4DF', color: '#B47A1C' };
    default:
      return { bg: '#F0F2F5', color: '#68778B' };
  }
}

export default function RequestsScreen() {
  const [selectedFilter, setSelectedFilter] = useState<Filter>('All');
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRequests = useCallback(async () => {
    try {
      const savedRequests = await getRequests();
      setRequests(savedRequests);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : JSON.stringify(error);

      console.error('REQUESTS DEBUG ERROR:', message, error);
      Alert.alert('Requests Error', message || 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [loadRequests])
  );

  const activeRequests = requests.filter(
    (request) => request.status !== 'Completed'
  );

  const completedRequests = requests.filter(
    (request) => request.status === 'Completed'
  );

  const filteredRequests = requests.filter((request) => {
    if (selectedFilter === 'Active') return request.status !== 'Completed';
    if (selectedFilter === 'Completed') return request.status === 'Completed';
    return true;
  });

  const openExplore = () => router.push('/tabs/explore');
  const openCreateRequest = () => {
  console.log('CREATE REQUEST BUTTON PRESSED');
  router.navigate('/tabs/create-request');
};
  const openRequest = (requestId: string) => {
    router.push({
      pathname: '/tabs/request-details',
      params: { requestId },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>CAMPUS SERVICES</Text>
            <Text style={styles.heading}>My requests</Text>
            <Text style={styles.subtitle}>
              Keep track of your service requests.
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
                      <Text style={styles.categoryText}>
                        {request.service}
                      </Text>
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
                      <Text style={styles.metaLabel}>REQUEST ID</Text>
                      <Text style={styles.metaValue}>{request.id}</Text>
                    </View>
                    <View style={styles.dateColumn}>
                      <Text style={styles.metaLabel}>SUBMITTED</Text>
                      <Text style={styles.metaValue}>
                        {formatDate(request.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardBottom}>
                    <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
                      <View
                        style={[styles.statusDot, { backgroundColor: status.color }]}
                      />
                      <Text style={[styles.statusText, { color: status.color }]}>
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
              <Ionicons
                name="file-tray-outline"
                size={32}
                color="#6683AA"
              />
            </View>
            <Text style={styles.emptyTitle}>
              {selectedFilter === 'All'
                ? 'Nothing here yet'
                : `No ${selectedFilter.toLowerCase()} requests`}
            </Text>
            <Text style={styles.emptyDescription}>
              {selectedFilter === 'All'
                ? 'Your service requests will appear here once you submit one.'
                : 'There are no requests in this category right now.'}
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={openExplore}
              activeOpacity={0.85}
            >
              <Text style={styles.browseButtonText}>Explore services</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={styles.newRequestCard}
          onPress={openExplore}
          activeOpacity={0.85}
        >
          <View style={styles.newRequestIcon}>
            <Ionicons name="add" size={23} color="#2878E5" />
          </View>
          <View style={styles.newRequestInfo}>
            <Text style={styles.newRequestTitle}>Need campus assistance?</Text>
            <Text style={styles.newRequestSubtitle}>
              Browse services and submit a request.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color="#2878E5" />
        </TouchableOpacity>

        <Text style={styles.footer}>REZARK CAMPUS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 13,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.7,
    marginBottom: 7,
  },
  heading: {
    color: '#172943',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8996A8',
    fontSize: 12,
    marginTop: 6,
  },
  addButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#2878E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: '#173D70',
    borderRadius: 21,
    padding: 19,
    overflow: 'hidden',
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryEyebrow: {
    color: '#B8D2F4',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  summaryHeading: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#315A8B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#355985',
  },
  stat: {
    flex: 1,
  },
  statNumber: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
  },
  statLabel: {
    color: '#C0D2E8',
    fontSize: 10,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 35,
    backgroundColor: '#45658C',
    marginHorizontal: 12,
  },
  filterSection: {
    marginTop: 27,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 9,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
  },
  filterActive: {
    backgroundColor: '#2878E5',
    borderColor: '#2878E5',
  },
  filterText: {
    color: '#6D7B90',
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  filterCount: {
    color: '#8A98AA',
    fontSize: 10,
    fontWeight: '700',
  },
  filterCountActive: {
    color: '#DCEBFF',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 27,
    marginBottom: 13,
  },
  listTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
  },
  countText: {
    color: '#8C98A8',
    fontSize: 10,
  },
  requestList: {
    gap: 12,
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 15,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  requestIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestInfo: {
    flex: 1,
  },
  requestTitle: {
    color: '#263750',
    fontSize: 13,
    fontWeight: '800',
  },
  categoryText: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 5,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F0F2F6',
    marginVertical: 14,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateColumn: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    color: '#A0AAB8',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  metaValue: {
    color: '#526178',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 5,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  viewDetails: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '700',
  },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 35,
    alignItems: 'center',
  },
  loadingText: {
    color: '#8995A6',
    fontSize: 12,
    marginTop: 12,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 27,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: '#293951',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 15,
  },
  emptyDescription: {
    color: '#8995A6',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 7,
  },
  browseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#2878E5',
    borderRadius: 12,
    paddingHorizontal: 17,
    paddingVertical: 11,
    marginTop: 19,
  },
  browseButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  newRequestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EAF2FF',
    borderRadius: 16,
    padding: 14,
    marginTop: 22,
  },
  newRequestIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newRequestInfo: {
    flex: 1,
  },
  newRequestTitle: {
    color: '#29446C',
    fontSize: 12,
    fontWeight: '800',
  },
  newRequestSubtitle: {
    color: '#7890B0',
    fontSize: 10,
    marginTop: 4,
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 28,
  },
});
