import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import {
  createShiftHandover,
  getNaacCriterionViiSummary,
  getRecentShiftHandovers,
  getWelfareComplianceSummary,
  logUtilityReading,
  type ShiftCrewDomain,
  type ShiftHandoverRecord,
  type UtilityReadingType,
} from '@/lib/addons';
import { formatTimestamp } from '@/lib/operations';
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

type OpsTab = 'welfare' | 'shifts' | 'green';

const CREW_DOMAINS: { value: ShiftCrewDomain; label: string }[] = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'housekeeping', label: 'Housekeeping' },
  { value: 'security', label: 'Security' },
  { value: 'hostel_desk', label: 'Hostel Desk' },
];

const UTILITY_METRICS: {
  value: UtilityReadingType;
  label: string;
  unit: string;
}[] = [
  { value: 'electricity_kwh', label: 'Electricity', unit: 'kWh' },
  { value: 'generator_diesel_liters', label: 'Diesel', unit: 'L' },
  { value: 'water_kl', label: 'Water', unit: 'kL' },
  { value: 'segregated_waste_kg', label: 'Waste', unit: 'kg' },
  { value: 'ewaste_pickup_kg', label: 'E-Waste', unit: 'kg' },
  { value: 'led_fixtures_count', label: 'LED Count', unit: 'units' },
];

export default function AdminCampusOpsHubScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<OpsTab>('welfare');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [welfare, setWelfare] = useState<{
    counseling_bookings_total: number;
    active_mentors: number;
    trained_gatekeepers: number;
    open_accessibility_barriers: number;
    open_equity_cases: number;
  } | null>(null);

  const [handovers, setHandovers] = useState<ShiftHandoverRecord[]>([]);
  const [green, setGreen] = useState<{
    utility_totals: Record<string, number>;
    open_waste_flags: number;
    resolved_waste_flags: number;
  } | null>(null);

  // Shift modal
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [crewDomain, setCrewDomain] = useState<ShiftCrewDomain>('maintenance');
  const [shiftLabel, setShiftLabel] = useState<'morning' | 'evening' | 'night'>(
    'evening'
  );
  const [shiftBuilding, setShiftBuilding] = useState('');
  const [urgentCount, setUrgentCount] = useState('0');
  const [keysNote, setKeysNote] = useState('');
  const [shiftSummary, setShiftSummary] = useState('');

  // Utility modal
  const [utilModalOpen, setUtilModalOpen] = useState(false);
  const [metricType, setMetricType] =
    useState<UtilityReadingType>('electricity_kwh');
  const [utilBuilding, setUtilBuilding] = useState('');
  const [utilValue, setUtilValue] = useState('');
  const [utilNotes, setUtilNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [welfareRes, handoverRes, greenRes] = await Promise.all([
        getWelfareComplianceSummary(),
        getRecentShiftHandovers(),
        getNaacCriterionViiSummary(),
      ]);
      setWelfare(welfareRes);
      setHandovers(handoverRes);
      setGreen(greenRes);
      setError(null);
    } catch (err) {
      setError(
        toFriendlyError(err, 'Unable to load continuity and audit metrics.')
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
        const [welfareRes, handoverRes, greenRes] = await Promise.all([
          getWelfareComplianceSummary(),
          getRecentShiftHandovers(),
          getNaacCriterionViiSummary(),
        ]);
        if (!active) return;
        setWelfare(welfareRes);
        setHandovers(handoverRes);
        setGreen(greenRes);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          toFriendlyError(err, 'Unable to load continuity and audit metrics.')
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

  const handleSaveShift = async () => {
    if (!shiftBuilding.trim() || shiftSummary.trim().length < 5) {
      setFormError('Enter building and handover summary.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await createShiftHandover({
        crewDomain,
        shiftLabel,
        building: shiftBuilding,
        openUrgentCount: Number.parseInt(urgentCount, 10) || 0,
        keysHandedOverNote: keysNote,
        incidentSummary: shiftSummary,
      });
      setShiftModalOpen(false);
      setShiftBuilding('');
      setKeysNote('');
      setShiftSummary('');
      await loadAll(true);
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not save shift handover.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUtility = async () => {
    const parsed = Number.parseFloat(utilValue);
    if (!utilBuilding.trim() || !Number.isFinite(parsed) || parsed < 0) {
      setFormError('Enter building and a valid non-negative reading.');
      return;
    }
    const metricMeta =
      UTILITY_METRICS.find((m) => m.value === metricType) ?? UTILITY_METRICS[0];
    setFormError(null);
    setSaving(true);
    try {
      await logUtilityReading({
        building: utilBuilding,
        readingType: metricType,
        readingValue: parsed,
        unit: metricMeta.unit,
        notes: utilNotes,
      });
      setUtilModalOpen(false);
      setUtilBuilding('');
      setUtilValue('');
      setUtilNotes('');
      await loadAll(true);
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not save utility reading.'));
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
            Continuity &amp; Audits
          </Text>
          {tab !== 'welfare' ? (
            <TouchableOpacity
              style={styles.addBtn}
              hitSlop={TAP_HIT_SLOP}
              onPress={() => {
                setFormError(null);
                if (tab === 'shifts') setShiftModalOpen(true);
                else setUtilModalOpen(true);
              }}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>
                {tab === 'shifts' ? 'Shift' : 'Reading'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.spacer} />
          )}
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
              onRefresh={() => void loadAll(true)}
              tintColor="#2878E5"
            />
          }
        >
          <View style={styles.segmentRow}>
            {(
              [
                ['welfare', 'Welfare'],
                ['shifts', 'Shifts'],
                ['green', 'NAAC VII'],
              ] as const
            ).map(([key, label]) => (
              <TouchableOpacity
                key={key}
                style={[styles.segment, tab === key && styles.segmentActive]}
                onPress={() => setTab(key)}
              >
                <Text
                  style={[
                    styles.segmentText,
                    tab === key && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="large" color="#2878E5" />
              <Text style={styles.mutedText}>Loading audit metrics...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Ionicons name="alert-circle-outline" size={34} color="#D34E4E" />
              <Text style={styles.cardTitle}>Could not load metrics</Text>
              <Text style={styles.mutedText}>{error}</Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => void loadAll(true)}
              >
                <Text style={styles.primaryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : tab === 'welfare' ? (
            <View style={styles.card}>
              <Text style={styles.cardEyebrow}>ANONYMISED COMPLIANCE ROLLUP</Text>
              <Text style={styles.cardTitle}>Wellbeing, RPwD &amp; Equity</Text>
              <Text style={styles.mutedText}>
                Clinical notes and inquiry minutes remain locked away from
                general admin accounts.
              </Text>
              <View style={styles.kpiGrid}>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>
                    {welfare?.counseling_bookings_total ?? 0}
                  </Text>
                  <Text style={styles.kpiLabel}>Counseling slots</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>{welfare?.active_mentors ?? 0}</Text>
                  <Text style={styles.kpiLabel}>Active mentors</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>
                    {welfare?.trained_gatekeepers ?? 0}
                  </Text>
                  <Text style={styles.kpiLabel}>Trained staff</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>
                    {welfare?.open_accessibility_barriers ?? 0}
                  </Text>
                  <Text style={styles.kpiLabel}>Open RPwD items</Text>
                </View>
              </View>
            </View>
          ) : tab === 'shifts' ? (
            handovers.length === 0 ? (
              <View style={styles.stateBox}>
                <Ionicons name="swap-horizontal-outline" size={34} color="#94A3B8" />
                <Text style={styles.cardTitle}>No shift handovers yet</Text>
                <Text style={styles.mutedText}>
                  Log day/evening/night crew handovers to prevent ownership gaps.
                </Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setShiftModalOpen(true)}
                >
                  <Text style={styles.primaryBtnText}>Log Shift Handover</Text>
                </TouchableOpacity>
              </View>
            ) : (
              handovers.map((h) => (
                <View key={h.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardEyebrow}>
                      {h.crew_domain.toUpperCase()} {'\u00B7'}{' '}
                      {h.shift_label.toUpperCase()}
                    </Text>
                    <Text style={styles.mutedText}>
                      {formatTimestamp(h.created_at)}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>{h.building}</Text>
                  <Text style={styles.mutedText}>{h.incident_summary}</Text>
                  <Text style={styles.metaText}>
                    Open urgent tickets: {h.open_urgent_count}
                    {h.keys_handed_over_note
                      ? ` \u00B7 Keys: ${h.keys_handed_over_note}`
                      : ''}
                  </Text>
                </View>
              ))
            )
          ) : (
            <View style={styles.card}>
              <Text style={styles.cardEyebrow}>NAAC CRITERION VII LEDGER</Text>
              <Text style={styles.cardTitle}>Green &amp; Energy Totals</Text>
              <View style={styles.kpiGrid}>
                {UTILITY_METRICS.map((m) => (
                  <View key={m.value} style={styles.kpiBox}>
                    <Text style={styles.kpiVal}>
                      {green?.utility_totals?.[m.value] ?? 0} {m.unit}
                    </Text>
                    <Text style={styles.kpiLabel}>{m.label}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.metaText}>
                Student waste flags: {green?.open_waste_flags ?? 0} open {'\u00B7'}{' '}
                {green?.resolved_waste_flags ?? 0} resolved
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <KeyboardSheetModal
        visible={shiftModalOpen}
        eyebrow="SHIFT CONTINUITY"
        title="Log Shift Handover"
        onClose={() => setShiftModalOpen(false)}
        closeDisabled={saving}
      >
        <View style={styles.modalFields}>
          <View style={styles.chipRow}>
            {CREW_DOMAINS.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={[styles.chip, crewDomain === c.value && styles.chipActive]}
                onPress={() => setCrewDomain(c.value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    crewDomain === c.value && styles.chipTextActive,
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.chipRow}>
            {(['morning', 'evening', 'night'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, shiftLabel === s && styles.chipActive]}
                onPress={() => setShiftLabel(s)}
              >
                <Text
                  style={[
                    styles.chipText,
                    shiftLabel === s && styles.chipTextActive,
                  ]}
                >
                  {s.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Building / Gate / Zone *"
            placeholderTextColor="#9AA5B4"
            value={shiftBuilding}
            onChangeText={setShiftBuilding}
          />
          <TextInput
            style={styles.input}
            placeholder="Open urgent ticket count"
            placeholderTextColor="#9AA5B4"
            keyboardType="number-pad"
            value={urgentCount}
            onChangeText={setUrgentCount}
          />
          <TextInput
            style={styles.input}
            placeholder="Keys handed over (optional)"
            placeholderTextColor="#9AA5B4"
            value={keysNote}
            onChangeText={setKeysNote}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Shift status & pending tasks *"
            placeholderTextColor="#9AA5B4"
            multiline
            textAlignVertical="top"
            value={shiftSummary}
            onChangeText={setShiftSummary}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <TouchableOpacity
            style={[styles.primaryBtn, saving && styles.disabled]}
            disabled={saving}
            onPress={() => void handleSaveShift()}
          >
            <Text style={styles.primaryBtnText}>Save Handover</Text>
          </TouchableOpacity>
        </View>
      </KeyboardSheetModal>

      <KeyboardSheetModal
        visible={utilModalOpen}
        eyebrow="NAAC CRITERION VII"
        title="Log Utility Reading"
        onClose={() => setUtilModalOpen(false)}
        closeDisabled={saving}
      >
        <View style={styles.modalFields}>
          <View style={styles.chipRow}>
            {UTILITY_METRICS.map((m) => (
              <TouchableOpacity
                key={m.value}
                style={[styles.chip, metricType === m.value && styles.chipActive]}
                onPress={() => setMetricType(m.value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    metricType === m.value && styles.chipTextActive,
                  ]}
                >
                  {m.label} ({m.unit})
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Building / Campus Block *"
            placeholderTextColor="#9AA5B4"
            value={utilBuilding}
            onChangeText={setUtilBuilding}
          />
          <TextInput
            style={styles.input}
            placeholder="Reading value *"
            placeholderTextColor="#9AA5B4"
            keyboardType="decimal-pad"
            value={utilValue}
            onChangeText={setUtilValue}
          />
          <TextInput
            style={styles.input}
            placeholder="Notes (optional)"
            placeholderTextColor="#9AA5B4"
            value={utilNotes}
            onChangeText={setUtilNotes}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <TouchableOpacity
            style={[styles.primaryBtn, saving && styles.disabled]}
            disabled={saving}
            onPress={() => void handleSaveUtility()}
          >
            <Text style={styles.primaryBtnText}>Save Reading</Text>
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
  spacer: { width: 44 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2878E5',
    paddingHorizontal: 11,
    minHeight: 38,
    borderRadius: 9,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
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
    paddingHorizontal: 6,
  },
  segmentActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  segmentText: { fontSize: 11, fontWeight: '800', color: '#475569' },
  segmentTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 8,
  },
  cardEyebrow: { fontSize: 9, fontWeight: '800', color: '#2878E5', letterSpacing: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#172B4D' },
  mutedText: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  metaText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  kpiBox: {
    width: '47%',
    backgroundColor: '#F5F7FB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiVal: { fontSize: 18, fontWeight: '800', color: '#173D70' },
  kpiLabel: { fontSize: 11, color: '#64748B', marginTop: 3 },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  modalFields: { gap: 10 },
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
  input: {
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#172B4D',
  },
  textArea: { minHeight: 84 },
  formError: { color: '#D34E4E', fontSize: 12, fontWeight: '700' },
  primaryBtn: {
    backgroundColor: '#2878E5',
    minHeight: 46,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.6 },
});