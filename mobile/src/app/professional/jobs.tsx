import {
  formatLocation,
  formatShortId,
  formatTimestamp,
  getProfessionalAssignedRequests,
  transitionRequestStatus,
  type OperationalRequest,
  type PriorityLevel,
} from '@/lib/operations';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

const FILTERS = ['All', 'Urgent', 'Normal', 'Low'] as const;
type PriorityFilter = (typeof FILTERS)[number];

export default function ProfessionalJobsScreen() {
  const [jobs, setJobs] = useState<OperationalRequest[]>([]);
  const [filter, setFilter] = useState<PriorityFilter>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const result = await getProfessionalAssignedRequests();
        if (!cancelled) {
          setJobs(result.requests.filter((item) => item.rawStatus === 'assigned'));
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load assigned jobs.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadJobs = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await getProfessionalAssignedRequests();
      setJobs(result.requests.filter((item) => item.rawStatus === 'assigned'));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load assigned jobs.'
      );
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const handleStartJob = async (job: OperationalRequest) => {
    setBusyJobId(job.id);
    try {
      await transitionRequestStatus(
        job.id,
        'in_progress',
        'Professional started work'
      );
      await reloadJobs(true);
    } catch (err) {
      Alert.alert(
        'Could not start job',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setBusyJobId(null);
    }
  };

  const filteredJobs = useMemo(
    () =>
      filter === 'All'
        ? jobs
        : jobs.filter((job) => job.priority === (filter as PriorityLevel)),
    [filter, jobs]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reloadJobs(true)}
            tintColor="#2878E5"
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>PROFESSIONAL WORKSPACE</Text>
            <Text style={styles.heading}>Assigned queue</Text>
            <Text style={styles.subtitle}>
              New university-assigned requests awaiting commencement.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="briefcase-outline" size={23} color="#2878E5" />
          </View>
        </View>

        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View>
              <Text style={styles.overviewLabel}>READY TO START</Text>
              <Text style={styles.overviewNumber}>{jobs.length}</Text>
              <Text style={styles.overviewCaption}>
                University-assigned requests in your queue
              </Text>
            </View>
            <View style={styles.overviewIcon}>
              <Ionicons name="clipboard-outline" size={29} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.overviewDivider} />

          <View style={styles.overviewBottom}>
            <Ionicons
              name="shield-checkmark-outline"
              size={15}
              color="#C5D6EA"
            />
            <Text style={styles.overviewNote}>
              Only work assigned by university operators appears here.
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Filter by priority</Text>
          <Text style={styles.resultCount}>{filteredJobs.length} shown</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((item) => {
            const active = filter === item;

            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                activeOpacity={0.8}
                style={[styles.filterButton, active && styles.activeFilter]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Assigned requests</Text>
          <Text style={styles.listCaption}>Newest first</Text>
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color="#2878E5" />
            <Text style={styles.emptySubtitle}>Loading your assignments...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Ionicons name="alert-circle-outline" size={35} color="#D34E4E" />
            <Text style={styles.emptyTitle}>Could not load queue</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => void reloadJobs(false)}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredJobs.length > 0 ? (
          <View style={styles.jobList}>
            {filteredJobs.map((job) => {
              const isBusy = busyJobId === job.id;

              return (
                <View style={styles.jobCard} key={job.id}>
                  <View style={styles.jobTop}>
                    <View style={styles.jobIcon}>
                      <Ionicons
                        name="construct-outline"
                        size={23}
                        color="#2878E5"
                      />
                    </View>

                    <View style={styles.jobInfo}>
                      <Text style={styles.jobTitle}>{job.title}</Text>
                      <Text style={styles.jobId}>
                        {`${formatShortId(job.id)} \u00B7 ${job.serviceName}`}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.priorityBadge,
                        job.priority === 'Urgent'
                          ? styles.urgentBadge
                          : job.priority === 'Normal'
                            ? styles.normalBadge
                            : styles.lowBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityText,
                          job.priority === 'Urgent'
                            ? styles.urgentText
                            : job.priority === 'Normal'
                              ? styles.normalText
                              : styles.lowText,
                        ]}
                      >
                        {job.priority}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.locationRow}>
                    <Ionicons
                      name="location-outline"
                      size={15}
                      color="#8995A6"
                    />
                    <Text style={styles.location}>
                      {formatLocation(job.building, job.room)}
                    </Text>
                  </View>

                  <View style={styles.locationRow}>
                    <Ionicons name="time-outline" size={15} color="#8995A6" />
                    <Text style={styles.location}>
                      {formatTimestamp(job.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.descriptionBox}>
                    <Text style={styles.descriptionLabel}>ISSUE DETAILS</Text>
                    <Text style={styles.description}>{job.description}</Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.startButton, isBusy && styles.disabledButton]}
                    onPress={() => void handleStartJob(job)}
                    disabled={isBusy}
                  >
                    {isBusy ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons
                          name="play-outline"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text style={styles.startButtonText}>Start Work</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="briefcase-outline" size={35} color="#8995A6" />
            <Text style={styles.emptyTitle}>No new assignments</Text>
            <Text style={styles.emptySubtitle}>
              Assigned jobs waiting to start will appear here.
            </Text>
          </View>
        )}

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
    paddingTop: 15,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  heading: {
    color: '#172943',
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 6,
  },
  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewCard: {
    backgroundColor: '#173D70',
    borderRadius: 20,
    padding: 19,
  },
  overviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overviewLabel: {
    color: '#BBD2ED',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  overviewNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 7,
  },
  overviewCaption: {
    color: '#C5D6EA',
    fontSize: 10,
    marginTop: 3,
  },
  overviewIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#315781',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewDivider: {
    height: 1,
    backgroundColor: '#355985',
    marginVertical: 15,
  },
  overviewBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  overviewNote: {
    color: '#C5D6EA',
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 15,
    fontWeight: '800',
  },
  resultCount: {
    color: '#8995A6',
    fontSize: 10,
  },
  filterRow: {
    gap: 9,
    paddingBottom: 3,
  },
  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E9EDF3',
  },
  activeFilter: {
    backgroundColor: '#2878E5',
    borderColor: '#2878E5',
  },
  filterText: {
    color: '#718096',
    fontSize: 10,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 13,
  },
  listCaption: {
    color: '#8995A6',
    fontSize: 10,
  },
  jobList: {
    gap: 12,
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 17,
    padding: 15,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  jobIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    color: '#26364F',
    fontSize: 13,
    fontWeight: '800',
  },
  jobId: {
    color: '#9AA5B4',
    fontSize: 9,
    marginTop: 5,
    fontWeight: '600',
  },
  priorityBadge: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  urgentBadge: {
    backgroundColor: '#FCEAEA',
  },
  normalBadge: {
    backgroundColor: '#FFF4DF',
  },
  lowBadge: {
    backgroundColor: '#E9F7ED',
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  urgentText: {
    color: '#D34E4E',
  },
  normalText: {
    color: '#B17A20',
  },
  lowText: {
    color: '#32945B',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  location: {
    color: '#738198',
    fontSize: 10,
    fontWeight: '600',
  },
  descriptionBox: {
    backgroundColor: '#F7F9FC',
    borderRadius: 11,
    padding: 12,
    marginTop: 13,
  },
  descriptionLabel: {
    color: '#9AA5B4',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  description: {
    color: '#526176',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5,
  },
  startButton: {
    marginTop: 14,
    backgroundColor: '#2878E5',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 35,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    gap: 6,
  },
  emptyTitle: {
    color: '#26364F',
    fontWeight: '800',
    marginTop: 8,
  },
  emptySubtitle: {
    color: '#8995A6',
    fontSize: 11,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 27,
  },
});