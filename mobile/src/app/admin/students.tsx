import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import {
  fetchPendingVerifications,
  type PendingStudentVerification,
} from '@/lib/student-verification';

const students = [
  {
    id: 'STU-2026-101',
    name: 'Aarav Sharma',
    course: 'B.Tech CSE',
    year: '1st Year',
    hostel: 'Block A · Room 204',
    phone: '+91 98765 12340',
    status: 'Active',
  },
  {
    id: 'STU-2026-102',
    name: 'Rohan Verma',
    course: 'B.Tech AI & ML',
    year: '1st Year',
    hostel: 'Block B · Room 108',
    phone: '+91 98765 12341',
    status: 'Active',
  },
  {
    id: 'STU-2026-103',
    name: 'Priya Singh',
    course: 'BBA',
    year: '2nd Year',
    hostel: 'Block C · Room 312',
    phone: '+91 98765 12342',
    status: 'Active',
  },
  {
    id: 'STU-2026-104',
    name: 'Karan Patel',
    course: 'B.Tech Mechanical',
    year: '2nd Year',
    hostel: 'Block A · Room 115',
    phone: '+91 98765 12343',
    status: 'Active',
  },
  {
    id: 'STU-2026-105',
    name: 'Neha Gupta',
    course: 'B.Tech CSE',
    year: '3rd Year',
    hostel: 'Block D · Room 220',
    phone: '+91 98765 12344',
    status: 'Inactive',
  },
];

const filters = ['All', 'Active', 'Inactive'];

export default function AdminStudents() {
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Auth & pending GR verification state
  const [universityId, setUniversityId] = useState<string | null>(null);
  const [pendingVerifications, setPendingVerifications] = useState<
    PendingStudentVerification[]
  >([]);
  const [loadingPending, setLoadingPending] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] =
    useState<PendingStudentVerification | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadPendingQueue = useCallback(async () => {
    setPendingError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUniversityId(null);
        setPendingVerifications([]);
        return;
      }

      let activeUnivId = universityId;
      if (!activeUnivId) {
        const { data: membership, error: memError } = await supabase
          .from('university_memberships')
          .select('university_id')
          .eq('user_id', user.id)
          .in('role', ['admin', 'university_operator'])
          .eq('status', 'active')
          .order('is_default', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (memError) {
          throw new Error(memError.message);
        }

        activeUnivId = membership?.university_id ?? null;
        setUniversityId(activeUnivId);
      }

      if (!activeUnivId) {
        setPendingVerifications([]);
        return;
      }

      const rows = await fetchPendingVerifications(activeUnivId);
      setPendingVerifications(rows);
    } catch (err) {
      setPendingError(
        err instanceof Error
          ? err.message
          : 'Could not load pending GR verifications.'
      );
    } finally {
      setLoadingPending(false);
      setRefreshing(false);
    }
  }, [universityId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPendingQueue();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPendingQueue]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPendingQueue();
  };

  const handleApproveVerification = async (
    item: PendingStudentVerification
  ) => {
    if (reviewingId) return;
    setReviewingId(item.id);

    try {
      const { error } = await (supabase.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>
      ) => Promise<{ error: { message: string } | null }>)(
        'review_student_verification',
        {
          p_verification_id: item.id,
          p_decision: 'approved',
          p_review_notes: null,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      setPendingVerifications((prev) =>
        prev.filter((row) => row.id !== item.id)
      );
      Alert.alert(
        'Approved',
        `${item.normalized_gr_number} has been verified, membership activated, and audit event logged.`
      );
    } catch (err) {
      Alert.alert(
        'Approval failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setReviewingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget || reviewingId) return;
    setReviewingId(rejectTarget.id);

    try {
      const { error } = await (supabase.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>
      ) => Promise<{ error: { message: string } | null }>)(
        'review_student_verification',
        {
          p_verification_id: rejectTarget.id,
          p_decision: 'rejected',
          p_review_notes: rejectReason.trim() || null,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      setPendingVerifications((prev) =>
        prev.filter((row) => row.id !== rejectTarget.id)
      );
      setRejectTarget(null);
      setRejectReason('');
      Alert.alert(
        'Rejected',
        'Verification request rejected and logged to audit events.'
      );
    } catch (err) {
      Alert.alert(
        'Rejection failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setReviewingId(null);
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesFilter =
        selectedFilter === 'All' || student.status === selectedFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        student.name.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query) ||
        student.course.toLowerCase().includes(query) ||
        student.hostel.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [selectedFilter, search]);

  const showStudentDetails = (student: (typeof students)[number]) => {
    Alert.alert(
      student.name,
      `Student ID: ${student.id}\nCourse: ${student.course}\nYear: ${student.year}\nHostel: ${student.hostel}\nPhone: ${student.phone}\nStatus: ${student.status}`
    );
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 16) + 12,
            paddingBottom: Math.max(insets.bottom, 16) + 32,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2878E5"
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>ADMIN MANAGEMENT</Text>
            <Text style={styles.heading}>Students</Text>
            <Text style={styles.subtitle}>
              View and manage university student records.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="school-outline" size={25} color="#2878E5" />
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>REGISTERED STUDENTS</Text>
            <Text style={styles.summaryValue}>2,450</Text>
            <Text style={styles.summaryCaption}>
              Across all academic departments
            </Text>
          </View>

          <View style={styles.summaryIcon}>
            <Ionicons name="people" size={30} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>2,380</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#D88A1B' }]}>
              {pendingVerifications.length}
            </Text>
            <Text style={styles.statLabel}>Pending GR</Text>
          </View>
        </View>

        {/* Live Pending GR Verifications Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Pending GR Verifications ({pendingVerifications.length})
          </Text>
          <Text style={styles.liveLabel}>LIVE</Text>
        </View>

        {loadingPending ? (
          <View style={styles.pendingPlaceholder}>
            <ActivityIndicator size="small" color="#2878E5" />
            <Text style={styles.emptySubtitle}>
              Loading pending requests...
            </Text>
          </View>
        ) : pendingError ? (
          <View style={styles.pendingPlaceholder}>
            <Ionicons name="alert-circle-outline" size={28} color="#D64545" />
            <Text style={styles.errorText}>{pendingError}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={loadPendingQueue}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : pendingVerifications.length === 0 ? (
          <View style={styles.pendingEmpty}>
            <Ionicons
              name="checkmark-circle-outline"
              size={24}
              color="#159B68"
            />
            <Text style={styles.pendingEmptyText}>
              No pending GR verification requests.
            </Text>
          </View>
        ) : (
          pendingVerifications.map((item) => {
            const busy = reviewingId === item.id;
            return (
              <View key={item.id} style={styles.pendingCard}>
                <View style={styles.pendingTop}>
                  <View style={styles.pendingInfo}>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {item.profiles?.full_name || 'Student'}
                    </Text>
                    <Text style={styles.studentId}>
                      GR: {item.normalized_gr_number} ·{' '}
                      {item.verification_method}
                    </Text>
                  </View>
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingBadgeText}>Pending</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    style={[styles.rejectBtn, busy && styles.disabledBtn]}
                    disabled={busy}
                    onPress={() => {
                      setRejectTarget(item);
                      setRejectReason('');
                    }}
                  >
                    <Text style={styles.rejectBtnText}>Reject</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.approveBtn, busy && styles.disabledBtn]}
                    disabled={busy}
                    onPress={() => handleApproveVerification(item)}
                  >
                    <Text style={styles.approveBtnText}>
                      {busy ? 'Saving...' : 'Approve'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={styles.sectionTitle}>Student Directory</Text>
          <Text style={styles.demoLabel}>DEMO DATA</Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color="#8995A6" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search name, ID, course or hostel..."
            placeholderTextColor="#AAB4C2"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={19} color="#8995A6" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterRow}>
          {filters.map((filter) => {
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
        </View>

        <Text style={styles.resultCount}>
          {filteredStudents.length} students found
        </Text>

        {filteredStudents.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="school-outline" size={40} color="#AAB4C2" />
            <Text style={styles.emptyTitle}>No students found</Text>
            <Text style={styles.emptySubtitle}>
              Try another search or filter.
            </Text>
          </View>
        ) : (
          filteredStudents.map((student) => (
            <View key={student.id} style={styles.studentCard}>
              <View style={styles.studentTop}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={22} color="#2878E5" />
                </View>

                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <Text style={styles.studentId}>{student.id}</Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        student.status === 'Active' ? '#E8F8F1' : '#FFF4DF',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          student.status === 'Active' ? '#159B68' : '#D88A1B',
                      },
                    ]}
                  >
                    {student.status}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Ionicons name="book-outline" size={15} color="#8995A6" />
                <Text style={styles.detailText}>
                  {student.course} · {student.year}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="location-outline" size={15} color="#8995A6" />
                <Text style={styles.detailText}>{student.hostel}</Text>
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.contactInfo}>
                  <Ionicons name="call-outline" size={14} color="#8995A6" />
                  <Text style={styles.phoneText}>{student.phone}</Text>
                </View>

                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => showStudentDetails(student)}
                >
                  <Text style={styles.viewButtonText}>View Details</Text>
                  <Ionicons name="chevron-forward" size={14} color="#2878E5" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <Text style={styles.footer}>
          University Service Management · Admin Panel
        </Text>
      </ScrollView>

      {/* Reject Reason Modal */}
      <Modal
        visible={rejectTarget !== null}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!reviewingId) setRejectTarget(null);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <Text style={styles.modalTitle}>Reject Verification</Text>
            <Text style={styles.modalSubtitle}>
              GR: {rejectTarget?.normalized_gr_number ?? ''}
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Optional reason for rejection..."
              placeholderTextColor="#9AA5B4"
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              editable={!reviewingId}
            />

            <View style={styles.actionRow}>
              <Pressable
                style={styles.cancelBtn}
                disabled={Boolean(reviewingId)}
                onPress={() => setRejectTarget(null)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.rejectBtnSolid, reviewingId && styles.disabledBtn]}
                disabled={Boolean(reviewingId)}
                onPress={handleConfirmReject}
              >
                <Text style={styles.rejectBtnSolidText}>
                  {reviewingId ? 'Rejecting...' : 'Confirm Reject'}
                </Text>
              </Pressable>
            </View>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  headerText: {
    flex: 1,
    paddingRight: 10,
  },
  eyebrow: {
    fontSize: 10,
    color: '#2878E5',
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  heading: {
    fontSize: 24,
    color: '#172B4D',
    fontWeight: '800',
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
    marginBottom: 14,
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
    fontSize: 10,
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
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 15,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#159B68',
  },
  statLabel: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 5,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B4D',
  },
  liveLabel: {
    fontSize: 9,
    color: '#159B68',
    fontWeight: '800',
    letterSpacing: 1,
  },
  demoLabel: {
    fontSize: 9,
    color: '#D88A1B',
    fontWeight: '800',
    letterSpacing: 1,
  },
  pendingPlaceholder: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  pendingEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  pendingEmptyText: {
    fontSize: 11,
    color: '#65748A',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 11,
    color: '#D64545',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#EAF2FF',
  },
  retryButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2878E5',
  },
  pendingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  pendingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pendingInfo: {
    flex: 1,
  },
  pendingBadge: {
    backgroundColor: '#FFF4DF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pendingBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D88A1B',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  rejectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D64545',
  },
  approveBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#159B68',
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 48,
    gap: 9,
    marginBottom: 13,
  },
  searchInput: {
    flex: 1,
    fontSize: 11,
    color: '#172B4D',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 15,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  activeFilter: {
    backgroundColor: '#2878E5',
  },
  filterText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#65748A',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  resultCount: {
    fontSize: 10,
    color: '#8995A6',
    marginBottom: 12,
    fontWeight: '600',
  },
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  studentTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  studentInfo: {
    flex: 1,
    marginLeft: 11,
  },
  studentName: {
    fontSize: 13,
    color: '#172B4D',
    fontWeight: '800',
  },
  studentId: {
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
    fontSize: 10,
    color: '#65748A',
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
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  phoneText: {
    fontSize: 9,
    color: '#65748A',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
  },
  viewButtonText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 30,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#8995A6',
    marginTop: 5,
  },
  footer: {
    textAlign: 'center',
    color: '#8995A6',
    fontSize: 10,
    marginTop: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172B4D',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#65748A',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#172B4D',
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  rejectBtnSolid: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#D64545',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnSolidText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});