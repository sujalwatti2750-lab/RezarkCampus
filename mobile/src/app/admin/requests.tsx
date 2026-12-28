import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  assignProfessionalToRequest,
  formatLocation,
  formatShortId,
  formatTimestamp,
  getAdminRequestsData,
  transitionRequestStatus,
  type EligibleProfessional,
  type OperationalRequest,
  type RawRequestStatus,
} from '@/lib/operations';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type FilterTab =
  | 'All'
  | 'Needs Review'
  | 'Assigned'
  | 'In Progress'
  | 'Disputed'
  | 'Completed';

const FILTERS: FilterTab[] = [
  'All',
  'Needs Review',
  'Assigned',
  'In Progress',
  'Disputed',
  'Completed',
];

function getStatusColors(status: RawRequestStatus) {
  switch (status) {
    case 'submitted':
    case 'under_review':
    case 'approved':
      return { color: '#D88A1B', background: '#FFF4DF' };
    case 'assigned':
    case 'in_progress':
    case 'awaiting_confirmation':
      return { color: '#2878E5', background: '#EAF2FF' };
    case 'disputed':
    case 'rejected':
    case 'cancelled':
      return { color: '#D34E4E', background: '#FCEAEA' };
    case 'completed':
    default:
      return { color: '#159B68', background: '#E8F8F1' };
  }
}

export default function AdminRequests() {
  
  const insets = useSafeAreaInsets();
const [requests, setRequests] = useState<OperationalRequest[]>([]);
  const [professionals, setProfessionals] = useState<EligibleProfessional[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterTab>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedRequest, setSelectedRequest] =
    useState<OperationalRequest | null>(null);
  const [selectedProId, setSelectedProId] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const result = await getAdminRequestsData();
        if (!cancelled) {
          setRequests(result.requests);
          setProfessionals(result.professionals);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load requests.'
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

  const reloadRequests = async (showRefreshSpinner = false) => {
    if (showRefreshSpinner) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await getAdminRequestsData();
      setRequests(result.requests);
      setProfessionals(result.professionals);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load requests.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const filteredRequests = useMemo(() => {
    switch (selectedFilter) {
      case 'Needs Review':
        return requests.filter((r) =>
          ['submitted', 'under_review', 'approved'].includes(r.rawStatus)
        );
      case 'Assigned':
        return requests.filter((r) => r.rawStatus === 'assigned');
      case 'In Progress':
        return requests.filter((r) =>
          ['in_progress', 'awaiting_confirmation'].includes(r.rawStatus)
        );
      case 'Disputed':
        return requests.filter((r) => r.rawStatus === 'disputed');
      case 'Completed':
        return requests.filter((r) => r.rawStatus === 'completed');
      case 'All':
      default:
        return requests;
    }
  }, [requests, selectedFilter]);

  const compatibleProfessionals = useMemo(() => {
    if (!selectedRequest) return [];
    return professionals.filter(
      (pro) =>
        selectedRequest.campusId === null ||
        pro.campusId === null ||
        pro.campusId === selectedRequest.campusId
    );
  }, [professionals, selectedRequest]);

  const openReviewModal = (request: OperationalRequest) => {
    setSelectedRequest(request);
    setSelectedProId(request.assignedProfessionalMembershipId);
    setActionNote('');
  };

  const closeReviewModal = () => {
    if (submitting) return;
    setSelectedRequest(null);
    setSelectedProId(null);
    setActionNote('');
  };

  const handleStatusTransition = async (newStatus: RawRequestStatus) => {
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await transitionRequestStatus(selectedRequest.id, newStatus, actionNote);
      setSelectedRequest(null);
      setSelectedProId(null);
      setActionNote('');
      await reloadRequests(true);
    } catch (err) {
      Alert.alert(
        'Status update failed',
        err instanceof Error ? err.message : 'Could not update status.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignProfessional = async () => {
    if (!selectedRequest || !selectedProId) {
      Alert.alert(
        'Select a professional',
        'Choose an active university professional before assigning.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await assignProfessionalToRequest(
        selectedRequest.id,
        selectedProId,
        selectedRequest.rawStatus,
        actionNote
      );
      setSelectedRequest(null);
      setSelectedProId(null);
      setActionNote('');
      await reloadRequests(true);
    } catch (err) {
      Alert.alert(
        'Assignment failed',
        err instanceof Error ? err.message : 'Could not assign request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const canAssign =
    selectedRequest !== null &&
    ['submitted', 'under_review', 'approved', 'assigned'].includes(
      selectedRequest.rawStatus
    );

  const openCount = requests.filter(
    (r) => !['completed', 'rejected', 'cancelled'].includes(r.rawStatus)
  ).length;

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reloadRequests(true)}
            tintColor="#2878E5"
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>ADMIN MANAGEMENT</Text>
            <Text style={styles.heading}>Service Requests</Text>
            <Text style={styles.subtitle}>
              Review, assign, and track university service requests.
            </Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="document-text-outline" size={24} color="#2878E5" />
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL REQUESTS</Text>
            <Text style={styles.summaryValue}>{requests.length}</Text>
            <Text style={styles.summaryCaption}>
              {openCount} open in your institution scope
            </Text>
          </View>
          <View style={styles.summaryIcon}>
            <Ionicons name="clipboard-outline" size={32} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text style={styles.sectionTitle}>Request Queue</Text>
          <Text style={styles.liveLabel}>LIVE DATA</Text>
        </View>

        <StatusBar barStyle="dark-content" />
      <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterRow, { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
        >
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;

            return (
              <TouchableOpacity
                key={filter}
                style={[styles.filterButton, active && styles.activeFilter]}
                onPress={() => setSelectedFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color="#2878E5" />
            <Text style={styles.emptySubtitle}>Loading university queue...</Text>
          </View>
        ) : error ? (
          <View style={styles.stateBox}>
            <Ionicons name="alert-circle-outline" size={38} color="#D34E4E" />
            <Text style={styles.emptyTitle}>Could not load requests</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => void reloadRequests(false)}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredRequests.length === 0 ? (
          <View style={styles.stateBox}>
            <Ionicons name="file-tray-outline" size={40} color="#AAB4C2" />
            <Text style={styles.emptyTitle}>No requests found</Text>
            <Text style={styles.emptySubtitle}>
              There are no requests matching this filter.
            </Text>
          </View>
        ) : (
          filteredRequests.map((request) => {
            const colors = getStatusColors(request.rawStatus);

            return (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.cardTop}>
                  <View style={styles.serviceIcon}>
                    <Ionicons
                      name="construct-outline"
                      size={22}
                      color="#2878E5"
                    />
                  </View>

                  <View style={styles.requestInfo}>
                    <Text style={styles.requestTitle}>{request.title}</Text>
                    <Text style={styles.requestId}>
                      {`${formatShortId(request.id)} \u00B7 ${request.serviceName}`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: colors.background },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: colors.color }]}>
                      {request.statusLabel}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={15} color="#8995A6" />
                  <Text style={styles.detailText}>{request.studentName}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={15} color="#8995A6" />
                  <Text style={styles.detailText}>
                    {formatLocation(request.building, request.room)}
                  </Text>
                </View>

                {request.assignedProfessionalName ? (
                  <View style={styles.detailRow}>
                    <Ionicons
                      name="briefcase-outline"
                      size={15}
                      color="#2878E5"
                    />
                    <Text style={styles.assignedText}>
                      Assigned to: {request.assignedProfessionalName}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={15} color="#8995A6" />
                  <Text style={styles.detailText}>
                    {formatTimestamp(request.createdAt)}
                  </Text>
                </View>

                <View style={styles.cardBottom}>
                  <View style={styles.priorityRow}>
                    <View
                      style={[
                        styles.priorityDot,
                        {
                          backgroundColor:
                            request.priority === 'Urgent'
                              ? '#E34E4E'
                              : request.priority === 'Normal'
                                ? '#E99A25'
                                : '#159B68',
                        },
                      ]}
                    />
                    <Text style={styles.priorityText}>
                      {request.priority} Priority
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.reviewButton}
                    onPress={() => openReviewModal(request)}
                  >
                    <Text style={styles.reviewText}>Manage</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color="#2878E5"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        <Text style={styles.footer}>
          {'University Service Management \u00B7 Admin Panel'}
        </Text>
      </ScrollView>

      <Modal
        visible={selectedRequest !== null}
        animationType="slide"
        transparent
        onRequestClose={closeReviewModal}
      >
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalEyebrow}>
                  {selectedRequest ? formatShortId(selectedRequest.id) : ''}
                </Text>
                <Text style={styles.modalTitle}>
                  {selectedRequest?.title ?? ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeReviewModal}
                disabled={submitting}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color="#172B4D" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {selectedRequest ? (
                <>
                  <Text style={styles.modalDescription}>
                    {selectedRequest.description}
                  </Text>
                  <Text style={styles.modalMeta}>
                    Location:{' '}
                    {formatLocation(
                      selectedRequest.building,
                      selectedRequest.room
                    )}
                  </Text>
                  <Text style={styles.modalMeta}>
                    Current status: {selectedRequest.statusLabel}
                  </Text>

                  <Text style={styles.fieldLabel}>OPERATOR NOTE (OPTIONAL)</Text>
                  <TextInput
                    style={styles.noteInput}
                    placeholder="Add review or assignment instructions..."
                    placeholderTextColor="#9AA5B4"
                    value={actionNote}
                    onChangeText={setActionNote}
                    multiline
                    editable={!submitting}
                  />

                  {canAssign ? (
                    <View style={styles.modalSection}>
                      <Text style={styles.fieldLabel}>
                        ASSIGN UNIVERSITY PROFESSIONAL
                      </Text>

                      {compatibleProfessionals.length === 0 ? (
                        <Text style={styles.helperText}>
                          No active professionals are configured for this campus
                          scope yet.
                        </Text>
                      ) : (
                        <View style={styles.proList}>
                          {compatibleProfessionals.map((pro) => {
                            const selected = selectedProId === pro.membershipId;
                            return (
                              <TouchableOpacity
                                key={pro.membershipId}
                                style={[
                                  styles.proOption,
                                  selected && styles.proOptionSelected,
                                ]}
                                onPress={() =>
                                  setSelectedProId(pro.membershipId)
                                }
                                disabled={submitting}
                              >
                                <Ionicons
                                  name={
                                    selected
                                      ? 'radio-button-on'
                                      : 'radio-button-off'
                                  }
                                  size={18}
                                  color={selected ? '#2878E5' : '#8995A6'}
                                />
                                <Text style={styles.proName}>
                                  {pro.fullName}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}

                      <TouchableOpacity
                        style={[
                          styles.primaryAction,
                          (!selectedProId || submitting) &&
                            styles.disabledButton,
                        ]}
                        onPress={() => void handleAssignProfessional()}
                        disabled={!selectedProId || submitting}
                      >
                        {submitting ? (
                          <ActivityIndicator color="#FFFFFF" />
                        ) : (
                          <Text style={styles.primaryActionText}>
                            {selectedRequest.rawStatus === 'submitted' ||
                            selectedRequest.rawStatus === 'under_review'
                              ? 'Approve & Assign Professional'
                              : selectedRequest.rawStatus === 'assigned'
                                ? 'Reassign Professional'
                                : 'Assign Professional'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  <View style={styles.modalSection}>
                    <Text style={styles.fieldLabel}>WORKFLOW ACTIONS</Text>
                    <View style={styles.actionWrap}>
                      {selectedRequest.rawStatus === 'submitted' ? (
                        <TouchableOpacity
                          style={styles.secondaryAction}
                          onPress={() =>
                            void handleStatusTransition('under_review')
                          }
                          disabled={submitting}
                        >
                          <Text style={styles.secondaryActionText}>
                            Mark Under Review
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {selectedRequest.rawStatus === 'submitted' ||
                      selectedRequest.rawStatus === 'under_review' ? (
                        <TouchableOpacity
                          style={styles.secondaryAction}
                          onPress={() => void handleStatusTransition('approved')}
                          disabled={submitting}
                        >
                          <Text style={styles.secondaryActionText}>
                            Approve Only
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {selectedRequest.rawStatus === 'disputed' ? (
                        <>
                          <TouchableOpacity
                            style={styles.secondaryAction}
                            onPress={() =>
                              void handleStatusTransition('in_progress')
                            }
                            disabled={submitting}
                          >
                            <Text style={styles.secondaryActionText}>
                              Reopen In Progress
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.secondaryAction}
                            onPress={() =>
                              void handleStatusTransition('completed')
                            }
                            disabled={submitting}
                          >
                            <Text style={styles.secondaryActionText}>
                              Mark Completed
                            </Text>
                          </TouchableOpacity>
                        </>
                      ) : null}

                      {selectedRequest.rawStatus === 'awaiting_confirmation' ? (
                        <TouchableOpacity
                          style={styles.secondaryAction}
                          onPress={() =>
                            void handleStatusTransition('completed')
                          }
                          disabled={submitting}
                        >
                          <Text style={styles.secondaryActionText}>
                            Confirm Completed
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {['submitted', 'under_review', 'approved'].includes(
                        selectedRequest.rawStatus
                      ) ? (
                        <TouchableOpacity
                          style={styles.dangerAction}
                          onPress={() => void handleStatusTransition('rejected')}
                          disabled={submitting}
                        >
                          <Text style={styles.dangerActionText}>Reject</Text>
                        </TouchableOpacity>
                      ) : null}

                      {[
                        'submitted',
                        'under_review',
                        'approved',
                        'assigned',
                        'in_progress',
                      ].includes(selectedRequest.rawStatus) ? (
                        <TouchableOpacity
                          style={styles.dangerAction}
                          onPress={() =>
                            void handleStatusTransition('cancelled')
                          }
                          disabled={submitting}
                        >
                          <Text style={styles.dangerActionText}>Cancel</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 1.4,
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 11,
    color: '#8995A6',
    marginTop: 5,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    backgroundColor: '#2878E5',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  summaryLabel: {
    color: '#DCEAFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryCaption: {
    color: '#E7F0FF',
    fontSize: 11,
    marginTop: 3,
  },
  summaryIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: '#5595EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B4D',
  },
  liveLabel: {
    color: '#159B68',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 16,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },
  activeFilter: {
    backgroundColor: '#2878E5',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#65748A',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestInfo: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },
  requestTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172B4D',
  },
  requestId: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F2F6',
    marginVertical: 13,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 9,
  },
  detailText: {
    fontSize: 11,
    color: '#65748A',
    flex: 1,
  },
  assignedText: {
    fontSize: 11,
    color: '#2878E5',
    fontWeight: '700',
    flex: 1,
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    paddingTop: 12,
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 10,
    color: '#65748A',
    fontWeight: '600',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  reviewText: {
    fontSize: 11,
    color: '#2878E5',
    fontWeight: '800',
  },
  stateBox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 16,
    marginTop: 5,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 6,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#8995A6',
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
    textAlign: 'center',
    color: '#8995A6',
    fontSize: 10,
    marginTop: 18,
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalHeaderText: {
    flex: 1,
    paddingRight: 12,
  },
  modalEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 4,
  },
  closeButton: {
    padding: 4,
  },
  modalDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: '#475569',
    marginBottom: 10,
  },
  modalMeta: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    minHeight: 70,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#172B4D',
  },
  modalSection: {
    marginTop: 6,
  },
  helperText: {
    fontSize: 12,
    color: '#8995A6',
    marginBottom: 10,
  },
  proList: {
    gap: 8,
    marginBottom: 12,
  },
  proOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  proOptionSelected: {
    borderColor: '#2878E5',
    backgroundColor: '#EAF2FF',
  },
  proName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#172B4D',
  },
  primaryAction: {
    backgroundColor: '#2878E5',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  actionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 16,
  },
  secondaryAction: {
    backgroundColor: '#EAF2FF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryActionText: {
    color: '#2878E5',
    fontSize: 12,
    fontWeight: '700',
  },
  dangerAction: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  dangerActionText: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '700',
  },
});