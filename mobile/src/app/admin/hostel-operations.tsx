import { formatTimestamp } from '@/lib/operations';
import {
  getHostelOutpassesForReview,
  getNightRollExceptions,
  logNightRollException,
  resolveNightRollException,
  transitionHostelOutpass,
  type HostelOutpassRecord,
  type NightRollExceptionRecord,
} from '@/lib/safety-and-hostel';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HostelOperationsScreen() {
  const [tab, setTab] = useState<'outpasses' | 'roll'>('outpasses');
  const [outpasses, setOutpasses] = useState<HostelOutpassRecord[]>([]);
  const [exceptions, setExceptions] = useState<NightRollExceptionRecord[]>([]);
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
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [passRows, rollRows] = await Promise.all([
        getHostelOutpassesForReview(),
        getNightRollExceptions(),
      ]);
      setOutpasses(passRows);
      setExceptions(rollRows);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load hostel operations.'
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
        const [passRows, rollRows] = await Promise.all([
          getHostelOutpassesForReview(),
          getNightRollExceptions(),
        ]);
        if (!active) return;
        setOutpasses(passRows);
        setExceptions(rollRows);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load hostel operations.'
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

  const handleOutpassAction = async (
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
        err instanceof Error ? err.message : 'Could not update outpass.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleLogException = async () => {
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
      Alert.alert(
        'Log failed',
        err instanceof Error ? err.message : 'Could not record exception.'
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
        err instanceof Error ? err.message : 'Could not resolve exception.'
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
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color="#172B4D" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Hostel Outpass &amp; Night Roll</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setRollModalOpen(true)}
          >
            <Ionicons name="alert-outline" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Log Roll</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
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
              <Text style={styles.stateTitle}>Could not load queue</Text>
              <Text style={styles.stateText}>{error}</Text>
            </View>
          ) : tab === 'outpasses' ? (
            outpasses.length === 0 ? (
              <View style={styles.stateBox}>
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
                      <Text style={styles.tag}>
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
                              void handleOutpassAction(passItem.id, 'approved')
                            }
                          >
                            <Text style={styles.btnText}>Approve</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.rejectBtn, isBusy && styles.disabled]}
                            disabled={isBusy}
                            onPress={() =>
                              void handleOutpassAction(passItem.id, 'rejected')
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
                            void handleOutpassAction(passItem.id, 'checked_out')
                          }
                        >
                          <Text style={styles.btnText}>Mark Gate Exit</Text>
                        </TouchableOpacity>
                      ) : passItem.status === 'checked_out' ? (
                        <TouchableOpacity
                          style={[styles.approveBtn, isBusy && styles.disabled]}
                          disabled={isBusy}
                          onPress={() =>
                            void handleOutpassAction(passItem.id, 'returned')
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
              <Text style={styles.stateTitle}>No night-roll exceptions</Text>
              <Text style={styles.stateText}>
                Missing returns and unlogged absences appear here for warden
                follow-up.
              </Text>
            </View>
          ) : (
            exceptions.map((ex) => {
              const isBusy = busyId === ex.id;
              return (
                <View key={ex.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.alertTag}>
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

      <Modal
        visible={rollModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => { if (!saving) setRollModalOpen(false); }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Night-Roll Exception</Text>
            <TextInput
              style={styles.input}
              placeholder="Student Auth UUID"
              placeholderTextColor="#9AA5B4"
              value={studentId}
              onChangeText={setStudentId}
            />
            <TextInput
              style={styles.input}
              placeholder="Hostel Block"
              placeholderTextColor="#9AA5B4"
              value={block}
              onChangeText={setBlock}
            />
            <TextInput
              style={styles.input}
              placeholder="Room number"
              placeholderTextColor="#9AA5B4"
              value={room}
              onChangeText={setRoom}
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
            <TouchableOpacity
              style={[styles.approveBtn, saving && styles.disabled]}
              disabled={saving}
              onPress={() => void handleLogException()}
            >
              <Text style={styles.btnText}>Escalate to Warden</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FB' },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  iconBtn: { padding: 6 },
  topTitle: { fontSize: 15, fontWeight: '800', color: '#172B4D' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D34E4E',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 36, gap: 12 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  metricCard: {
    flex: 1,
    backgroundColor: '#173D70',
    borderRadius: 16,
    padding: 16,
  },
  metricLabel: { color: '#BBD2ED', fontSize: 9, fontWeight: '800' },
  metricValue: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 4 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECF5',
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
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  tag: { fontSize: 10, fontWeight: '800', color: '#2878E5' },
  alertTag: { fontSize: 10, fontWeight: '800', color: '#D34E4E' },
  statusText: { fontSize: 10, fontWeight: '700', color: '#64748B' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  cardBody: { fontSize: 12, color: '#475569' },
  cardMeta: { fontSize: 11, color: '#64748B' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  approveBtn: {
    flex: 1,
    backgroundColor: '#2878E5',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  rejectBtn: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  rejectText: { color: '#D34E4E', fontSize: 12, fontWeight: '800' },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  stateTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  stateText: { fontSize: 12, color: '#8995A6', textAlign: 'center' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#172B4D' },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 9,
  },
  chipActive: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  input: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
    color: '#172B4D',
  },
  disabled: { opacity: 0.55 },
});