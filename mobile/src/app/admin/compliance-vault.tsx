import { formatTimestamp } from '@/lib/operations';
import {
  createComplianceDrillLog,
  createComplianceVaultItem,
  getComplianceDrillLogs,
  getComplianceVaultItems,
  type ComplianceDrillLog,
  type ComplianceFramework,
  type ComplianceVaultItem,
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

const FRAMEWORKS: { value: ComplianceFramework; label: string }[] = [
  { value: 'AICTE_EOA', label: 'AICTE EoA' },
  { value: 'EVC_INSPECTION', label: 'EVC Pack' },
  { value: 'FIRE_SAFETY_NOC', label: 'Fire NOC' },
  { value: 'UGC_SAFETY', label: 'UGC Safety' },
  { value: 'ELECTRICAL_AUDIT', label: 'Electrical' },
];

function getExpiryBadge(expiresOn: string | null) {
  if (!expiresOn) {
    return { label: 'NO EXPIRY', bg: '#EEF2F7', color: '#475569' };
  }
  const days = Math.ceil(
    (new Date(expiresOn).getTime() - Date.now()) / 86_400_000
  );
  if (days < 0) {
    return { label: 'EXPIRED', bg: '#FCEAEA', color: '#D34E4E' };
  }
  if (days <= 30) {
    return { label: `${days}D LEFT`, bg: '#FFF4DF', color: '#C47C16' };
  }
  return { label: `${days}D LEFT`, bg: '#E8F8F1', color: '#159B68' };
}

export default function ComplianceVaultScreen() {
  const [tab, setTab] = useState<'records' | 'drills'>('records');
  const [records, setRecords] = useState<ComplianceVaultItem[]>([]);
  const [drills, setDrills] = useState<ComplianceDrillLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [framework, setFramework] =
    useState<ComplianceFramework>('FIRE_SAFETY_NOC');
  const [docType, setDocType] = useState('NOC Certificate');
  const [title, setTitle] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [expiresOn, setExpiresOn] = useState('2027-06-30');

  const [drillModalOpen, setDrillModalOpen] = useState(false);
  const [drillBuilding, setDrillBuilding] = useState('');
  const [participants, setParticipants] = useState('');
  const [drillNotes, setDrillNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [vaultRows, drillRows] = await Promise.all([
        getComplianceVaultItems(),
        getComplianceDrillLogs(),
      ]);
      setRecords(vaultRows as ComplianceVaultItem[]);
      setDrills(drillRows);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load compliance vault.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const [referenceNowMs, setReferenceNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [vaultRows, drillRows] = await Promise.all([
          getComplianceVaultItems(),
          getComplianceDrillLogs(),
        ]);
        if (!active) return;
        setRecords(vaultRows as ComplianceVaultItem[]);
        setDrills(drillRows);
        setReferenceNowMs(Date.now());
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load compliance vault.'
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

  const urgentCount = records.filter((r) => {
    if (!r.expires_on) return false;
    const days = Math.ceil(
      (new Date(r.expires_on).getTime() - referenceNowMs) / 86_400_000
    );
    return days <= 30;
  }).length;

  const handleSaveDoc = async () => {
    setSaving(true);
    try {
      await createComplianceVaultItem({
        framework,
        docType,
        title,
        referenceNumber,
        expiresOn,
      });
      setDocModalOpen(false);
      setTitle('');
      setReferenceNumber('');
      await loadData(true);
    } catch (err) {
      Alert.alert(
        'Save failed',
        err instanceof Error ? err.message : 'Could not save record.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDrill = async () => {
    setSaving(true);
    try {
      const countNum = participants.trim()
        ? Number.parseInt(participants.trim(), 10)
        : null;
      await createComplianceDrillLog({
        drillType: 'fire_evacuation',
        building: drillBuilding,
        participantsCount:
          countNum !== null && Number.isFinite(countNum) ? countNum : null,
        notes: drillNotes,
      });
      setDrillModalOpen(false);
      setDrillBuilding('');
      setParticipants('');
      setDrillNotes('');
      await loadData(true);
    } catch (err) {
      Alert.alert(
        'Drill log failed',
        err instanceof Error ? err.message : 'Could not record drill.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color="#172B4D" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>AICTE &amp; Fire-Safety Vault</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() =>
              tab === 'records' ? setDocModalOpen(true) : setDrillModalOpen(true)
            }
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {tab === 'records' ? 'Record' : 'Drill'}
            </Text>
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
          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryEyebrow}>STATUTORY READINESS</Text>
              <Text style={styles.summaryValue}>{records.length}</Text>
              <Text style={styles.summaryCaption}>
                {urgentCount} expiring within 30 days or overdue · {drills.length}{' '}
                drills logged
              </Text>
            </View>
            <Ionicons name="shield-checkmark-outline" size={32} color="#FFFFFF" />
          </View>

          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[styles.segment, tab === 'records' && styles.segmentActive]}
              onPress={() => setTab('records')}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === 'records' && styles.segmentTextActive,
                ]}
              >
                Clearances ({records.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segment, tab === 'drills' && styles.segmentActive]}
              onPress={() => setTab('drills')}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === 'drills' && styles.segmentTextActive,
                ]}
              >
                Evacuation Drills ({drills.length})
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="large" color="#2878E5" />
              <Text style={styles.stateText}>Loading readiness vault...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateTitle}>Could not load vault</Text>
              <Text style={styles.stateText}>{error}</Text>
            </View>
          ) : tab === 'records' ? (
            records.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateTitle}>No statutory records yet</Text>
                <Text style={styles.stateText}>
                  Log AICTE EoA letters, EVC packs, and fire-safety NOCs with
                  expiry dates.
                </Text>
              </View>
            ) : (
              records.map((item) => {
                const badge = getExpiryBadge(item.expires_on);
                return (
                  <View key={item.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <Text style={styles.frameworkText}>{item.framework}</Text>
                      <View
                        style={[styles.badge, { backgroundColor: badge.bg }]}
                      >
                        <Text style={[styles.badgeText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardMeta}>
                      {item.doc_type}
                      {item.reference_number
                        ? ` · Ref: ${item.reference_number}`
                        : ''}
                      {item.expires_on ? ` · Expires: ${item.expires_on}` : ''}
                    </Text>
                  </View>
                );
              })
            )
          ) : drills.length === 0 ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateTitle}>No evacuation drills logged</Text>
              <Text style={styles.stateText}>
                Record hostel or lab fire-evacuation drills for inspection
                readiness.
              </Text>
            </View>
          ) : (
            drills.map((drill) => (
              <View key={drill.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.frameworkText}>{drill.building}</Text>
                  <Text style={styles.cardMeta}>
                    {formatTimestamp(drill.conducted_at)}
                  </Text>
                </View>
                <Text style={styles.cardTitle}>
                  {drill.drill_type.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.cardMeta}>
                  Participants: {drill.participants_count ?? 'Not recorded'}
                  {drill.notes ? ` · ${drill.notes}` : ''}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={docModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => { if (!saving) setDocModalOpen(false); }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Compliance Record</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                {FRAMEWORKS.map((f) => {
                  const active = framework === f.value;
                  return (
                    <TouchableOpacity
                      key={f.value}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setFramework(f.value)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <TextInput
              style={styles.input}
              placeholder="Document type (e.g., Fire NOC)"
              placeholderTextColor="#9AA5B4"
              value={docType}
              onChangeText={setDocType}
            />
            <TextInput
              style={styles.input}
              placeholder="Title (e.g., Hostel Blocks A-C Fire Clearance)"
              placeholderTextColor="#9AA5B4"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Reference number (optional)"
              placeholderTextColor="#9AA5B4"
              value={referenceNumber}
              onChangeText={setReferenceNumber}
            />
            <TextInput
              style={styles.input}
              placeholder="Expiry YYYY-MM-DD (optional)"
              placeholderTextColor="#9AA5B4"
              value={expiresOn}
              onChangeText={setExpiresOn}
            />
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.disabled]}
              disabled={saving}
              onPress={() => void handleSaveDoc()}
            >
              <Text style={styles.saveBtnText}>Save Record</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={drillModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => { if (!saving) setDrillModalOpen(false); }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Evacuation Drill</Text>
            <TextInput
              style={styles.input}
              placeholder="Building / Block (e.g., Tagore Hostel)"
              placeholderTextColor="#9AA5B4"
              value={drillBuilding}
              onChangeText={setDrillBuilding}
            />
            <TextInput
              style={styles.input}
              placeholder="Participants count (optional)"
              placeholderTextColor="#9AA5B4"
              keyboardType="number-pad"
              value={participants}
              onChangeText={setParticipants}
            />
            <TextInput
              style={styles.input}
              placeholder="Evacuation notes / assembly time"
              placeholderTextColor="#9AA5B4"
              value={drillNotes}
              onChangeText={setDrillNotes}
            />
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.disabled]}
              disabled={saving}
              onPress={() => void handleSaveDrill()}
            >
              <Text style={styles.saveBtnText}>Save Drill Log</Text>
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
    backgroundColor: '#2878E5',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 36, gap: 12 },
  summaryCard: {
    backgroundColor: '#173D70',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryEyebrow: {
    color: '#BBD2ED',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  summaryValue: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 4 },
  summaryCaption: { color: '#DCEAFF', fontSize: 11, marginTop: 4 },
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
    gap: 5,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  frameworkText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 0.8,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  badgeText: { fontSize: 9, fontWeight: '800' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  cardMeta: { fontSize: 11, color: '#64748B' },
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
  chipRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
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
  saveBtn: {
    backgroundColor: '#2878E5',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.6 },
});