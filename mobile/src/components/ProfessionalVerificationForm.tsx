import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  fetchMyProfessionalProfile,
  submitProfessionalCredential,
  submitProfessionalVerification,
  upsertProfessionalProfile,
  type CredentialType,
  type ProfessionalCategory,
  type ProfessionalCredentialRow,
  type ProfessionalProfileRow,
  type ProfessionalVerificationRow,
} from '@/lib/professional-verification';

interface ProfessionalVerificationFormProps {
  /** Optional university scope for university-admin verification review */
  universityId?: string | null;
  /** Called after profile save or verification submission */
  onUpdated?: () => void;
}

const CATEGORIES: { value: ProfessionalCategory; label: string }[] = [
  { value: 'electrician', label: 'Electrician' },
  { value: 'plumber', label: 'Plumber' },
  { value: 'ac_technician', label: 'AC Tech' },
  { value: 'mechanic', label: 'Mechanic' },
  { value: 'software_developer', label: 'Software Dev' },
  { value: 'designer', label: 'Designer' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'consultant', label: 'Consultant' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'other', label: 'Other' },
];

const CREDENTIAL_TYPES: { value: CredentialType; label: string }[] = [
  { value: 'licence', label: 'Licence' },
  { value: 'registration', label: 'Registration' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'degree', label: 'Degree' },
  { value: 'experience_letter', label: 'Experience Letter' },
  { value: 'portfolio', label: 'Portfolio' },
  { value: 'reference', label: 'Reference' },
];

export default function ProfessionalVerificationForm({
  universityId = null,
  onUpdated,
}: ProfessionalVerificationFormProps) {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingCredential, setSavingCredential] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);

  const [profile, setProfile] = useState<ProfessionalProfileRow | null>(null);
  const [credentials, setCredentials] = useState<ProfessionalCredentialRow[]>(
    []
  );
  const [verifications, setVerifications] = useState<
    ProfessionalVerificationRow[]
  >([]);

  // Profile fields
  const [profession, setProfession] = useState('');
  const [category, setCategory] =
    useState<ProfessionalCategory>('electrician');
  const [experienceYears, setExperienceYears] = useState('');
  const [serviceLocation, setServiceLocation] = useState('');
  const [qualificationSummary, setQualificationSummary] = useState('');
  const [bio, setBio] = useState('');

  // Credential fields
  const [credentialType, setCredentialType] =
    useState<CredentialType>('certificate');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const loadData = useCallback(async () => {
    try {
      const result = await fetchMyProfessionalProfile();
      setProfile(result.profile);
      setCredentials(result.credentials);
      setVerifications(result.verifications);

      if (result.profile) {
        setProfession(result.profile.profession);
        setCategory(result.profile.category as ProfessionalCategory);
        setExperienceYears(
          result.profile.experience_years
            ? String(result.profile.experience_years)
            : ''
        );
        setServiceLocation(result.profile.service_location ?? '');
        setQualificationSummary(result.profile.qualification_summary ?? '');
        setBio(result.profile.bio ?? '');
      }
    } catch (err) {
      Alert.alert(
        'Load failed',
        err instanceof Error
          ? err.message
          : 'Could not load your professional profile.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSaveProfile = async () => {
    if (savingProfile) return;
    if (profession.trim().length < 2) {
      Alert.alert(
        'Missing profession',
        'Please enter your profession (at least 2 characters).'
      );
      return;
    }

    const parsedYears = Number.parseInt(experienceYears.trim() || '0', 10);
    const safeYears = Number.isNaN(parsedYears) ? 0 : parsedYears;

    setSavingProfile(true);
    try {
      const saved = await upsertProfessionalProfile({
        profession,
        category,
        experienceYears: safeYears,
        serviceLocation,
        qualificationSummary,
        bio,
      });
      setProfile(saved);
      Alert.alert('Profile saved', 'Your professional profile has been updated.');
      onUpdated?.();
    } catch (err) {
      Alert.alert(
        'Save failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCredential = async () => {
    if (savingCredential) return;
    if (!profile) {
      Alert.alert(
        'Save profile first',
        'Please save your professional profile before adding credentials.'
      );
      return;
    }

    setSavingCredential(true);
    try {
      const created = await submitProfessionalCredential({
        professionalId: profile.id,
        credentialType,
        issuingAuthority,
        registrationNumber,
        expiryDate,
      });
      setCredentials((prev) => [created, ...prev]);
      setIssuingAuthority('');
      setRegistrationNumber('');
      setExpiryDate('');
      Alert.alert('Credential added', 'Submitted for verification review.');
      onUpdated?.();
    } catch (err) {
      Alert.alert(
        'Could not add credential',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSavingCredential(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (submittingApp) return;
    if (!profile) {
      Alert.alert(
        'Save profile first',
        'Please save your professional profile before applying for verification.'
      );
      return;
    }

    const hasPending = verifications.some((v) => v.status === 'pending');
    if (hasPending) {
      Alert.alert(
        'Already pending',
        'You already have a verification application under review.'
      );
      return;
    }

    setSubmittingApp(true);
    try {
      const created = await submitProfessionalVerification({
        professionalId: profile.id,
        universityId,
      });
      setVerifications((prev) => [created, ...prev]);
      Alert.alert(
        'Application submitted',
        'Your verification request is now pending review.'
      );
      onUpdated?.();
    } catch (err) {
      Alert.alert(
        'Submission failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSubmittingApp(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="small" color="#2878E5" />
        <Text style={styles.loadingText}>Loading verification profile...</Text>
      </View>
    );
  }

  const latestStatus = verifications[0]?.status ?? profile?.verification_status ?? 'unverified';
  const hasPendingApp = verifications.some((v) => v.status === 'pending');

  return (
    <KeyboardAvoidingView
      style={styles.flexOne}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Status Banner */}
        <View style={styles.statusCard}>
          <Ionicons
            name={
              latestStatus === 'verified'
                ? 'shield-checkmark'
                : latestStatus === 'pending'
                  ? 'time-outline'
                  : 'person-circle-outline'
            }
            size={24}
            color={
              latestStatus === 'verified'
                ? '#159B68'
                : latestStatus === 'pending'
                  ? '#D88A1B'
                  : '#2878E5'
            }
          />
          <View style={styles.flexOne}>
            <Text style={styles.statusTitle}>
              Status: {latestStatus.toUpperCase()}
            </Text>
            <Text style={styles.statusSub}>
              {latestStatus === 'verified'
                ? 'Your professional profile is verified.'
                : latestStatus === 'pending'
                  ? 'Your application is queued for review.'
                  : 'Save your profile, add credentials, and submit for review.'}
            </Text>
          </View>
        </View>

        {/* Section 1: Professional Profile */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Professional Profile</Text>

          <Text style={styles.label}>PROFESSION *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Certified Electrician"
            placeholderTextColor="#9AA5B5"
            value={profession}
            onChangeText={setProfession}
          />

          <Text style={styles.label}>CATEGORY</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((item) => {
              const active = category === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategory(item.value)}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>YEARS OF EXPERIENCE</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 3"
            placeholderTextColor="#9AA5B5"
            keyboardType="number-pad"
            value={experienceYears}
            onChangeText={setExperienceYears}
          />

          <Text style={styles.label}>SERVICE LOCATION</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Block A–D, Campus Maintenance"
            placeholderTextColor="#9AA5B5"
            value={serviceLocation}
            onChangeText={setServiceLocation}
          />

          <Text style={styles.label}>QUALIFICATION SUMMARY</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. ITI Electrical, 3 yrs campus work"
            placeholderTextColor="#9AA5B5"
            value={qualificationSummary}
            onChangeText={setQualificationSummary}
          />

          <Text style={styles.label}>BIO / NOTES</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Short summary of your skills and specialties..."
            placeholderTextColor="#9AA5B5"
            multiline
            textAlignVertical="top"
            value={bio}
            onChangeText={setBio}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, savingProfile && styles.btnDisabled]}
            disabled={savingProfile}
            onPress={() => void handleSaveProfile()}
          >
            {savingProfile ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {profile ? 'Update Profile' : 'Save Profile'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Section 2: Credentials */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>2. Credentials (Optional)</Text>

          <Text style={styles.label}>CREDENTIAL TYPE</Text>
          <View style={styles.chipRow}>
            {CREDENTIAL_TYPES.map((item) => {
              const active = credentialType === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCredentialType(item.value)}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>ISSUING AUTHORITY</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. NCVT / State Board"
            placeholderTextColor="#9AA5B5"
            value={issuingAuthority}
            onChangeText={setIssuingAuthority}
          />

          <Text style={styles.label}>REGISTRATION / LICENCE NUMBER</Text>
          <TextInput
            style={styles.input}
            placeholder="Optional"
            placeholderTextColor="#9AA5B5"
            value={registrationNumber}
            onChangeText={setRegistrationNumber}
          />

          <Text style={styles.label}>EXPIRY DATE (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder="Optional, e.g. 2028-12-31"
            placeholderTextColor="#9AA5B5"
            value={expiryDate}
            onChangeText={setExpiryDate}
          />

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              (!profile || savingCredential) && styles.btnDisabled,
            ]}
            disabled={!profile || savingCredential}
            onPress={() => void handleAddCredential()}
          >
            {savingCredential ? (
              <ActivityIndicator color="#2878E5" size="small" />
            ) : (
              <Text style={styles.secondaryBtnText}>Add Credential</Text>
            )}
          </TouchableOpacity>

          {credentials.length > 0 ? (
            <View style={styles.listWrap}>
              {credentials.map((cred) => (
                <View key={cred.id} style={styles.listItem}>
                  <View style={styles.flexOne}>
                    <Text style={styles.listItemTitle}>
                      {cred.credential_type.replace('_', ' ').toUpperCase()}
                    </Text>
                    <Text style={styles.listItemSub} numberOfLines={1}>
                      {cred.issuing_authority || 'Self-declared'}
                      {cred.registration_number
                        ? ` · ${cred.registration_number}`
                        : ''}
                    </Text>
                  </View>
                  <Text style={styles.listItemBadge}>
                    {cred.verification_status}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Section 3: Submit Verification */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            (!profile || hasPendingApp || submittingApp) && styles.btnDisabled,
          ]}
          disabled={!profile || hasPendingApp || submittingApp}
          onPress={() => void handleSubmitVerification()}
        >
          {submittingApp ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {hasPendingApp
                ? 'Verification Pending Review'
                : 'Submit for Verification'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  loadingWrap: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: { fontSize: 12, color: '#65748A' },
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5EDF9',
  },
  statusTitle: { fontSize: 13, fontWeight: '800', color: '#172B4D' },
  statusSub: { fontSize: 11, color: '#65748A', marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E7EBF1',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172B4D',
    marginBottom: 6,
  },
  label: {
    fontSize: 9,
    fontWeight: '800',
    color: '#718096',
    letterSpacing: 1.1,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#E7EBF1',
    backgroundColor: '#FAFBFD',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#172B4D',
  },
  textArea: { minHeight: 84 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F2F5F9',
  },
  chipActive: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#5B6B82' },
  chipTextActive: { color: '#FFFFFF' },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#2878E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  secondaryBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '800', color: '#2878E5' },
  submitBtn: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: '#159B68',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  btnDisabled: { opacity: 0.55 },
  listWrap: { marginTop: 14, gap: 8 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#E5EDF9',
  },
  listItemTitle: { fontSize: 11, fontWeight: '800', color: '#172B4D' },
  listItemSub: { fontSize: 10, color: '#65748A', marginTop: 2 },
  listItemBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D88A1B',
    textTransform: 'uppercase',
  },
});