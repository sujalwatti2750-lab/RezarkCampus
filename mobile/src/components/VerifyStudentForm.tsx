import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { claimStudentGr } from '@/lib/student-verification';

export function VerifyStudentForm({ universityId }: { universityId: string }) {
  const [grNumber, setGrNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

  const handleVerify = async () => {
    if (submitting) return;
    setFeedback(null);
    setSubmitting(true);

    try {
      const result = await claimStudentGr(universityId, grNumber);

      switch (result.status) {
        case 'verified':
        case 'already_verified':
          setFeedback({ tone: 'success', text: result.message });
          Alert.alert('Verified', result.message, [
            { text: 'Continue to Campus', onPress: () => router.replace('/tabs') },
          ]);
          break;

        case 'pending_manual_review':
          setFeedback({ tone: 'warning', text: result.message });
          break;

        case 'already_claimed':
        case 'ineligible':
        case 'invalid_input':
          setFeedback({ tone: 'error', text: result.message });
          break;
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Verification failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Verify Student Identity</Text>
          <Text style={styles.subtitle}>
            Enter your university-issued GR or registration number.
          </Text>

          <Text style={styles.label}>GR / REGISTRATION NUMBER</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. GR-2026-001"
            placeholderTextColor="#9AA5B4"
            autoCapitalize="characters"
            autoCorrect={false}
            value={grNumber}
            onChangeText={setGrNumber}
            editable={!submitting}
          />

          {feedback ? (
            <View style={[styles.banner, styles[feedback.tone]]}>
              <Text style={styles.bannerText}>{feedback.text}</Text>
            </View>
          ) : null}

          <Pressable
            style={[styles.button, submitting && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Verify GR Number</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  subtitle: { fontSize: 14, color: '#475569', marginBottom: 8 },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  banner: { padding: 12, borderRadius: 10 },
  success: { backgroundColor: '#DCFCE7' },
  warning: { backgroundColor: '#FEF3C7' },
  error: { backgroundColor: '#FEE2E2' },
  bannerText: { fontSize: 13, color: '#0F172A' },
  button: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});