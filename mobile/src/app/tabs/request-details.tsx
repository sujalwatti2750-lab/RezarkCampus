import {
  formatShortId,
  getRequestEvidencePhotos,
  transitionRequestStatus,
  type RequestAttachmentPhoto,
} from '@/lib/operations';
import { getRequestById, type ServiceRequest } from '@/lib/requests';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { glassSurface, primaryGradient, screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

const STAGES: {
  status: ServiceRequest['status'];
  title: string;
  description: string;
}[] = [
  {
    status: 'Submitted',
    title: 'Request submitted',
    description: 'Your request has been logged with your university.',
  },
  {
    status: 'Under Review',
    title: 'Under review',
    description: 'An authorised campus operator is reviewing your request.',
  },
  {
    status: 'Approved',
    title: 'Request approved',
    description: 'Approved for campus service fulfilment.',
  },
  {
    status: 'Assigned',
    title: 'Professional assigned',
    description: 'A university professional has been assigned to handle this.',
  },
  {
    status: 'In Progress',
    title: 'Service in progress',
    description: 'Work is currently underway.',
  },
  {
    status: 'Awaiting Confirmation',
    title: 'Awaiting your confirmation',
    description: 'Review the completed work and confirm or dispute resolution.',
  },
  {
    status: 'Completed',
    title: 'Service completed',
    description: 'Resolution confirmed and recorded.',
  },
];

const STATUS_ORDER: ServiceRequest['status'][] = STAGES.map((s) => s.status);

function getStatusStyle(status: ServiceRequest['status']) {
  switch (status) {
    case 'Completed':
      return {
        color: '#27834C',
        background: '#E5F5EB',
        icon: 'checkmark-circle-outline' as const,
        heading: 'Service completed',
        description: 'Your campus service request has been resolved and closed.',
      };
    case 'Awaiting Confirmation':
      return {
        color: '#7754B8',
        background: '#F0EAFC',
        icon: 'help-circle-outline' as const,
        heading: 'Confirm your resolution',
        description:
          'The assigned professional marked this issue ready. Confirm if fixed, or dispute to escalate to campus operators.',
      };
    case 'In Progress':
      return {
        color: '#2878D5',
        background: '#E5F0FF',
        icon: 'construct-outline' as const,
        heading: 'Work is underway',
        description: 'The assigned professional is actively working on this request.',
      };
    case 'Assigned':
      return {
        color: '#2878E5',
        background: '#EAF2FF',
        icon: 'person-outline' as const,
        heading: 'Professional assigned',
        description: 'A university professional has been assigned and will begin soon.',
      };
    case 'Approved':
      return {
        color: '#2878C7',
        background: '#E5F2FF',
        icon: 'checkmark-circle-outline' as const,
        heading: 'Your request is approved',
        description: 'Approved by campus administration and awaiting assignment.',
      };
    case 'Under Review':
      return {
        color: '#B47A1C',
        background: '#FFF3DD',
        icon: 'time-outline' as const,
        heading: 'Being reviewed by campus',
        description: 'The campus team is currently reviewing your request.',
      };
    case 'Disputed':
      return {
        color: '#D34E4E',
        background: '#FCEAEA',
        icon: 'alert-circle-outline' as const,
        heading: 'Resolution disputed',
        description:
          'Your dispute has been sent back to university operators for follow-up.',
      };
    case 'Rejected':
      return {
        color: '#D34E4E',
        background: '#FCEAEA',
        icon: 'close-circle-outline' as const,
        heading: 'Request rejected',
        description: 'This request could not be approved by campus administration.',
      };
    case 'Cancelled':
      return {
        color: '#68778B',
        background: '#EFF2F6',
        icon: 'ban-outline' as const,
        heading: 'Request cancelled',
        description: 'This request was cancelled and is no longer active.',
      };
    case 'Submitted':
    default:
      return {
        color: '#68778B',
        background: '#EFF2F6',
        icon: 'paper-plane-outline' as const,
        heading: 'Request submitted',
        description: 'Your request has been received and is awaiting review.',
      };
  }
}

function formatDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function RequestDetailsScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const resolvedId = Array.isArray(requestId) ? requestId[0] : requestId;

  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [attachments, setAttachments] = useState<RequestAttachmentPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [disputeNote, setDisputeNote] = useState('');

  useEffect(() => {
    if (!resolvedId) return;

    let isActive = true;

    async function loadInitial() {
      try {
        const [result, photos] = await Promise.all([
          getRequestById(resolvedId),
          getRequestEvidencePhotos(resolvedId),
        ]);

        if (isActive) {
          setRequest(result ?? null);
          setAttachments(photos);
          setLoadError(null);
        }
      } catch (error) {
        if (isActive) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Could not load request details.'
          );
          setRequest(null);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      isActive = false;
    };
  }, [resolvedId]);

  const reloadRequest = async (showRefresh = false) => {
    if (!resolvedId) return;
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [result, photos] = await Promise.all([
        getRequestById(resolvedId),
        getRequestEvidencePhotos(resolvedId),
      ]);
      setRequest(result ?? null);
      setAttachments(photos);
      setLoadError(null);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Could not load request details.'
      );
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const confirmCompleted = async () => {
    if (!request) return;
    setSubmitting(true);
    try {
      await transitionRequestStatus(
        request.id,
        'completed',
        'Student confirmed resolution'
      );
      await reloadRequest(true);
    } catch (error) {
      Alert.alert(
        'Confirmation failed',
        error instanceof Error
          ? error.message
          : 'Could not confirm completion.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmResolution = () => {
    if (!request) return;

    Alert.alert(
      'Confirm resolution?',
      'Mark this service request as completed. Only confirm if the issue has been resolved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Completed',
          onPress: () => {
            void confirmCompleted();
          },
        },
      ]
    );
  };

  const handleSubmitDispute = async () => {
    if (!request) return;
    const reason = disputeNote.trim();
    if (reason.length < 5) {
      Alert.alert(
        'Details required',
        'Briefly explain what is still unresolved so campus operators can follow up.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await transitionRequestStatus(request.id, 'disputed', reason);
      setDisputeModalOpen(false);
      setDisputeNote('');
      await reloadRequest(true);
    } catch (error) {
      Alert.alert(
        'Dispute failed',
        error instanceof Error ? error.message : 'Could not submit dispute.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showLoading = Boolean(resolvedId) && loading;
  const activeRequest = resolvedId ? request : null;
  const currentStage = activeRequest
    ? STATUS_ORDER.indexOf(activeRequest.status)
    : -1;
  const statusStyle = activeRequest ? getStatusStyle(activeRequest.status) : null;
  const isTerminalException =
    activeRequest !== null &&
    ['Disputed', 'Rejected', 'Cancelled'].includes(activeRequest.status);

  return (
    <>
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

        {showLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#2878E5" />
            <Text style={styles.stateText}>Loading request details...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.centerState}>
            <Ionicons name="alert-circle-outline" size={38} color="#D34E4E" />
            <Text style={styles.emptyTitle}>Could not load request</Text>
            <Text style={styles.stateText}>{loadError}</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => void reloadRequest(false)}
            >
              <Text style={styles.primaryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : !activeRequest || !statusStyle ? (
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
              This request could not be found in your active university account.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace('/tabs/requests')}
            >
              <Text style={styles.primaryButtonText}>Back to My Requests</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FadeIn style={{ flex: 1 }}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void reloadRequest(true)}
                tintColor="#2878E5"
              />
            }
          >
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>CAMPUS SERVICE TRACKING</Text>
              <Text style={styles.pageTitle}>Track your request</Text>
              <Text style={styles.pageSubtitle}>
                Pull down anytime for live status updates.
              </Text>
            </View>

            <View style={styles.statusCard}>
              <View style={styles.statusTop}>
                <View style={styles.statusIcon}>
                  <Ionicons
                    name={statusStyle.icon}
                    size={26}
                    color={statusStyle.color}
                  />
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: statusStyle.background },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      { color: statusStyle.color },
                    ]}
                  >
                    {activeRequest.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.statusHeading}>{statusStyle.heading}</Text>
              <Text style={styles.statusDescription}>
                {statusStyle.description}
              </Text>

              <View style={styles.requestIdBox}>
                <View>
                  <Text style={styles.requestIdLabel}>REQUEST REFERENCE</Text>
                  <Text style={styles.requestId}>
                    {formatShortId(activeRequest.id)}
                  </Text>
                </View>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color="#C9DDF7"
                />
              </View>
            </View>

            {activeRequest.status === 'Awaiting Confirmation' ? (
              <View style={styles.confirmationCard}>
                <Text style={styles.confirmationTitle}>Action required</Text>
                <Text style={styles.confirmationSubtitle}>
                  Has your campus issue been fixed satisfactorily?
                </Text>

                <View style={styles.confirmationActions}>
                  <TouchableOpacity
                    style={[
                      styles.confirmButton,
                      submitting && styles.disabledButton,
                    ]}
                    onPress={handleConfirmResolution}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.confirmButtonText}>
                        Confirm Resolved
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.disputeButton,
                      submitting && styles.disabledButton,
                    ]}
                    onPress={() => setDisputeModalOpen(true)}
                    disabled={submitting}
                  >
                    <Text style={styles.disputeButtonText}>Dispute Issue</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Request information</Text>
              <Ionicons
                name="document-text-outline"
                size={19}
                color="#8190A5"
              />
            </View>

            <View style={styles.infoCard}>
              <DetailRow label="Service category" value={activeRequest.service} />
              <DetailRow label="Request title" value={activeRequest.title} />
              <DetailRow label="Building / Block" value={activeRequest.building} />
              <DetailRow label="Room number" value={activeRequest.room} />
              <DetailRow label="Priority" value={activeRequest.priority} />
              <DetailRow
                label="Submitted on"
                value={formatDate(activeRequest.createdAt)}
              />
              <DetailRow
                label="Evidence photos"
                value={
                  attachments.length > 0
                    ? `${attachments.length} attached`
                    : 'None attached'
                }
                last
              />
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Ionicons name="reader-outline" size={19} color="#8190A5" />
            </View>

            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>
                {activeRequest.description || 'No description provided.'}
              </Text>
            </View>

            {attachments.length > 0 ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Evidence photos</Text>
                  <Ionicons name="images-outline" size={19} color="#8190A5" />
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.photoRow}
                >
                  {attachments.map((photo) => (
                    <View key={photo.id} style={styles.photoCard}>
                      <Image
                        source={{ uri: photo.signedUrl }}
                        style={styles.photoImage}
                        resizeMode="cover"
                      />
                      <Text style={styles.photoCaption}>
                        {photo.attachmentType.toUpperCase()}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : null}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Progress timeline</Text>
                <Text style={styles.sectionSubtitle}>
                  Verified university service workflow stages.
                </Text>
              </View>
              <Ionicons name="git-branch-outline" size={20} color="#8190A5" />
            </View>

            {isTerminalException ? (
              <View style={styles.exceptionBanner}>
                <Ionicons
                  name={statusStyle.icon}
                  size={20}
                  color={statusStyle.color}
                />
                <Text style={styles.exceptionText}>
                  Current state: {activeRequest.status}. {statusStyle.description}
                </Text>
              </View>
            ) : (
              <View style={styles.timelineCard}>
                {STAGES.map((stage, index) => {
                  const completed = currentStage >= 0 && index <= currentStage;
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
                          {completed ? (
                            <Ionicons
                              name="checkmark"
                              size={10}
                              color="#FFFFFF"
                            />
                          ) : null}
                        </View>

                        {index !== STAGES.length - 1 ? (
                          <View
                            style={[
                              styles.timelineLine,
                              index < currentStage && styles.completedLine,
                            ]}
                          />
                        ) : null}
                      </View>

                      <View
                        style={[
                          styles.timelineContent,
                          index === STAGES.length - 1 &&
                            styles.lastTimelineContent,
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

                          {current ? (
                            <View style={styles.currentTag}>
                              <Text style={styles.currentTagText}>CURRENT</Text>
                            </View>
                          ) : null}
                        </View>

                        <Text style={styles.timelineDescription}>
                          {stage.description}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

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
          </FadeIn>
        )}
      </SafeAreaView>

      <Modal
        visible={disputeModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => { if (!submitting) setDisputeModalOpen(false); }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Dispute resolution</Text>
            <Text style={styles.modalSubtitle}>
              Tell your university operations team what is still not fixed.
            </Text>

            <TextInput
              style={styles.disputeInput}
              placeholder="Example: Fan switch was replaced, but speed regulator is still broken..."
              placeholderTextColor="#9AA5B4"
              value={disputeNote}
              onChangeText={setDisputeNote}
              multiline
              editable={!submitting}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelModalButton}
                onPress={() => setDisputeModalOpen(false)}
                disabled={submitting}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitDisputeButton,
                  submitting && styles.disabledButton,
                ]}
                onPress={() => void handleSubmitDispute()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitDisputeText}>Submit Dispute</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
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
    ...screenBackground,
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
    fontSize: 10,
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
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  requestId: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5,
  },
  confirmationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D6C8F5',
    padding: 16,
    marginTop: 16,
    ...glassSurface,
  },
  confirmationTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172943',
  },
  confirmationSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 14,
  },
  confirmationActions: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#159B68',
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  disputeButton: {
    flex: 1,
    backgroundColor: '#FCEAEA',
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center',
  },
  disputeButtonText: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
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
    ...glassSurface,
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
    ...glassSurface,
  },
  descriptionText: {
    fontSize: 12,
    lineHeight: 20,
    color: '#526176',
  },
  photoRow: {
    gap: 12,
  },
  photoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    overflow: 'hidden',
    width: 170,
    ...glassSurface,
  },
  photoImage: {
    width: 170,
    height: 120,
    backgroundColor: '#EAF1FB',
  },
  photoCaption: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    padding: 8,
  },
  exceptionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 15,
  },
  exceptionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: '#475569',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 17,
    paddingBottom: 7,
    ...glassSurface,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 74,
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
    paddingBottom: 18,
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
    fontSize: 9,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 0.6,
  },
  primaryButton: {
    backgroundColor: '#2878E5',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginTop: 22,
    ...primaryGradient,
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
    marginTop: 14,
  },
  backToRequestsText: {
    color: '#2878E5',
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172943',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 14,
  },
  disputeInput: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    minHeight: 90,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#172943',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    marginBottom: 8,
  },
  cancelModalButton: {
    flex: 1,
    backgroundColor: '#EEF2F7',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelModalText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },
  submitDisputeButton: {
    flex: 1,
    backgroundColor: '#D34E4E',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitDisputeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});