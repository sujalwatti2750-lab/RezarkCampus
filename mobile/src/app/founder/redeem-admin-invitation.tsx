
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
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
import { supabase } from '../../lib/supabase';

export default function RedeemAdminInvitationScreen() {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);

  const redeemInvitation = async () => {
    const cleanToken = token.trim();

    if (!/^[a-fA-F0-9]{64}$/.test(cleanToken)) {
      Alert.alert(
        'Invalid invitation code',
        'Enter the complete 64-character invitation token.'
      );
      return;
    }

    setLoading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!userData.user) {
        throw new Error('Please sign in with your invited account first.');
      }

      if (!userData.user.email_confirmed_at) {
        throw new Error('Confirm your email address before redeeming.');
      }

      const { error } = await supabase.rpc(
        'redeem_admin_invitation',
        { p_token: cleanToken }
      );

      if (error) throw error;

      setToken('');

      Alert.alert(
        'Invitation redeemed',
        'Your university administrator membership has been activated.',
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/'),
          },
        ]
      );
    } catch (error: any) {
      console.error('Admin invitation redemption error:', error);

      Alert.alert(
        'Redemption failed',
        error?.message ?? 'Unable to redeem this invitation.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconContainer}>
          <Ionicons
            name="shield-checkmark-outline"
            size={43}
            color="#3157D5"
          />
        </View>

        <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
        <Text style={styles.heading}>Admin invitation</Text>

        <Text style={styles.description}>
          Enter the one-time invitation token issued by your university&apos;s
          Global Founder to activate your administrator membership.
        </Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>Invitation token</Text>

          <TextInput
            style={styles.input}
            value={token}
            onChangeText={setToken}
            placeholder="Paste your 64-character token"
            placeholderTextColor="#9AA4B5"
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            numberOfLines={3}
            editable={!loading}
          />

          <Text style={styles.helper}>
            The invitation is single-use, expires after 24 hours and
            is valid only for the invited email account.
          </Text>

          <TouchableOpacity
            style={[styles.button, loading && styles.disabledButton]}
            onPress={redeemInvitation}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.buttonText}>Redeem invitation</Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.securityNote}>
          <Ionicons
            name="lock-closed-outline"
            size={19}
            color="#16834B"
          />
          <Text style={styles.securityText}>
            Your invitation is verified by the Rezark Campus database.
            Your role cannot be changed by editing this screen.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.backButton}
          onPress={async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  router.replace('/login');
}}
          disabled={loading}
        >
          <Text style={styles.backText}>Go back</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 65,
    paddingBottom: 35,
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 23,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3157D5',
    letterSpacing: 2,
    textAlign: 'center',
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: '#172033',
    textAlign: 'center',
    marginTop: 10,
  },
  description: {
    fontSize: 13,
    lineHeight: 21,
    color: '#8992A2',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 28,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 19,
  },
  label: {
    fontSize: 13,
    color: '#344054',
    fontWeight: '700',
    marginBottom: 10,
  },
  input: {
    minHeight: 95,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E3E7EF',
    borderRadius: 12,
    padding: 13,
    color: '#172033',
    fontSize: 12,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 11,
    color: '#8992A2',
    lineHeight: 17,
    marginTop: 10,
  },
  button: {
    backgroundColor: '#3157D5',
    borderRadius: 12,
    minHeight: 51,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    marginTop: 21,
  },
  disabledButton: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 22,
    paddingHorizontal: 5,
  },
  securityText: {
    flex: 1,
    color: '#667085',
    fontSize: 11,
    lineHeight: 17,
  },
  backButton: {
    alignItems: 'center',
    padding: 16,
    marginTop: 10,
  },
  backText: {
    color: '#3157D5',
    fontSize: 13,
    fontWeight: '700',
  },
});
