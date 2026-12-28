import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase } from '@/lib/supabase';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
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

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ code?: string | string[] }>();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyRecoveryLink = async () => {
      const code = Array.isArray(params.code)
        ? params.code[0]
        : params.code;

      if (!code) {
        if (active) {
          Alert.alert(
            'Invalid link',
            'The password reset link is missing its authentication code.'
          );
        }
        return;
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!active) return;

      if (error) {
        Alert.alert('Link verification failed', error.message);
        return;
      }

      setVerified(true);
    };

    verifyRecoveryLink();

    return () => {
      active = false;
    };
  }, [params.code]);

  const handleUpdatePassword = async () => {
    if (password.length < 6) {
      Alert.alert('Invalid password', 'Use at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please enter the same password twice.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      Alert.alert(
        'Password updated',
        'Your password has been changed successfully.',
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/tabs'),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Update failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={styles.logo}>
        REZARK<Text style={styles.blue}>.</Text>
      </Text>

      <Text style={styles.heading}>Reset password</Text>
      <Text style={styles.description}>
        Create a new password for your Rezark Campus account.
      </Text>

      {!verified ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#42AFFF" />
          <Text style={styles.description}>Verifying your reset link...</Text>
        </View>
      ) : (
        <>
          <Text style={styles.label}>NEW PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter new password"
            placeholderTextColor="#71829F"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            placeholderTextColor="#71829F"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <Pressable
            style={[styles.button, loading && styles.disabled]}
            onPress={handleUpdatePassword}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Update password →</Text>
            )}
          </Pressable>
        </>
      )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080F20',
    justifyContent: 'center',
    padding: 26,
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 55,
  },
  blue: {
    color: '#32A8FF',
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
  },
  description: {
    color: '#8C9AB0',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    marginBottom: 25,
  },
  label: {
    color: '#A8B8CE',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginTop: 17,
    marginBottom: 9,
  },
  input: {
    backgroundColor: '#111D31',
    borderWidth: 1,
    borderColor: '#293D5A',
    borderRadius: 12,
    padding: 17,
    color: '#FFFFFF',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#168EFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 28,
    minHeight: 55,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  disabled: {
    opacity: 0.6,
  },
  loading: {
    alignItems: 'center',
    marginTop: 25,
  },
});
