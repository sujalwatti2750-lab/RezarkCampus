import ProfessionalVerificationForm from '@/components/ProfessionalVerificationForm';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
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

export default function VerifyChooseRoleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState<string>('');
  const [userId, setUserId] = useState<string | null>(null);
  const [universityId, setUniversityId] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [showStudentModal, setShowStudentModal] = useState(false);
  const [grNumber, setGrNumber] = useState('');
  const [grError, setGrError] = useState<string | null>(null);
  const [submittingGr, setSubmittingGr] = useState(false);

  const [showProModal, setShowProModal] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadContext = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!mounted) return;

        if (!user) {
          router.replace('/role-selection');
          return;
        }

        setUserId(user.id);
        setEmail(user.email || '');

        const { data: univ } = await supabase
          .from('universities')
          .select('id')
          .limit(1)
          .maybeSingle();

        if (mounted && univ?.id) {
          setUniversityId(univ.id);
        }
      } finally {
        if (mounted) setLoadingUser(false);
      }
    };

    void loadContext();

    return () => {
      mounted = false;
    };
  }, [router]);

  const handleSubmitGr = async () => {
    const normalized = grNumber.trim().toUpperCase();
    if (normalized.length < 4) {
      setGrError('Please enter a valid GR number (at least 4 characters).');
      return;
    }

    if (!userId) {
      setGrError('Session expired. Please sign in again.');
      return;
    }

    setGrError(null);
    setSubmittingGr(true);

    try {
      const payload: Record<string, unknown> = {
        user_id: userId,
        normalized_gr_number: normalized,
        verification_method: 'manual_gr',
        status: 'pending',
      };

      if (universityId) {
        payload.university_id = universityId;
      }

      const { error } = await (
        supabase.from('student_verifications') as unknown as {
          insert: (
            values: Record<string, unknown>
          ) => Promise<{ error: { message: string } | null }>;
        }
      ).insert(payload);

      if (error) {
        throw new Error(error.message);
      }

      setShowStudentModal(false);
      setGrNumber('');
      router.replace('/verify/pending');
    } catch (err) {
      Alert.alert(
        'Submission failed',
        err instanceof Error
          ? err.message
          : 'Could not submit your GR number. Please try again.'
      );
    } finally {
      setSubmittingGr(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Do you want to sign out of this account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/');
        },
      },
    ]);
  };

  if (loadingUser) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color="#2878E5" />
        <Text style={styles.loadingText}>Checking your account...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.flexOne}>
            <Text style={styles.eyebrow}>ACCOUNT VERIFICATION</Text>
            <Text style={styles.heading}>Choose your role</Text>
            <Text style={styles.subtitle}>
              Verify your campus identity to unlock Rezark Campus.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color="#2878E5"
            />
          </View>
        </View>

        {email ? (
          <View style={styles.emailBanner}>
            <Ionicons name="logo-google" size={16} color="#DB4437" />
            <Text style={styles.emailBannerText} numberOfLines={1}>
              Signed in as {email}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.82}
          onPress={() => {
            setGrError(null);
            setShowStudentModal(true);
          }}
        >
          <View style={[styles.roleIcon, { backgroundColor: '#EAF2FF' }]}>
            <Ionicons name="school-outline" size={26} color="#2563EB" />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.roleTitle}>I am a Student</Text>
            <Text style={styles.roleDescription}>
              Submit your university GR number for quick admin verification.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#8995A6" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.82}
          onPress={() => setShowProModal(true)}
        >
          <View style={[styles.roleIcon, { backgroundColor: '#F0EBFF' }]}>
            <Ionicons name="construct-outline" size={26} color="#7C3AED" />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.roleTitle}>I am a Professional</Text>
            <Text style={styles.roleDescription}>
              Add your technician profile and credentials for review.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#8995A6" />
        </TouchableOpacity>

        <View style={styles.infoNote}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color="#2878E5"
          />
          <Text style={styles.infoNoteText}>
            Only verified students and authorised professionals can access
            campus service requests.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.signOutBtn}
          activeOpacity={0.8}
          onPress={handleSignOut}
        >
          <Ionicons name="log-out-outline" size={18} color="#D94D4D" />
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={showStudentModal}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!submittingGr) setShowStudentModal(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Student GR Verification</Text>
              <Pressable
                style={styles.closeBtn}
                hitSlop={10}
                disabled={submittingGr}
                onPress={() => setShowStudentModal(false)}
              >
                <Ionicons name="close" size={20} color="#172B4D" />
              </Pressable>
            </View>

            <Text style={styles.sheetSubtitle}>
              Enter your official university GR number. An admin will review and
              activate your account.
            </Text>

            <Text style={styles.inputLabel}>GR Number</Text>
            <TextInput
              style={[styles.input, grError && styles.inputError]}
              placeholder="e.g. 2026CSE0142"
              placeholderTextColor="#9AA5B4"
              autoCapitalize="characters"
              autoCorrect={false}
              value={grNumber}
              editable={!submittingGr}
              onChangeText={(text) => {
                setGrNumber(text);
                if (grError) setGrError(null);
              }}
            />
            {grError ? <Text style={styles.errorText}>{grError}</Text> : null}

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                submittingGr && styles.disabledBtn,
              ]}
              disabled={submittingGr}
              onPress={() => void handleSubmitGr()}
            >
              {submittingGr ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  Submit for Verification
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showProModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowProModal(false)}
      >
        <View
          style={[
            styles.fullModal,
            {
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <View style={styles.fullModalHeader}>
            <Text style={styles.sheetTitle}>Professional Verification</Text>
            <Pressable
              style={styles.closeBtn}
              hitSlop={10}
              onPress={() => setShowProModal(false)}
            >
              <Ionicons name="close" size={20} color="#172B4D" />
            </Pressable>
          </View>

          <ProfessionalVerificationForm
            universityId={universityId}
            onUpdated={() => {
              setShowProModal(false);
              router.replace('/verify/pending');
            }}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FB' },
  flexOne: { flex: 1 },
  loadingWrap: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { fontSize: 12, color: '#65748A', fontWeight: '600' },
  container: { paddingHorizontal: 20, paddingTop: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heading: {
    color: '#172554',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 6,
  },
  subtitle: {
    color: '#65748A',
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EDF9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 18,
  },
  emailBannerText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
    flex: 1,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E7EBF1',
  },
  roleIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: { fontSize: 15, fontWeight: '800', color: '#172554' },
  roleDescription: {
    fontSize: 11,
    color: '#65748A',
    marginTop: 4,
    lineHeight: 17,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EAF2FF',
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 11,
    color: '#244D83',
    lineHeight: 17,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#F2DCDC',
    backgroundColor: '#FFF9F9',
    borderRadius: 13,
    minHeight: 48,
    marginTop: 26,
  },
  signOutText: { fontSize: 12, fontWeight: '800', color: '#D94D4D' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#172554' },
  sheetSubtitle: { fontSize: 12, color: '#65748A', lineHeight: 18 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#172554', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: 14,
    color: '#172554',
    backgroundColor: '#F8FAFC',
  },
  inputError: { borderColor: '#D64545' },
  errorText: { fontSize: 11, color: '#D64545', fontWeight: '600' },
  primaryBtn: {
    backgroundColor: '#172554',
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
  fullModal: { flex: 1, backgroundColor: '#F5F7FB' },
  fullModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7EBF1',
  },
});