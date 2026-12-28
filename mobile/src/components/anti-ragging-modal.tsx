import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import {
  ANTI_RAGGING_HELPLINE,
  getCurrentStudentScope,
  submitAntiRaggingReport,
  upsertAntiRaggingUndertaking,
  type AntiRaggingChannel,
} from '@/lib/safety-and-hostel';
import { toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const CHANNELS: { value: AntiRaggingChannel; label: string }[] = [
  { value: 'online_harassment', label: 'Online / Social' },
  { value: 'whatsapp_screenshot', label: 'WhatsApp Proof' },
  { value: 'hostel_patrol', label: 'Hostel Block' },
  { value: 'in_app', label: 'Campus Safety' },
];

export default function AntiRaggingModal({ visible, onClose }: Props) {
  const [mode, setMode] = useState<'report' | 'undertaking'>('report');
  const [channel, setChannel] = useState<AntiRaggingChannel>('online_harassment');
  const [incidentType, setIncidentType] = useState('harassment');
  const [accusedDepartment, setAccusedDepartment] = useState('');
  const [locationSummary, setLocationSummary] = useState('');
  const [summary, setSummary] = useState('');
  const [isPenalOffence, setIsPenalOffence] = useState(false);
  const [exifStripped, setExifStripped] = useState(true);

  const [academicYear, setAcademicYear] = useState('2026-27');
  const [hostelBlock, setHostelBlock] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [studentSigned, setStudentSigned] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: 'report' | 'undertaking') => {
    setMode(nextMode);
    setFormError(null);
  };

  const handleSubmitReport = async () => {
    if (summary.trim().length < 10) {
      setFormError('Please describe the incident in at least 10 characters.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const scope = await getCurrentStudentScope();
      const caseId = await submitAntiRaggingReport({
        universityId: scope.universityId,
        campusId: scope.campusId,
        channel,
        incidentType,
        isPenalOffence,
        accusedDepartment,
        locationSummary,
        summary,
        exifStripped,
      });

      setSummary('');
      setAccusedDepartment('');
      setLocationSummary('');
      Alert.alert(
        'Confidential report filed',
        isPenalOffence
          ? `Case ${caseId.slice(0, 8)} logged with a 24-hour penal escalation window for the Anti-Ragging Committee.`
          : `Case ${caseId.slice(0, 8)} routed only to the Anti-Ragging Committee (excluded from general admin queues).`,
        [{ text: 'Done', onPress: onClose }]
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not file your report. Please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveUndertaking = async () => {
    if (!academicYear.trim()) {
      setFormError('Academic year is required (for example, 2026-27).');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const scope = await getCurrentStudentScope();
      await upsertAntiRaggingUndertaking({
        universityId: scope.universityId,
        campusId: scope.campusId,
        academicYear,
        hostelBlock,
        externalReferenceCode: externalRef,
        studentSigned,
      });

      Alert.alert(
        'Undertaking recorded',
        'Your annual anti-ragging undertaking status is saved for your hostel record.',
        [{ text: 'Done', onPress: onClose }]
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not save your undertaking. Please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardSheetModal
      visible={visible}
      eyebrow="ISOLATED COMMITTEE VAULT"
      eyebrowColor="#B91C1C"
      title="Anti-Ragging & Undertaking"
      onClose={onClose}
      closeDisabled={submitting}
    >
      <View style={styles.helplineBanner}>
        <Ionicons name="call-outline" size={18} color="#991B1B" />
        <Text style={styles.helplineText}>
          National Anti-Ragging Helpline: {ANTI_RAGGING_HELPLINE}
        </Text>
      </View>

      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, mode === 'report' && styles.tabActive]}
          onPress={() => switchMode('report')}
        >
          <Text
            style={[styles.tabText, mode === 'report' && styles.tabTextActive]}
            numberOfLines={1}
          >
            File Report
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, mode === 'undertaking' && styles.tabActive]}
          onPress={() => switchMode('undertaking')}
        >
          <Text
            style={[
              styles.tabText,
              mode === 'undertaking' && styles.tabTextActive,
            ]}
            numberOfLines={1}
          >
            Annual Undertaking
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formBody}>
        {mode === 'report' ? (
          <>
            <Text style={styles.label}>INCIDENT CHANNEL</Text>
            <View style={styles.chipWrap}>
              {CHANNELS.map((c) => {
                const active = channel === c.value;
                return (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setChannel(c.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>CATEGORY</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. harassment, forced chores, online threat"
              placeholderTextColor="#9AA5B4"
              value={incidentType}
              onChangeText={setIncidentType}
            />

            <Text style={styles.label}>DEPARTMENT / BLOCK (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Hostel Block B"
              placeholderTextColor="#9AA5B4"
              value={accusedDepartment}
              onChangeText={setAccusedDepartment}
            />

            <Text style={styles.label}>LOCATION SUMMARY (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Corridor 3 or WhatsApp group"
              placeholderTextColor="#9AA5B4"
              value={locationSummary}
              onChangeText={setLocationSummary}
            />

            <Text style={styles.label}>DETAILS *</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                formError ? styles.inputError : null,
              ]}
              placeholder="Describe what happened. Only the Anti-Ragging Committee can view this."
              placeholderTextColor="#9AA5B4"
              value={summary}
              onChangeText={(t) => {
                setSummary(t);
                if (formError) setFormError(null);
              }}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setIsPenalOffence((prev) => !prev)}
            >
              <Ionicons
                name={isPenalOffence ? 'checkbox' : 'square-outline'}
                size={22}
                color="#B91C1C"
              />
              <Text style={styles.toggleText}>
                Penal offence / severe threat (flags 24-hour police reporting
                window)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setExifStripped((prev) => !prev)}
            >
              <Ionicons
                name={exifStripped ? 'checkbox' : 'square-outline'}
                size={22}
                color="#2878E5"
              />
              <Text style={styles.toggleText}>
                Confirm any attached screenshots are cropped/EXIF-stripped
                before committee review
              </Text>
            </TouchableOpacity>

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.disabled]}
              disabled={submitting}
              onPress={() => void handleSubmitReport()}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  Submit to Committee Vault
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>ACADEMIC YEAR *</Text>
            <TextInput
              style={[styles.input, formError ? styles.inputError : null]}
              placeholder="2026-27"
              placeholderTextColor="#9AA5B4"
              value={academicYear}
              onChangeText={(t) => {
                setAcademicYear(t);
                if (formError) setFormError(null);
              }}
            />

            <Text style={styles.label}>HOSTEL BLOCK</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Tagore Hostel / Block A"
              placeholderTextColor="#9AA5B4"
              value={hostelBlock}
              onChangeText={setHostelBlock}
            />

            <Text style={styles.label}>
              ANTIRAGGING.IN REFERENCE CODE (OPTIONAL)
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. AR-2026-99812"
              placeholderTextColor="#9AA5B4"
              autoCapitalize="characters"
              value={externalRef}
              onChangeText={setExternalRef}
            />

            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setStudentSigned((prev) => !prev)}
            >
              <Ionicons
                name={studentSigned ? 'checkbox' : 'square-outline'}
                size={22}
                color="#159B68"
              />
              <Text style={styles.toggleText}>
                I confirm my student anti-ragging undertaking is completed for
                this academic year.
              </Text>
            </TouchableOpacity>

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.disabled]}
              disabled={submitting}
              onPress={() => void handleSaveUndertaking()}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Save Undertaking</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardSheetModal>
  );
}

const styles = StyleSheet.create({
  helplineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 11,
  },
  helplineText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: '#991B1B',
  },
  tabsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  tabActive: { backgroundColor: '#172B4D' },
  tabText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  formBody: { paddingTop: 10, gap: 6 },
  label: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginTop: 8,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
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
    marginTop: 4,
  },
  inputError: { borderColor: '#D34E4E' },
  textArea: { minHeight: 92 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 10,
    paddingVertical: 4,
  },
  toggleText: { flex: 1, fontSize: 12, color: '#334155', lineHeight: 17 },
  errorText: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  primaryBtn: {
    backgroundColor: '#B91C1C',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.6 },
});