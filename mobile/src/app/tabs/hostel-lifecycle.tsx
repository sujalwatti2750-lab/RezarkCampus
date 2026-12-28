import { formatTimestamp } from '@/lib/operations';
import {
  createHostelOutpass,
  createRoomChangeRequest,
  getCurrentStudentScope,
  getMyHostelOutpasses,
  getMyRoomChangeRequests,
  type MyHostelOutpass,
  type MyRoomChangeRequest,
  type OutpassType,
} from '@/lib/safety-and-hostel';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

const PASS_TYPES: { value: OutpassType; label: string }[] = [
  { value: 'day_outpass', label: 'Day Outpass' },
  { value: 'overnight_leave', label: 'Overnight Leave' },
  { value: 'class_hour_leave', label: 'Class-Hour Leave' },
];

export default function HostelLifecycleScreen() {
  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<'outpass' | 'room_change'>('outpass');
  const [outpasses, setOutpasses] = useState<MyHostelOutpass[]>([]);
  const [roomChanges, setRoomChanges] = useState<MyRoomChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [block, setBlock] = useState('Hostel Block A');
  const [room, setRoom] = useState('');
  const [passType, setPassType] = useState<OutpassType>('day_outpass');
  const [reason, setReason] = useState('');
  const [durationHours, setDurationHours] = useState('8');

  const [requestedBlock, setRequestedBlock] = useState('Hostel Block B');
  const [requestedRoom, setRequestedRoom] = useState('');
  const [roommateImpact, setRoommateImpact] = useState('');
  const [changeReason, setChangeReason] = useState('');

  const loadHistory = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }
    try {
      const [passRows, roomRows] = await Promise.all([
        getMyHostelOutpasses(),
        getMyRoomChangeRequests(),
      ]);
      setOutpasses(passRows);
      setRoomChanges(roomRows);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        toFriendlyError(err, 'Unable to load your hostel records right now.')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHistory(false);
    }, [loadHistory])
  );

  const handleSubmitOutpass = async () => {
    if (!block.trim() || !room.trim() || reason.trim().length < 3) {
      setFormError('Enter your hostel block, room number, and reason.');
      return;
    }

    const hours = Math.max(1, Number.parseInt(durationHours, 10) || 8);
    const depart = new Date();
    const expectedReturn = new Date(depart.getTime() + hours * 3_600_000);

    setFormError(null);
    setSubmitting(true);
    try {
      const scope = await getCurrentStudentScope();
      await createHostelOutpass({
        universityId: scope.universityId,
        campusId: scope.campusId,
        hostelBlock: block,
        room,
        passType,
        reason,
        departAtIso: depart.toISOString(),
        expectedReturnAtIso: expectedReturn.toISOString(),
      });
      setReason('');
      await loadHistory(true);
      Alert.alert(
        'Outpass submitted',
        passType === 'class_hour_leave'
          ? 'Logged for warden review and academic HOD sign-off.'
          : 'Logged for warden approval.'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not submit outpass. Please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRoomChange = async () => {
    if (
      !block.trim() ||
      !room.trim() ||
      !requestedBlock.trim() ||
      changeReason.trim().length < 4
    ) {
      setFormError('Fill your current room, requested block, and reason.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const scope = await getCurrentStudentScope();
      await createRoomChangeRequest({
        universityId: scope.universityId,
        campusId: scope.campusId,
        currentBlock: block,
        currentRoom: room,
        requestedBlock,
        requestedRoom,
        roommateImpactNote: roommateImpact,
        reason: changeReason,
      });
      setRequestedRoom('');
      setRoommateImpact('');
      setChangeReason('');
      await loadHistory(true);
      Alert.alert(
        'Room change requested',
        'Your transfer request is queued for warden review.'
      );
    } catch (err) {
      setFormError(
        toFriendlyError(err, 'Could not submit room change. Please retry.')
      );
    } finally {
      setSubmitting(false);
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
          Hostel Outpass &amp; Room Change
        </Text>
        <View style={styles.spacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 88 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadHistory(true)}
              tintColor="#2878E5"
            />
          }
        >
          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[
                styles.segment,
                section === 'outpass' && styles.segmentActive,
              ]}
              onPress={() => {
                setSection('outpass');
                setFormError(null);
              }}
            >
              <Text
                style={[
                  styles.segmentText,
                  section === 'outpass' && styles.segmentTextActive,
                ]}
                numberOfLines={1}
              >
                Outpass ({outpasses.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.segment,
                section === 'room_change' && styles.segmentActive,
              ]}
              onPress={() => {
                setSection('room_change');
                setFormError(null);
              }}
            >
              <Text
                style={[
                  styles.segmentText,
                  section === 'room_change' && styles.segmentTextActive,
                ]}
                numberOfLines={1}
              >
                Room Change ({roomChanges.length})
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>CURRENT HOSTEL BLOCK &amp; ROOM *</Text>
            <View style={styles.twoCol}>
              <TextInput
                style={[styles.input, styles.flexOne]}
                placeholder="Block (e.g. Tagore Hostel)"
                placeholderTextColor="#9AA5B4"
                value={block}
                onChangeText={(t) => {
                  setBlock(t);
                  if (formError) setFormError(null);
                }}
              />
              <TextInput
                style={[styles.input, styles.roomInput]}
                placeholder="Room"
                placeholderTextColor="#9AA5B4"
                value={room}
                onChangeText={(t) => {
                  setRoom(t);
                  if (formError) setFormError(null);
                }}
              />
            </View>

            {section === 'outpass' ? (
              <>
                <Text style={styles.label}>PASS TYPE</Text>
                <View style={styles.chipRow}>
                  {PASS_TYPES.map((t) => {
                    const active = passType === t.value;
                    return (
                      <TouchableOpacity
                        key={t.value}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setPassType(t.value)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.label}>EXPECTED DURATION (HOURS)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="8"
                  placeholderTextColor="#9AA5B4"
                  keyboardType="number-pad"
                  value={durationHours}
                  onChangeText={setDurationHours}
                />

                <Text style={styles.label}>REASON *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Medical appointment or family visit"
                  placeholderTextColor="#9AA5B4"
                  value={reason}
                  onChangeText={(t) => {
                    setReason(t);
                    if (formError) setFormError(null);
                  }}
                />

                {formError ? (
                  <Text style={styles.errorText}>{formError}</Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.submitBtn, submitting && styles.disabled]}
                  disabled={submitting}
                  onPress={() => void handleSubmitOutpass()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>Request Outpass</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.label}>REQUESTED BLOCK &amp; ROOM *</Text>
                <View style={styles.twoCol}>
                  <TextInput
                    style={[styles.input, styles.flexOne]}
                    placeholder="Requested Block"
                    placeholderTextColor="#9AA5B4"
                    value={requestedBlock}
                    onChangeText={(t) => {
                      setRequestedBlock(t);
                      if (formError) setFormError(null);
                    }}
                  />
                  <TextInput
                    style={[styles.input, styles.roomInput]}
                    placeholder="Room (opt)"
                    placeholderTextColor="#9AA5B4"
                    value={requestedRoom}
                    onChangeText={setRequestedRoom}
                  />
                </View>

                <Text style={styles.label}>ROOMMATE IMPACT NOTE</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Optional coordination note for current roommates"
                  placeholderTextColor="#9AA5B4"
                  value={roommateImpact}
                  onChangeText={setRoommateImpact}
                />

                <Text style={styles.label}>REASON *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Accessibility / quiet study allocation"
                  placeholderTextColor="#9AA5B4"
                  value={changeReason}
                  onChangeText={(t) => {
                    setChangeReason(t);
                    if (formError) setFormError(null);
                  }}
                />

                {formError ? (
                  <Text style={styles.errorText}>{formError}</Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.submitBtn, submitting && styles.disabled]}
                  disabled={submitting}
                  onPress={() => void handleSubmitRoomChange()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>Submit Room Change</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>

          <Text style={styles.historyHeading}>Your recent requests</Text>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color="#2878E5" />
              <Text style={styles.stateText}>Loading hostel history...</Text>
            </View>
          ) : loadError ? (
            <View style={styles.stateBox}>
              <Ionicons name="cloud-offline-outline" size={30} color="#D34E4E" />
              <Text style={styles.stateTitle}>Could not load history</Text>
              <Text style={styles.stateText}>{loadError}</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => void loadHistory(true)}
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : section === 'outpass' ? (
            outpasses.length === 0 ? (
              <View style={styles.stateBox}>
                <Ionicons name="id-card-outline" size={30} color="#94A3B8" />
                <Text style={styles.stateTitle}>No outpasses yet</Text>
                <Text style={styles.stateText}>
                  Submit a day, overnight, or class-hour outpass above to track
                  warden approval here.
                </Text>
              </View>
            ) : (
              outpasses.map((item) => (
                <View key={item.id} style={styles.historyCard}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTag} numberOfLines={1}>
                      {item.pass_type.replace('_', ' ').toUpperCase()}
                    </Text>
                    <Text style={styles.cardStatus}>
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>
                    {item.hostel_block} · Room {item.room}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {item.reason} · Return {formatTimestamp(item.expected_return_at)}
                  </Text>
                </View>
              ))
            )
          ) : roomChanges.length === 0 ? (
            <View style={styles.stateBox}>
              <Ionicons name="bed-outline" size={30} color="#94A3B8" />
              <Text style={styles.stateTitle}>No room changes yet</Text>
              <Text style={styles.stateText}>
                Any transfer requests you file above will show live approval
                status here.
              </Text>
            </View>
          ) : (
            roomChanges.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTag} numberOfLines={1}>
                    {item.current_block} {item.current_room} →{' '}
                    {item.requested_block} {item.requested_room ?? ''}
                  </Text>
                  <Text style={styles.cardStatus}>
                    {item.status.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.cardMeta}>{item.reason}</Text>
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  flexOne: { flex: 1 },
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
  spacer: { width: 44 },
  content: { padding: 18, gap: 12 },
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
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 8,
  },
  label: { fontSize: 9, fontWeight: '800', color: '#64748B', letterSpacing: 1 },
  twoCol: { flexDirection: 'row', gap: 8 },
  roomInput: { width: 100 },
  input: {
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#17253C',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  chipActive: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  errorText: { color: '#D34E4E', fontSize: 12, fontWeight: '700' },
  submitBtn: {
    minHeight: 48,
    justifyContent: 'center',
    backgroundColor: '#2878E5',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.6 },
  historyHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#17253C',
    marginTop: 6,
  },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#EDF0F5',
  },
  stateTitle: { fontSize: 14, fontWeight: '800', color: '#17253C' },
  stateText: { fontSize: 12, color: '#8995A6', textAlign: 'center', lineHeight: 18 },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 10,
  },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  cardTag: { flex: 1, fontSize: 10, fontWeight: '800', color: '#2878E5' },
  cardStatus: { fontSize: 10, fontWeight: '800', color: '#64748B' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#17253C' },
  cardMeta: { fontSize: 11, color: '#64748B', lineHeight: 16 },
});