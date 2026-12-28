import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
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
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

const FRAMEWORKS: { value: ComplianceFramework; label: string }[] = [
  { value: 'AICTE_EOA', label: 'AICTE EoA' },
  { value: 'EVC_INSPECTION', label: 'EVC Pack' },
  { value: 'FIRE_SAFETY_NOC', label: 'Fire NOC' },
  { value: 'UGC_SAFETY', label: 'UGC Safety' },
  { value: 'ELECTRICAL_AUDIT', label: 'Electrical' },
];

function getExpiryBadge(expiresOn: string | null, nowMs: number) {
  if (!expiresOn) {
    return { label: 'NO EXPIRY', bg: '#EEF2F7', color: '#475569' };
  }
  const days = Math.ceil((new Date(expiresOn).getTime() - nowMs) / 86_400_000);
  if (days < 0) {
    return { label: 'EXPIRED', bg: '#FCEAEA', color: '#D34E4E' };
  }
  if (days <= 30) {
    return { label: `${days}D LEFT`, bg: '#FFF4DF', color: '#C47C16' };
  }
  return { label: `${days}D LEFT`, bg: '#E8F8F1', color: '#159B68' };
}

export default function ComplianceVaultScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'records' | 'drills'>('records');
  const [records, setRecords] = useState<ComplianceVaultItem[]>([]);
  const [drills, setDrills] = useState<ComplianceDrillLog[]>([]);
  const [referenceNowMs, setReferenceNowMs] = useState<number>(() => Date.now());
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
  const [formError, setFormError] = useState<string | null>(null);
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
      setReferenceNowMs(Date.now());
      setError(null);
    } catch (err) {
      setError(
        toFriendlyError(err, 'Unable to load the compliance vault right now.')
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
          toFriendlyError(err, 'Unable to load the compliance vault right now.')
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
    if (docType.trim().length < 2 || title.trim().length < 3) {
      setFormError('Enter both a document type and title.');
      return;
    }

    setFormError(null);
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
      setFormError(toFriendlyError(err, 'Could not save compliance record.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDrill = async () => {
    if (drillBuilding.trim().length < 2) {
      setFormError('Enter the building or hostel block for this drill.');
      return;
    }

    setFormError(null);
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
      setFormError(toFriendlyError(err, 'Could not record evacuation drill.'));
    } finally {
      setSaving(false);
    }
  };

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
            AICTE &amp; Fire-Safety Vault
          </Text>
          <TouchableOpacity
            style={styles.addBtn}
            hitSlop={TAP_HIT_SLOP}
            onPress={() => {
              setFormError(null);
              if (tab === 'records') {
                setDocModalOpen(true);
              } else {
                setDrillModalOpen(true);
              }
            }}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {tab === 'records' ? 'Record' : 'Drill'}
            </Text>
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
          <View style={styles.summaryCard}>
            <View style={styles.summaryTextCol}>
              <Text style={styles.summaryEyebrow}>STATUTORY READINESS</Text>
              <Text style={styles.summaryValue}>{records.length}</Text>
              <Text style={styles.summaryCaption}>
                {urgentCount} expiring within 30 days or overdue ·{' '}
                {drills.length} drills logged
              </Text>
            </View>
            <Ionicons
              name="shield-checkmark-outline"
              size={32}
              color="#FFFFFF"
            />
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
                numberOfLines={1}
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
                numberOfLines={1}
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
              <Ionicons name="alert-circle-outline" size={34} color="#D34E4E" />
              <Text style={styles.stateTitle}>Could not load vault</Text>
              <Text style={styles.stateText}>{error}</Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => void loadData(false)}
              >
                <Text style={styles.ctaBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : tab === 'records' ? (
            records.length === 0 ? (
              <View style={styles.stateBox}>
                <Ionicons
                  name="document-text-outline"
                  size={36}
                  color="#94A3B8"
                />
                <Text style={styles.stateTitle}>No statutory records yet</Text>
                <Text style={styles.stateText}>
                  Log AICTE EoA letters, EVC packs, and fire-safety NOCs with
                  expiry dates.
                </Text>
                <TouchableOpacity
                  style={styles.ctaBtn}
                  onPress={() => {
                    setFormError(null);
                    setDocModalOpen(true);
                  }}
                >
                  <Text style={styles.ctaBtnText}>Add compliance record</Text>
                </TouchableOpacity>
              </View>
            ) : (
              records.map((item) => {
                const badge = getExpiryBadge(item.expires_on, referenceNowMs);
                return (
                  <View key={item.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <Text style={styles.frameworkText} numberOfLines={1}>
                        {item.framework}
                      </Text>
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
              <Ionicons name="flame-outline" size={36} color="#94A3B8" />
              <Text style={styles.stateTitle}>No evacuation drills logged</Text>
              <Text style={styles.stateText}>
                Record hostel or lab fire-evacuation drills for inspection
                readiness.
              </Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => {
                  setFormError(null);
                  setDrillModalOpen(true);
                }}
              >
                <Text style={styles.ctaBtnText}>Log evacuation drill</Text>
              </TouchableOpacity>
            </View>
          ) : (
            drills.map((drill) => (
              <View key={drill.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.frameworkText} numberOfLines={1}>
                    {drill.building}
                  </Text>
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

      <KeyboardSheetModal
        visible={docModalOpen}
        eyebrow="STATUTORY VAULT"
        title="Add Compliance Record"
        onClose={() => setDocModalOpen(false)}
        closeDisabled={saving}
      >
        <View style={styles.modalFields}>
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
                      style={[styles.chipText, active && styles.chipTextActive]}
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
            placeholder="Document type (e.g., Fire NOC) *"
            placeholderTextColor="#9AA5B4"
            value={docType}
            onChangeText={(t) => {
              setDocType(t);
              if (formError) setFormError(null);
            }}
          />
          <TextInput
            style={styles.input}
            placeholder="Title (e.g., Hostel Blocks A-C Fire Clearance) *"
            placeholderTextColor="#9AA5B4"
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              if (formError) setFormError(null);
            }}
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
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.disabled]}
            disabled={saving}
            onPress={() => void handleSaveDoc()}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save Record</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardSheetModal>

      <KeyboardSheetModal
        visible={drillModalOpen}
        eyebrow="FIRE & EVACUATION"
        title="Log Evacuation Drill"
        onClose={() => setDrillModalOpen(false)}
        closeDisabled={saving}
      >
        <View style={styles.modalFields}>
          <TextInput
            style={styles.input}
            placeholder="Building / Block (e.g., Tagore Hostel) *"
            placeholderTextColor="#9AA5B4"
            value={drillBuilding}
            onChangeText={(t) => {
              setDrillBuilding(t);
              if (formError) setFormError(null);
            }}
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
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.disabled]}
            disabled={saving}
            onPress={() => void handleSaveDrill()}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save Drill Log</Text>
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
    backgroundColor: '#2878E5',
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 9,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  content: { padding: 18, gap: 12 },
  summaryCard: {
    backgroundColor: '#173D70',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryTextCol: { flex: 1 },
  summaryEyebrow: {
    color: '#BBD2ED',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 4,
  },
  summaryCaption: {
    color: '#DCEAFF',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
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
    gap: 5,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  frameworkText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 0.8,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  badgeText: { fontSize: 9, fontWeight: '800' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#172B4D' },
  cardMeta: { fontSize: 11, color: '#64748B', lineHeight: 16 },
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
  ctaBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  modalFields: { gap: 10 },
  chipRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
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
  saveBtn: {
    backgroundColor: '#2878E5',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.6 },
});