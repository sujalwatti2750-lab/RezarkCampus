
import { getRequestById, ServiceRequest } from '@/lib/requests';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const stages = [
  {
    status: 'Submitted',
    title: 'Request submitted',
    description: 'Your request has been received.',
  },
  {
    status: 'Under Review',
    title: 'Under review',
    description: 'The campus team is reviewing your request.',
  },
  {
    status: 'Approved',
    title: 'Request approved',
    description: 'Your request has been approved.',
  },
  {
    status: 'In Progress',
    title: 'Service in progress',
    description: 'The professional is working on your request.',
  },
  {
    status: 'Completed',
    title: 'Service completed',
    description: 'Your service request has been completed.',
  },
];

const statusOrder = [
  'Submitted',
  'Under Review',
  'Approved',
  'In Progress',
  'Completed',
];

function getStatusStyle(status: ServiceRequest['status']) {
  switch (status) {
    case 'Completed':
      return {
        color: '#27834C',
        background: '#E5F5EB',
        icon: 'checkmark-circle-outline' as const,
      };
    case 'In Progress':
      return {
        color: '#2878D5',
        background: '#E5F0FF',
        icon: 'construct-outline' as const,
      };
    case 'Approved':
      return {
        color: '#2878C7',
        background: '#E5F2FF',
        icon: 'checkmark-circle-outline' as const,
      };
    case 'Under Review':
      return {
        color: '#B47A1C',
        background: '#FFF3DD',
        icon: 'time-outline' as const,
      };
    default:
      return {
        color: '#68778B',
        background: '#EFF2F6',
        icon: 'paper-plane-outline' as const,
      };
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function RequestDetailsScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();

  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadRequest() {
      setLoading(true);

      try {
        const id = Array.isArray(requestId) ? requestId[0] : requestId;

        if (!id) {
          setRequest(null);
          return;
        }

        const result = await getRequestById(id);

        if (isActive) {
          setRequest(result ?? null);
        }
      } catch (error) {
        console.error('Failed to load request details:', error);

        if (isActive) {
          setRequest(null);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadRequest();

    return () => {
      isActive = false;
    };
  }, [requestId]);

  const currentStage = request
    ? statusOrder.indexOf(request.status)
    : -1;

  const statusStyle = request ? getStatusStyle(request.status) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#172943" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Request details</Text>

        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#2878E5" />
          <Text style={styles.stateText}>Loading request details...</Text>
        </View>
      ) : !request ? (
        <View style={styles.centerState}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="document-text-outline"
              size={34}
              color="#6683AA"
            />
          </View>
          <Text style={styles.emptyTitle}>Request not found</Text>
          <Text style={styles.stateText}>
            This request could not be found on this device.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace('/tabs/requests')}
          >
            <Text style={styles.primaryButtonText}>Back to My Requests</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>CAMPUS SERVICE TRACKING</Text>
            <Text style={styles.pageTitle}>Track your request</Text>
            <Text style={styles.pageSubtitle}>
              Follow the progress of your campus service.
            </Text>
          </View>

          <View style={styles.statusCard}>
            <View style={styles.statusTop}>
              <View style={styles.statusIcon}>
                <Ionicons
                  name={statusStyle!.icon}
                  size={26}
                  color={statusStyle!.color}
                />
              </View>

              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusStyle!.background },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: statusStyle!.color }]}>
                  {request.status}
                </Text>
              </View>
            </View>

            <Text style={styles.statusHeading}>
              {request.status === 'Completed'
                ? 'Service completed'
                : request.status === 'In Progress'
                  ? 'Work is underway'
                  : request.status === 'Approved'
                    ? 'Your request is approved'
                    : request.status === 'Under Review'
                      ? 'Being reviewed by campus'
                      : 'Request successfully submitted'}
            </Text>

            <Text style={styles.statusDescription}>
              {request.status === 'Completed'
                ? 'Your campus service request has been marked complete.'
                : request.status === 'In Progress'
                  ? 'The assigned professional is working on your request.'
                  : request.status === 'Approved'
                    ? 'Your request has been approved by the campus team.'
                    : request.status === 'Under Review'
                      ? 'The campus team is currently reviewing your request.'
                      : 'Your request has been received and is awaiting review.'}
            </Text>

            <View style={styles.requestIdBox}>
              <View>
                <Text style={styles.requestIdLabel}>REQUEST ID</Text>
                <Text style={styles.requestId}>{request.id}</Text>
              </View>
              <Ionicons name="copy-outline" size={18} color="#C9DDF7" />
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Request information</Text>
            <Ionicons name="document-text-outline" size={19} color="#8190A5" />
          </View>

          <View style={styles.infoCard}>
            <DetailRow label="Service category" value={request.service} />
            <DetailRow label="Request title" value={request.title} />
            <DetailRow label="Building / Block" value={request.building} />
            <DetailRow label="Room number" value={request.room} />
            <DetailRow label="Priority" value={request.priority} />
            <DetailRow
              label="Submitted on"
              value={formatDate(request.createdAt)}
            />
            <DetailRow
              label="Photo attached"
              value={request.photoAttached ? 'Yes' : 'No'}
              last
            />
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Ionicons name="reader-outline" size={19} color="#8190A5" />
          </View>

          <View style={styles.descriptionCard}>
            <Text style={styles.descriptionText}>
              {request.description || 'No description provided.'}
            </Text>
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Progress timeline</Text>
              <Text style={styles.sectionSubtitle}>
                Follow each stage of your request.
              </Text>
            </View>
            <Ionicons name="git-branch-outline" size={20} color="#8190A5" />
          </View>

          <View style={styles.timelineCard}>
            {stages.map((stage, index) => {
              const completed = index <= currentStage;
              const current = index === currentStage;

              return (
                <View style={styles.timelineRow} key={stage.status}>
                  <View style={styles.timelineTrack}>
                    <View
                      style={[
                        styles.timelineDot,
                        completed && styles.completedDot,
                        current && styles.currentDot,
                      ]}
                    >
                      {completed && (
                        <Ionicons
                          name="checkmark"
                          size={10}
                          color="#FFFFFF"
                        />
                      )}
                    </View>

                    {index !== stages.length - 1 && (
                      <View
                        style={[
                          styles.timelineLine,
                          index < currentStage && styles.completedLine,
                        ]}
                      />
                    )}
                  </View>

                  <View
                    style={[
                      styles.timelineContent,
                      index === stages.length - 1 && styles.lastTimelineContent,
                    ]}
                  >
                    <View style={styles.timelineTitleRow}>
                      <Text
                        style={[
                          styles.timelineTitle,
                          completed && styles.completedTimelineTitle,
                        ]}
                      >
                        {stage.title}
                      </Text>

                      {current && (
                        <View style={styles.currentTag}>
                          <Text style={styles.currentTagText}>CURRENT</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.timelineDescription}>
                      {stage.description}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.noticeCard}>
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#2878E5"
            />
            <Text style={styles.noticeText}>
              Request status is currently stored locally on this device.
              Live updates from the campus team will be connected when the
              backend is integrated.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backToRequests}
            onPress={() => router.replace('/tabs/requests')}
            activeOpacity={0.85}
          >
            <Ionicons name="arrow-back" size={17} color="#2878E5" />
            <Text style={styles.backToRequestsText}>Back to My Requests</Text>
          </TouchableOpacity>

          <Text style={styles.footer}>REZARK CAMPUS</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || 'Not provided'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  header: {
    height: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  backButton: {
    width: 42,
    height: 42,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172943',
  },
  headerSpacer: {
    width: 42,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 38,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  stateText: {
    fontSize: 12,
    color: '#8793A3',
    textAlign: 'center',
    marginTop: 11,
    lineHeight: 19,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 21,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#17253C',
    marginTop: 17,
  },
  intro: {
    marginBottom: 20,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 7,
  },
  pageTitle: {
    color: '#172943',
    fontSize: 25,
    fontWeight: '800',
  },
  pageSubtitle: {
    color: '#8996A8',
    fontSize: 11,
    marginTop: 6,
  },
  statusCard: {
    backgroundColor: '#173D70',
    borderRadius: 21,
    padding: 19,
    overflow: 'hidden',
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusHeading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 19,
  },
  statusDescription: {
    color: '#C5D6EA',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 7,
  },
  requestIdBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#294F7D',
    borderRadius: 12,
    padding: 13,
    marginTop: 19,
  },
  requestIdLabel: {
    color: '#BBD0E8',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  requestId: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 27,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 5,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    paddingHorizontal: 15,
  },
  detailRow: {
    paddingVertical: 13,
    gap: 5,
  },
  detailBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  detailLabel: {
    fontSize: 10,
    color: '#8995A6',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12,
    color: '#26364F',
    fontWeight: '700',
  },
  descriptionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EDF0F5',
  },
  descriptionText: {
    fontSize: 12,
    lineHeight: 20,
    color: '#526176',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 17,
    paddingBottom: 7,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 79,
  },
  timelineTrack: {
    width: 22,
    alignItems: 'center',
  },
  timelineDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#D9E0E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedDot: {
    backgroundColor: '#2878E5',
  },
  currentDot: {
    borderWidth: 3,
    borderColor: '#C8DEFA',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5EAF1',
    marginVertical: 4,
  },
  completedLine: {
    backgroundColor: '#2878E5',
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 20,
  },
  lastTimelineContent: {
    paddingBottom: 8,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  timelineTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9AA5B4',
  },
  completedTimelineTitle: {
    color: '#26364F',
  },
  timelineDescription: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 5,
    lineHeight: 17,
  },
  currentTag: {
    backgroundColor: '#EAF2FF',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  currentTagText: {
    fontSize: 7,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 0.6,
  },
  noticeCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#EAF2FF',
    padding: 14,
    borderRadius: 13,
    marginTop: 20,
  },
  noticeText: {
    flex: 1,
    fontSize: 10,
    color: '#526D91',
    lineHeight: 17,
  },
  primaryButton: {
    backgroundColor: '#2878E5',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginTop: 22,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  backToRequests: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    marginTop: 10,
  },
  backToRequestsText: {
    color: '#2878E5',
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 15,
  },
});
