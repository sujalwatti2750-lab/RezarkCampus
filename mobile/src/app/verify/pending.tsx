import { resolvePostAuthRoute } from '@/lib/access-gate';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

export default function VerifyPendingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);

  const handleCheckStatus = async () => {
    if (checking) return;
    setChecking(true);

    try {
      const target = await resolvePostAuthRoute();

      if (target === '/verify/pending') {
        Alert.alert(
          'Still under review',
          'Your verification request is still pending admin approval. Please check back shortly.'
        );
        return;
      }

      router.replace(target);
    } catch (err) {
      Alert.alert(
        'Could not check status',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setChecking(false);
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
      >
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="time-outline" size={38} color="#D88A1B" />
          </View>

          <View style={styles.badge}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>PENDING REVIEW</Text>
          </View>

          <Text style={styles.title}>Verification in progress</Text>

          <Text style={styles.description}>
            We have received your verification details. Your university admin
            team will review and activate your account shortly.
          </Text>

          <TouchableOpacity
            style={[styles.primaryBtn, checking && styles.disabledBtn]}
            activeOpacity={0.85}
            disabled={checking}
            onPress={() => void handleCheckStatus()}
          >
            {checking ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Check Status</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.8}
            disabled={checking}
            onPress={handleSignOut}
          >
            <Ionicons name="log-out-outline" size={18} color="#D94D4D" />
            <Text style={styles.secondaryBtnText}>Sign out</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          REZARK CAMPUS · VERIFIED ACCESS ONLY
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FB' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7EBF1',
  },
  iconCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#FFF4DF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF4DF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 14,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D88A1B',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D88A1B',
    letterSpacing: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#172554',
    textAlign: 'center',
  },
  description: {
    fontSize: 12,
    color: '#65748A',
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 13,
    backgroundColor: '#172554',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  disabledBtn: { opacity: 0.65 },
  secondaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F2DCDC',
    backgroundColor: '#FFF9F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', color: '#D94D4D' },
  footer: {
    textAlign: 'center',
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#8995A6',
    marginTop: 20,
  },
});