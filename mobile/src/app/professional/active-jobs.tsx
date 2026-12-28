import {
  formatLocation,
  formatShortId,
  formatTimestamp,
  getProfessionalAssignedRequests,
  transitionRequestStatus,
  uploadCompletionPhoto,
  type OperationalRequest,
  type RawRequestStatus,
} from '@/lib/operations';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FILTERS = [
  'All',
  'Assigned',
  'In Progress',
  'Awaiting Confirmation',
  'Completed',
] as const;

type StatusFilter = (typeof FILTERS)[number];

function extractAfterPhotoMeta(asset: ImagePicker.ImagePickerAsset) {
  const rawExt =
    asset.fileName?.split('.').pop()?.toLowerCase() ||
    asset.uri.split('.').pop()?.split('?')[0].toLowerCase() ||
    'jpg';
  const extension = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt)
    ? rawExt
    : 'jpg';
  const mimeType =
    asset.mimeType?.toLowerCase() ||
    (extension === 'png'
      ? 'image/png'
      : extension === 'webp'
        ? 'image/webp'
        : 'image/jpeg');
  return { extension, mimeType };
}

function getStatusStyle(status: RawRequestStatus) {
  switch (status) {
    case 'assigned':
      return {
        backgroundColor: '#EAF2FF',
        color: '#2878E5',
        icon: 'clipboard-outline' as const,
        helper: 'Tap Start Work when you begin on site.',
      };
    case 'in_progress':
      return {
        backgroundColor: '#FFF3E5',
        color: '#C47C16',
        icon: 'time-outline' as const,
        helper: 'Attach an after-photo when fixed to submit for confirmation.',
      };
    case 'awaiting_confirmation':
      return {
        backgroundColor: '#F0EAFC',
        color: '#7754B8',
        icon: 'hourglass-outline' as const,
        helper: 'Waiting for student or operator confirmation.',
      };
    case 'disputed':
      return {
        backgroundColor: '#FCEAEA',
        color: '#D34E4E',
        icon: 'alert-circle-outline' as const,
        helper: 'Disputed - awaiting operator review.',
      };
    default:
      return {
        backgroundColor: '#E8F7ED',
        color: '#32945B',
        icon: 'checkmark-circle-outline' as const,
        helper: 'Service request resolved.',
      };
  }
}

export default function ActiveJobsScreen() {
  const [jobs, setJobs] = useState<OperationalRequest[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    job: OperationalRequest;
    targetStatus: 'in_progress' | 'awaiting_confirmation';
  } | null>(null);
  const [progressNote, setProgressNote] = useState('');
  const [afterPhoto, setAfterPhoto] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const result = await getProfessionalAssignedRequests();
        if (!cancelled) {
          setJobs(result.requests);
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
      setJobs(result.requests);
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

  const filteredJobs = useMemo(() => {
    switch (filter) {
      case 'Assigned':
        return jobs.filter((job) => job.rawStatus === 'assigned');
      case 'In Progress':
        return jobs.filter((job) => job.rawStatus === 'in_progress');
      case 'Awaiting Confirmation':
        return jobs.filter((job) => job.rawStatus === 'awaiting_confirmation');
      case 'Completed':
        return jobs.filter((job) => job.rawStatus === 'completed');
      case 'All':
      default:
        return jobs;
    }
  }, [filter, jobs]);

  const counts = useMemo(
    () => ({
      all: jobs.length,
      assigned: jobs.filter((job) => job.rawStatus === 'assigned').length,
      progress: jobs.filter((job) => job.rawStatus === 'in_progress').length,
      completed: jobs.filter((job) => job.rawStatus === 'completed').length,
    }),
    [jobs]
  );

  const openActionModal = (
    job: OperationalRequest,
    targetStatus: 'in_progress' | 'awaiting_confirmation'
  ) => {
    setPendingAction({ job, targetStatus });
    setProgressNote('');
    setAfterPhoto(null);
  };

  const closeActionModal = () => {
    if (submitting) return;
    setPendingAction(null);
    setProgressNote('');
    setAfterPhoto(null);
  };

  const handlePickAfterPhoto = async (source: 'camera' | 'library') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Allow camera or photo access to attach proof of completed work.'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.7,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.7,
              base64: true,
            });

      if (result.canceled || !result.assets.length) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert('Photo error', 'Could not read image data. Try again.');
        return;
      }
      setAfterPhoto(asset);
    } catch {
      Alert.alert('Photo error', 'Could not capture completion photo.');
    }
  };

  const confirmTransition = async () => {
    if (!pendingAction) return;

    const requiresPhoto =
      pendingAction.targetStatus === 'awaiting_confirmation';

    if (requiresPhoto && !afterPhoto?.base64) {
      Alert.alert(
        'After-photo required',
        'Please attach a completion photo before submitting for student confirmation.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (requiresPhoto && afterPhoto?.base64) {
        const meta = extractAfterPhotoMeta(afterPhoto);
        await uploadCompletionPhoto(
          pendingAction.job.id,
          pendingAction.job.universityId,
          afterPhoto.base64,
          meta.mimeType,
          meta.extension
        );
      }

      await transitionRequestStatus(
        pendingAction.job.id,
        pendingAction.targetStatus,
        progressNote
      );
      setPendingAction(null);
      setProgressNote('');
      setAfterPhoto(null);
      await reloadJobs(true);
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update job status.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isCompletionModal =
    pendingAction?.targetStatus === 'awaiting_confirmation';
  const canConfirm = !submitting && (!isCompletionModal || Boolean(afterPhoto));

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void reloadJobs(true)}
              tintColor="#216BD0"
            />
          }
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
              <Text style={styles.heading}>Active jobs</Text>
              <Text style={styles.subtitle}>
                Your assigned campus service work
              </Text>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons name="briefcase-outline" size={23} color="#216BD0" />
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={styles.summaryLabel}>ASSIGNED SERVICE JOBS</Text>
                <Text style={styles.summaryNumber}>{counts.all}</Text>
                <Text style={styles.summaryCaption}>
                  Live overview of your university assignments
                </Text>
              </View>

              <View style={styles.summaryIcon}>
                <Ionicons name="clipboard-outline" size={27} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryStats}>
              <View>
                <Text style={styles.statNumber}>{counts.assigned}</Text>
                <Text style={styles.statLabel}>Assigned</Text>
              </View>
              <View>
                <Text style={styles.statNumber}>{counts.progress}</Text>
                <Text style={styles.statLabel}>In progress</Text>
              </View>
              <View>
                <Text style={styles.statNumber}>{counts.completed}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Job overview</Text>
            <Text style={styles.sectionCaption}>FILTER BY STATUS</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}
          >
            {FILTERS.map((item) => (
              <TouchableOpacity
                key={item}
                activeOpacity={0.8}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterChip,
                  filter === item && styles.activeFilterChip,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === item && styles.activeFilterText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Service assignments</Text>
            <Text style={styles.countText}>{filteredJobs.length} found</Text>
          </View>

          {loading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color="#216BD0" />
              <Text style={styles.emptySubtitle}>Loading assignments...</Text>
            </View>
          ) : error ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="alert-circle-outline"
                size={38}
                color="#D34E4E"
              />
              <Text style={styles.emptyTitle}>Could not load jobs</Text>
              <Text style={styles.emptySubtitle}>{error}</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => void reloadJobs(false)}
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredJobs.length > 0 ? (
            filteredJobs.map((job) => {
              const status = getStatusStyle(job.rawStatus);

              return (
                <View key={job.id} style={styles.jobCard}>
                  <View style={styles.jobTop}>
                    <View style={styles.jobIcon}>
                      <Ionicons
                        name="construct-outline"
                        size={23}
                        color="#216BD0"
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
                        styles.statusBadge,
                        { backgroundColor: status.backgroundColor },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: status.color }]}>
                        {job.statusLabel}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.description}>{job.description}</Text>

                  <View style={styles.detailRow}>
                    <Ionicons name="person-outline" size={16} color="#8A97A8" />
                    <Text style={styles.detailText}>{job.studentName}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color="#8A97A8"
                    />
                    <Text style={styles.detailText}>
                      {formatLocation(job.building, job.room)}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color="#8A97A8"
                    />
                    <Text style={styles.detailText}>
                      {formatTimestamp(job.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.jobFooter}>
                    <View
                      style={[
                        styles.statusIcon,
                        { backgroundColor: status.backgroundColor },
                      ]}
                    >
                      <Ionicons
                        name={status.icon}
                        size={16}
                        color={status.color}
                      />
                    </View>
                    <Text style={styles.footerStatus}>{status.helper}</Text>
                  </View>

                  {job.rawStatus === 'assigned' ? (
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openActionModal(job, 'in_progress')}
                    >
                      <Text style={styles.actionButtonText}>Start Work</Text>
                    </TouchableOpacity>
                  ) : null}

                  {job.rawStatus === 'in_progress' ? (
                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={() =>
                        openActionModal(job, 'awaiting_confirmation')
                      }
                    >
                      <Text style={styles.actionButtonText}>
                        Attach After-Photo &amp; Mark Ready
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="file-tray-outline" size={38} color="#9AA8BA" />
              <Text style={styles.emptyTitle}>No jobs found</Text>
              <Text style={styles.emptySubtitle}>
                There are no assigned jobs under this status.
              </Text>
            </View>
          )}

          <Text style={styles.footer}>POWERED BY REZARK CAMPUS</Text>
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={pendingAction !== null}
        animationType="slide"
        transparent
        onRequestClose={closeActionModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {isCompletionModal
                ? 'Submit for student confirmation'
                : 'Start service work'}
            </Text>
            <Text style={styles.modalSubtitle}>
              {pendingAction
                ? `${formatShortId(pendingAction.job.id)} \u00B7 ${pendingAction.job.title}`
                : ''}
            </Text>

            {isCompletionModal ? (
              <View style={styles.proofBlock}>
                <Text style={styles.proofLabel}>
                  COMPLETION PROOF PHOTO (REQUIRED) *
                </Text>

                {afterPhoto ? (
                  <View style={styles.proofPreviewWrap}>
                    <Image
                      source={{ uri: afterPhoto.uri }}
                      style={styles.proofPreview}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setAfterPhoto(null)}
                      disabled={submitting}
                    >
                      <Text style={styles.removePhotoText}>Change photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.photoPickerRow}>
                    <TouchableOpacity
                      style={styles.photoPickerBtn}
                      onPress={() => void handlePickAfterPhoto('camera')}
                      disabled={submitting}
                    >
                      <Ionicons
                        name="camera-outline"
                        size={18}
                        color="#216BD0"
                      />
                      <Text style={styles.photoPickerText}>Take photo</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.photoPickerBtn}
                      onPress={() => void handlePickAfterPhoto('library')}
                      disabled={submitting}
                    >
                      <Ionicons
                        name="image-outline"
                        size={18}
                        color="#216BD0"
                      />
                      <Text style={styles.photoPickerText}>From gallery</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : null}

            <TextInput
              style={styles.noteInput}
              placeholder={
                isCompletionModal
                  ? 'Describe what was fixed for the student and operator...'
                  : 'Optional note (e.g., arrived at block, inspecting fault)...'
              }
              placeholderTextColor="#9AA5B4"
              value={progressNote}
              onChangeText={setProgressNote}
              multiline
              editable={!submitting}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelModalButton}
                onPress={closeActionModal}
                disabled={submitting}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmModalButton,
                  !canConfirm && styles.disabledButton,
                ]}
                onPress={() => void confirmTransition()}
                disabled={!canConfirm}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.confirmModalText}>
                    {isCompletionModal ? 'Upload & Submit' : 'Confirm Update'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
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
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 7,
  },
  heading: {
    color: '#17253C',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 12,
    marginTop: 6,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: '#216BD0',
    borderRadius: 20,
    padding: 19,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#D8E8FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryCaption: {
    color: '#E0EDFF',
    fontSize: 10,
    marginTop: 3,
  },
  summaryIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#FFFFFF30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#FFFFFF35',
    marginVertical: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#D8E8FF',
    fontSize: 10,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#17253C',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCaption: {
    color: '#9AA6B5',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  filterList: {
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
  },
  activeFilterChip: {
    backgroundColor: '#216BD0',
    borderColor: '#216BD0',
  },
  filterText: {
    color: '#64738A',
    fontSize: 11,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 23,
    marginBottom: 13,
  },
  countText: {
    color: '#8995A6',
    fontSize: 11,
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 17,
    padding: 15,
    marginBottom: 13,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  jobIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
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
    color: '#A0ABBA',
    fontSize: 9,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  description: {
    color: '#66758A',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 15,
    marginBottom: 9,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  detailText: {
    color: '#7C899B',
    fontSize: 10,
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: '#EDF0F5',
    marginTop: 15,
    paddingTop: 13,
  },
  statusIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerStatus: {
    color: '#66758A',
    fontSize: 10,
    fontWeight: '600',
    flex: 1,
  },
  actionButton: {
    marginTop: 14,
    backgroundColor: '#216BD0',
    borderRadius: 11,
    paddingVertical: 12,
    alignItems: 'center',
  },
  completeButton: {
    marginTop: 14,
    backgroundColor: '#159B68',
    borderRadius: 11,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 6,
  },
  emptyTitle: {
    color: '#26364F',
    fontSize: 15,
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
    backgroundColor: '#216BD0',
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
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 27,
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
    color: '#17253C',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 14,
  },
  proofBlock: {
    marginBottom: 14,
  },
  proofLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#159B68',
    letterSpacing: 1,
    marginBottom: 8,
  },
  photoPickerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 11,
    backgroundColor: '#EAF2FF',
    borderWidth: 1,
    borderColor: '#CFE1FC',
  },
  photoPickerText: {
    color: '#216BD0',
    fontSize: 12,
    fontWeight: '800',
  },
  proofPreviewWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  proofPreview: {
    width: '100%',
    height: 150,
    backgroundColor: '#E2E8F0',
  },
  removePhotoBtn: {
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  removePhotoText: {
    color: '#D34E4E',
    fontSize: 11,
    fontWeight: '800',
  },
  noteInput: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#17253C',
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
  confirmModalButton: {
    flex: 1,
    backgroundColor: '#216BD0',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmModalText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.45,
  },
});