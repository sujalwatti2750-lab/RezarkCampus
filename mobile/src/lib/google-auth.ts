import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/lib/supabase';

// Ensures the auth browser session closes cleanly when returning to the app
WebBrowser.maybeCompleteAuthSession();

function extractTokensFromUrl(url: string) {
  const parsed = new URL(url);
  const hashParams = new URLSearchParams(
    parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash
  );
  const queryParams = parsed.searchParams;

  return {
    code: queryParams.get('code') ?? hashParams.get('code'),
    accessToken:
      hashParams.get('access_token') ?? queryParams.get('access_token'),
    refreshToken:
      hashParams.get('refresh_token') ?? queryParams.get('refresh_token'),
    errorDescription:
      hashParams.get('error_description') ??
      queryParams.get('error_description') ??
      hashParams.get('error') ??
      queryParams.get('error'),
  };
}

export async function signInWithGoogle() {
  // Generates an exp://... URL in Expo Go, or your custom scheme in EAS builds
  const redirectTo = AuthSession.makeRedirectUri({
    path: 'auth/callback',
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    throw error;
  }

  if (!data?.url) {
    throw new Error('Could not generate Google sign-in URL.');
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type === 'cancel' || result.type === 'dismiss') {
    return { cancelled: true };
  }

  if (result.type !== 'success' || !result.url) {
    throw new Error('Google sign-in did not complete. Please try again.');
  }

  const { code, accessToken, refreshToken, errorDescription } =
    extractTokensFromUrl(result.url);

  if (errorDescription) {
    throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, ' ')));
  }

  if (code) {
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return { cancelled: false };
  }

  if (accessToken && refreshToken) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (sessionError) throw sessionError;
    return { cancelled: false };
  }

  throw new Error('No authentication session returned from Google.');
}