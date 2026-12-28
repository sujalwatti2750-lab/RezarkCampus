import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import { formatShortId, formatTimestamp } from '@/lib/operations';
import {
  getActiveCampusStudents,
  getHostelOutpassesForReview,
  getNightRollExceptions,
  logNightRollException,
  resolveNightRollException,
  transitionHostelOutpass,
  type CampusStudentOption,
  type HostelOutpassRecord,
  type NightRollExceptionRecord,
} from '@/lib/safety-and-hostel';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

export default function HostelOperationsScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'outpasses' | 'roll'>('outpasses');
  const [outpasses, setOutpasses] = useState<HostelOutpassRecord[]>([]);
  const [exceptions, setExceptions] = useState<NightRollExceptionRecord[]>([]);
  const [students, setStudents] = useState<CampusStudentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [rollModalOpen, setRollModalOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [block, setBlock] = useState('Hostel Block A');
  const [room, setRoom] = useState('');
  const [reason, setReason] = useState<
    'missing_return' | 'unlogged_absence' | 'late_check_in'
  >('missing_return');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [passRows, rollRows, rosterRows] = await Promise.all([
        getHostelOutpassesForReview(),
        getNightRollExceptions(),
        getActiveCampusStudents().catch(() => [] as CampusStudentOption[]),
      ]);
      setOutpasses(passRows);
      setExceptions(rollRows);
      setStudents(rosterRows);
      setError(null);
    } catch (err) {
      setError(
        toFriendlyError(err, 'Unable to load hostel operations right now.')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [passRows, rollRows, rosterRows] = await Promise.all([
          getHostelOutpassesForReview(),
          getNightRollExceptions(),
          getActiveCampusStudents().catch(() => [] as CampusStudentOption[]),
        ]);
        if (!active) return;
        setOutpasses(passRows);
        setExceptions(rollRows);
        setStudents(rosterRows);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          toFriendlyError(err, 'Unable to load hostel operations right now.')
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  const executeOutpassAction = async (
    id: string,
    status: 'approved' | 'rejected' | 'checked_out' | 'returned'
  ) => {
    setBusyId(id);
    try {
      await transitionHostelOutpass(id, status);
      await loadData(true);
    } catch (err) {
      Alert.alert(
        'Action failed',
        toFriendlyError(err, 'Could not update outpass status.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOutpassAction = (
    passItem: HostelOutpassRecord,
    status: 'approved' | 'rejected' | 'checked_out' | 'returned'
  ) => {
    if (status === 'rejected') {
      Alert.alert(
        'Reject outpass request?',
        `Reject the ${passItem.pass_type.replace('_', ' ')} request for ${passItem.hostel_block}, Room ${passItem.room}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reject',
            style: 'destructive',
            onPress: () => void executeOutpassAction(passItem.id, 'rejected'),
          },
        ]
      );
      return;
    }
    void executeOutpassAction(passItem.id, status);
  };

  const handleLogException = async () => {
    if (!studentId.trim() || !block.trim() || !room.trim()) {
      setFormError('Select a student and enter hostel block and room number.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await logNightRollException({
        studentId,
        hostelBlock: block,
        room,
        reason,
        escalateToWarden: true,
        notes,
      });
      setRollModalOpen(false);
      setStudentId('');
      setRoom('');
      setNotes('');
      await loadData(true);
    } catch (err) {
      setFormError(
        toFriendlyError(err, 'Could not record night-roll exception.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResolveException = async (id: string) => {
    setBusyId(id);
    try {
      await resolveNightRollException(id);
      await loadData(true);
    } catch (err) {
      Alert.alert(
        'Resolve failed',
        toFriendlyError(err, 'Could not resolve exception.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const pendingOutpasses = outpasses.filter((o) => o.status === 'pending').length;
  const openExceptions = exceptions.filter((e) => !e.resolved_at).length;

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.iconBtn}
            hitSlop={TAP_HIT_SLOP}
          >
            <Ionicons name="arrow-back" size={22} color="#172B4D" />
          </TouchableOpacity>
          <Text style={styles.topTitle} numberOfLines={1}>
            Hostel Outpass &amp; Night Roll
          </Text>
          <TouchableOpacity
            style={styles.addBtn}
            hitSlop={TAP_HIT_SLOP}
            onPress={() => {
              setFormError(null);
              setRollModalOpen(true);
            }}
          >
            <Ionicons name="alert-outline" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Log Roll</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 32 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(true)}
              tintColor="#2878E5"
            />
          }
        >
          <View style={styles.summaryRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>PENDING OUTPASSES</Text>
              <Text style={styles.metricValue}>{pendingOutpasses}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>OPEN ROLL ALERTS</Text>
              <Text style={styles.metricValue}>{openExceptions}</Text>
            </View>
          </View>

          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[
                styles.segment,
                tab === 'outpasses' && styles.segmentActive,
              ]}
              onPress={() => setTab('outpasses')}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === 'outpasses' && styles.segmentTextActive,
                ]}
                numberOfLines={1}
              >
                Outpasses ({outpasses.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segment, tab === 'roll' && styles.segmentActive]}
              onPress={() => setTab('roll')}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === 'roll' && styles.segmentTextActive,
                ]}
                numberOfLines={1}
              >
                Night Roll ({exceptions.length})
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="large" color="#2878E5" />
              <Text style={styles.stateText}>Loading hostel queue...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Ionicons name="alert-circle-outline" size={34} color="#D34E4E" />
              <Text style={styles.stateTitle}>Could not load queue</Text>
              <Text style={styles.stateText}>{error}</Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => void loadData(false)}
              >
                <Text style={styles.btnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : tab === 'outpasses' ? (
            outpasses.length === 0 ? (
              <View style={styles.stateBox}>
                <Ionicons name="id-card-outline" size={36} color="#94A3B8" />
                <Text style={styles.stateTitle}>No outpass requests</Text>
                <Text style={styles.stateText}>
                  Student leave and gate outpass requests will appear here.
                </Text>
              </View>
            ) : (
              outpasses.map((passItem) => {
                const isBusy = busyId === passItem.id;
                return (
                  <View key={passItem.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <Text style={styles.tag} numberOfLines={1}>
                        {passItem.pass_type.replace('_', ' ').toUpperCase()}
                      </Text>
                      <Text style={styles.statusText}>
                        {passItem.status.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.cardTitle}>
                      {passItem.hostel_block} · Room {passItem.room}
                    </Text>
                    <Text style={styles.cardBody}>{passItem.reason}</Text>
                    <Text style={styles.cardMeta}>
                      Return due: {formatTimestamp(passItem.expected_return_at)}
                      {passItem.requires_academic_hod_approval
                        ? ' · Needs HOD sign-off'
                        : ''}
                    </Text>

                    <View style={styles.actionsRow}>
                      {passItem.status === 'pending' ? (
                        <>
                          <TouchableOpacity
                            style={[styles.approveBtn, isBusy && styles.disabled]}
                            disabled={isBusy}
                            onPress={() =>
                              handleOutpassAction(passItem, 'approved')
                            }
                          >
                            <Text style={styles.btnText}>Approve</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.rejectBtn, isBusy && styles.disabled]}
                            disabled={isBusy}
                            onPress={() =>
                              handleOutpassAction(passItem, 'rejected')
                            }
                          >
                            <Text style={styles.rejectText}>Reject</Text>
                          </TouchableOpacity>
                        </>
                      ) : passItem.status === 'approved' ? (
                        <TouchableOpacity
                          style={[styles.approveBtn, isBusy && styles.disabled]}
                          disabled={isBusy}
                          onPress={() =>
                            handleOutpassAction(passItem, 'checked_out')
                          }
                        >
                          <Text style={styles.btnText}>Mark Gate Exit</Text>
                        </TouchableOpacity>
                      ) : passItem.status === 'checked_out' ? (
                        <TouchableOpacity
                          style={[styles.approveBtn, isBusy && styles.disabled]}
                          disabled={isBusy}
                          onPress={() =>
                            handleOutpassAction(passItem, 'returned')
                          }
                        >
                          <Text style={styles.btnText}>Confirm Return</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )
          ) : exceptions.length === 0 ? (
            <View style={styles.stateBox}>
              <Ionicons name="moon-outline" size={36} color="#94A3B8" />
              <Text style={styles.stateTitle}>No night-roll exceptions</Text>
              <Text style={styles.stateText}>
                Missing returns and unlogged absences appear here for warden
                follow-up.
              </Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => {
                  setFormError(null);
                  setRollModalOpen(true);
                }}
              >
                <Text style={styles.btnText}>Log exception</Text>
              </TouchableOpacity>
            </View>
          ) : (
            exceptions.map((ex) => {
              const isBusy = busyId === ex.id;
              return (
                <View key={ex.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.alertTag} numberOfLines={1}>
                      {ex.reason.replace('_', ' ').toUpperCase()}
                    </Text>
                    <Text style={styles.statusText}>
                      {ex.resolved_at ? 'RESOLVED' : 'OPEN'}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>
                    {ex.hostel_block} · Room {ex.room}
                  </Text>
                  <Text style={styles.cardMeta}>
                    Roll Date: {ex.roll_date}
                    {ex.notes ? ` · ${ex.notes}` : ''}
                  </Text>
                  {!ex.resolved_at ? (
                    <TouchableOpacity
                      style={[styles.approveBtn, isBusy && styles.disabled]}
                      disabled={isBusy}
                      onPress={() => void handleResolveException(ex.id)}
                    >
                      <Text style={styles.btnText}>Mark Resolved</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>

      <KeyboardSheetModal
        visible={rollModalOpen}
        eyebrow="NIGHT ROLL ESCALATION"
        eyebrowColor="#D34E4E"
        title="Log Night-Roll Exception"
        onClose={() => setRollModalOpen(false)}
        closeDisabled={saving}
      >
        <View style={styles.modalFields}>
          {students.length > 0 ? (
            <>
              <Text style={styles.fieldLabel}>SELECT RESIDENT STUDENT *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  {students.map((s) => {
                    const selected = studentId === s.userId;
                    return (
                      <TouchableOpacity
                        key={s.userId}
                        style={[styles.chip, selected && styles.chipActive]}
                        onPress={() => {
                          setStudentId(s.userId);
                          if (formError) setFormError(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            selected && styles.chipTextActive,
                          ]}
                        >
                          {s.fullName} ({formatShortId(s.userId)})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder={
              students.length > 0
                ? 'Selected Student ID (or paste UUID)'
                : 'Student Auth UUID *'
            }
            placeholderTextColor="#9AA5B4"
            value={studentId}
            onChangeText={(t) => {
              setStudentId(t);
              if (formError) setFormError(null);
            }}
          />
          <TextInput
            style={styles.input}
            placeholder="Hostel Block *"
            placeholderTextColor="#9AA5B4"
            value={block}
            onChangeText={(t) => {
              setBlock(t);
              if (formError) setFormError(null);
            }}
          />
          <TextInput
            style={styles.input}
            placeholder="Room number *"
            placeholderTextColor="#9AA5B4"
            value={room}
            onChangeText={(t) => {
              setRoom(t);
              if (formError) setFormError(null);
            }}
          />
          <View style={styles.chipRow}>
            {(
              [
                ['missing_return', 'Missing Return'],
                ['unlogged_absence', 'Unlogged'],
                ['late_check_in', 'Late Return'],
              ] as const
            ).map(([val, label]) => (
              <TouchableOpacity
                key={val}
                style={[styles.chip, reason === val && styles.chipActive]}
                onPress={() => setReason(val)}
              >
                <Text
                  style={[
                    styles.chipText,
                    reason === val && styles.chipTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Warden escalation notes (optional)"
            placeholderTextColor="#9AA5B4"
            value={notes}
            onChangeText={setNotes}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <TouchableOpacity
            style={[styles.approveBtn, saving && styles.disabled]}
            disabled={saving}
            onPress={() => void handleLogException()}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnText}>Escalate to Warden</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FB' },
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
  iconBtn: {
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
    color: '#172B4D',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D34E4E',
    paddingHorizontal: 11,
    minHeight: 38,
    borderRadius: 9,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  content: { padding: 18, gap: 12 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  metricCard: {
    flex: 1,
    backgroundColor: '#173D70',
    borderRadius: 16,
    padding: 16,
  },
  metricLabel: { color: '#BBD2ED', fontSize: 9, fontWeight: '800' },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECF5',
    paddingHorizontal: 8,
  },
  segmentActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  segmentText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  segmentTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  tag: { flex: 1, fontSize: 10, fontWeight: '800', color: '#2878E5' },
  alertTag: { flex: 1, fontSize: 10, fontWeight: '800', color: '#D34E4E' },
  statusText: { fontSize: 10, fontWeight: '700', color: '#64748B' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  cardBody: { fontSize: 12, color: '#475569', lineHeight: 18 },
  cardMeta: { fontSize: 11, color: '#64748B', lineHeight: 16 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  approveBtn: {
    flex: 1,
    backgroundColor: '#2878E5',
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  rejectBtn: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    alignItems: 'center',
  },
  rejectText: { color: '#D34E4E', fontSize: 12, fontWeight: '800' },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  stateText: {
    fontSize: 12,
    color: '#8995A6',
    textAlign: 'center',
    lineHeight: 18,
  },
  ctaBtn: {
    marginTop: 6,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 10,
  },
  modalFields: { gap: 10 },
  fieldLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
  },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 9,
  },
  chipActive: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  input: {
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
    color: '#172B4D',
  },
  formError: { color: '#D34E4E', fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.55 },
});