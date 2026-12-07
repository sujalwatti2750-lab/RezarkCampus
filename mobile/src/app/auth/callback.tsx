
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function AuthCallbackScreen() {
  const [message, setMessage] = useState(
    'Completing authentication...'
  );

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        console.error('OAuth callback error:', error.message);
        setMessage('Unable to verify your session. Please try again.');
        return;
      }

      if (data.session) {
        console.log('OAuth user:', data.session.user.email);
        setMessage('Sign-in successful. Verifying your account...');
      } else {
        setMessage('Waiting for authentication to complete...');
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || !session) return;

      console.log('OAuth callback event:', event);
      console.log('OAuth authenticated user:', session.user.email);

      setMessage('Sign-in successful. Verifying your account...');
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#42AFFF" />

      <Text style={styles.title}>REZARK.</Text>

      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080F20',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 25,
  },
  message: {
    color: '#8C9AB0',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 15,
  },
});
