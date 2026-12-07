
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function testSupabaseConnection() {
  if (!supabaseUrl || !publishableKey) {
    return {
      success: false,
      message: 'Missing Supabase environment variables.',
    };
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/auth/v1/settings`,
      {
        method: 'GET',
        headers: {
          apikey: publishableKey,
        },
      }
    );

    if (!response.ok) {
      return {
        success: false,
        message: `Supabase responded with HTTP ${response.status}.`,
      };
    }

    const settings = await response.json();

    return {
      success: true,
      message: 'Successfully connected to Supabase.',
      emailConfirmation: settings.mailer_autoconfirm,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : 'Unknown connection error.',
    };
  }
}

