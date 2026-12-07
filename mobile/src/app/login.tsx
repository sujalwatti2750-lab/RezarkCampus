
import { supabase } from '@/lib/supabase';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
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

WebBrowser.maybeCompleteAuthSession();

type AuthMode = 'signin' | 'signup';

const REDIRECT_URL = 'rezarkcampus://auth/callback';
const RESET_REDIRECT_URL = 'rezarkcampus://auth/reset-password';

export default function LoginScreen() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Invalid password',
        'Password must contain at least 6 characters.'
      );
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: REDIRECT_URL,
          },
        });

        if (error) throw error;

        if (data.session) {
          Alert.alert('Account created', 'Your account is ready.');
          // Supabase session listener in the root layout handles navigation.
        } else {
          Alert.alert(
            'Verify your email',
            'We have sent a verification link to your email address. Verify it before signing in.'
          );
          setMode('signin');
          setPassword('');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        // Supabase session listener in the root layout handles navigation.
      }
    } catch (error: any) {
      Alert.alert(
        mode === 'signup' ? 'Registration failed' : 'Sign-in failed',
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: REDIRECT_URL,
          skipBrowserRedirect: true,
        },
      });
      if (data.url) {
  console.log('GOOGLE OAUTH URL:', data.url);
}

      if (error) throw error;

      if (!data.url) {
        throw new Error('Google sign-in URL could not be created.');
      }

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        REDIRECT_URL
      );

      if (result.type !== 'success') {
        if (result.type === 'cancel' || result.type === 'dismiss') {
          return;
        }

        throw new Error('Google sign-in was not completed.');
      }

      const parsedUrl = Linking.parse(result.url);
      const code = parsedUrl.queryParams?.code;

      if (typeof code !== 'string') {
        const errorMessage = parsedUrl.queryParams?.error_description;

        throw new Error(
          typeof errorMessage === 'string'
            ? errorMessage
            : 'Authentication code was not received.'
        );
      }

      const { error: sessionError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (sessionError) throw sessionError;

      // Supabase session listener in the root layout handles navigation.
    } catch (error: any) {
      Alert.alert(
        'Google sign-in failed',
        error.message || 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert('Email required', 'Enter your email address first.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: RESET_REDIRECT_URL,
        }
      );

      if (error) throw error;

      Alert.alert(
        'Check your email',
        'If an account exists for this address, you will receive a password reset link.'
      );
    } catch (error: any) {
      Alert.alert('Password reset failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.logo}>
            REZARK<Text style={styles.blue}>.</Text>
          </Text>

          <Text style={styles.brand}>CAMPUS SERVICES</Text>

          <View style={styles.hero}>
            <Text style={styles.tag}>YOUR CAMPUS. ONE PLATFORM.</Text>

            <Text style={styles.heading}>
              {mode === 'signin'
                ? 'Welcome\nback.'
                : 'Create your\naccount.'}
            </Text>

            <Text style={styles.description}>
              {mode === 'signin'
                ? 'Sign in to manage your campus services and requests.'
                : 'Join Rezark Campus and access your campus services.'}
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>

            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#71829F"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!loading}
            />

            <Text style={styles.label}>PASSWORD</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#71829F"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={
                mode === 'signin'
                  ? 'current-password'
                  : 'new-password'
              }
              editable={!loading}
            />

            {mode === 'signin' && (
              <Pressable
                style={styles.forgot}
                onPress={handleForgotPassword}
                disabled={loading}
              >
                <Text style={styles.forgotText}>
                  Forgot password?
                </Text>
              </Pressable>
            )}

            <Pressable
              style={[styles.button, loading && styles.disabled]}
              onPress={handleEmailAuth}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>
                  {mode === 'signin'
                    ? 'Sign in  →'
                    : 'Create account  →'}
                </Text>
              )}
            </Pressable>

            <View style={styles.separator}>
              <View style={styles.line} />
              <Text style={styles.orText}>OR CONTINUE WITH</Text>
              <View style={styles.line} />
            </View>

            <Pressable
              style={[
                styles.googleButton,
                loading && styles.disabled,
              ]}
              onPress={handleGoogleSignIn}
              disabled={loading}
            >
              <Text style={styles.googleG}>G</Text>
              <Text style={styles.googleText}>
                Continue with Google
              </Text>
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                {mode === 'signin'
                  ? "Don't have an account? "
                  : 'Already have an account? '}
              </Text>

              <Pressable
                onPress={() => {
                  setMode(
                    mode === 'signin' ? 'signup' : 'signin'
                  );
                  setPassword('');
                }}
                disabled={loading}
              >
                <Text style={styles.switchLink}>
                  {mode === 'signin'
                    ? 'Create account'
                    : 'Sign in'}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.note}>
              Access is intended for authorised members of your institution.
            </Text>
          </View>

          <Text style={styles.footer}>
            BUILT FOR BETTER CAMPUSES.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080F20',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: 22,
    paddingBottom: 30,
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  blue: {
    color: '#32A8FF',
  },
  brand: {
    color: '#71829F',
    fontSize: 9,
    letterSpacing: 3,
    marginTop: 3,
  },
  hero: {
    marginTop: 65,
    marginBottom: 35,
  },
  tag: {
    color: '#42AFFF',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 46,
    fontWeight: '800',
    lineHeight: 53,
    marginTop: 14,
  },
  description: {
    color: '#8C9AB0',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
  },
  form: {
    gap: 12,
  },
  label: {
    color: '#A8B8CE',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#111D31',
    borderWidth: 1,
    borderColor: '#293D5A',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 14,
  },
  forgot: {
    alignSelf: 'flex-end',
    paddingVertical: 7,
  },
  forgotText: {
    color: '#42AFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#168EFF',
    paddingVertical: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
    minHeight: 56,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  disabled: {
    opacity: 0.6,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 12,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#293D5A',
  },
  orText: {
    color: '#71829F',
    fontSize: 9,
    letterSpacing: 1.5,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#111D31',
    borderWidth: 1,
    borderColor: '#293D5A',
    borderRadius: 12,
    paddingVertical: 16,
  },
  googleG: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  googleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  switchText: {
    color: '#8C9AB0',
    fontSize: 12,
  },
  switchLink: {
    color: '#42AFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  note: {
    color: '#71829F',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 20,
  },
  footer: {
    color: '#52627B',
    fontSize: 9,
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 45,
  },
});
