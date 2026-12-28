import { ThemeProvider } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type MembershipRole =
  | 'student'
  | 'professional'
  | 'university_operator'
  | 'teacher'
  | 'staff'
  | 'admin';

type MembershipRow = {
  role: MembershipRole;
  status: string;
  is_default: boolean | null;
};

type DashboardRoute =
  | '/founder'
  | '/founder/redeem-admin-invitation'
  | '/admin'
  | '/tabs'
  | '/professional';

type AccessResult =
  | {
      userId: string;
      isOnRedemptionRoute: boolean;
      status: 'error';
      message: string;
    }
  | {
      userId: string;
      isOnRedemptionRoute: boolean;
      status: 'ready';
      dashboard: DashboardRoute | null;
    };

const ADMIN_REDEMPTION_ROUTE: DashboardRoute =
  '/founder/redeem-admin-invitation';
const PUBLIC_ROOTS = new Set(['', 'login', 'role-selection', 'auth']);
const SHARED_AUTH_ROOTS = new Set(['assistant', 'notifications']);

function mapMembershipRoleToRoute(role: MembershipRole): DashboardRoute | null {
  switch (role) {
    case 'admin':
    case 'university_operator':
    case 'staff':
      return '/admin';
    case 'professional':
      return '/professional';
    case 'student':
      return '/tabs';
    case 'teacher':
      // Deferred from Day-1 MVP dashboards until role UX is defined.
      return null;
    default:
      return null;
  }
}

function resolveDashboardRoute(
  platformRole: string | null,
  legacyProfileRole: string | null,
  memberships: MembershipRow[]
): DashboardRoute | null {
  if (platformRole === 'founder') {
    return '/founder';
  }

  const activeMemberships = memberships.filter(
    (membership) => membership.status === 'active'
  );

  if (activeMemberships.length > 0) {
    const defaultMembership = activeMemberships.find(
      (membership) => membership.is_default === true
    );
    if (defaultMembership) {
      const defaultRoute = mapMembershipRoleToRoute(defaultMembership.role);
      if (defaultRoute) return defaultRoute;
    }

    const priorityOrder: MembershipRole[] = [
      'admin',
      'university_operator',
      'staff',
      'professional',
      'student',
    ];

    for (const role of priorityOrder) {
      if (activeMemberships.some((membership) => membership.role === role)) {
        return mapMembershipRoleToRoute(role);
      }
    }
  }

  if (
    memberships.some(
      (membership) =>
        membership.role === 'admin' && membership.status === 'pending'
    )
  ) {
    return ADMIN_REDEMPTION_ROUTE;
  }

  // Compatibility fallback for freshly signed-up students before university assignment;
  // backend RLS still enforces active university_memberships on all tenant data.
  if (memberships.length === 0 && legacyProfileRole === 'student') {
    return '/tabs';
  }

  return null;
}

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const currentRoute = segments[0] ?? '';
  const currentPath = segments.length > 0 ? `/${segments.join('/')}` : '/';
  const isPasswordResetRoute = currentPath === '/auth/reset-password';
  const isOnRedemptionRoute = currentPath === ADMIN_REDEMPTION_ROUTE;

  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [accessResult, setAccessResult] = useState<AccessResult | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const userId = session?.user.id ?? null;
  const activeAccess =
    userId && accessResult?.userId === userId ? accessResult : null;

  // Pause routing while silently re-verifying membership right after leaving invite redemption.
  const isRecheckingRedemption =
    activeAccess?.status === 'ready' &&
    activeAccess.dashboard === ADMIN_REDEMPTION_ROUTE &&
    activeAccess.isOnRedemptionRoute !== isOnRedemptionRoute;

  // Restore and subscribe to Supabase auth session.
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error('SESSION RESTORATION ERROR:', error.message);
      }

      setSession(data.session);
      setSessionChecked(true);
    };

    void initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      if (!newSession) {
        setAccessResult(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load verified platform role and university memberships for the active user.
  useEffect(() => {
    if (!sessionChecked || !userId) return;

    let cancelled = false;

    const loadAccess = async () => {
      const [profileResult, membershipResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('role, platform_role')
          .eq('id', userId)
          .single(),
        supabase
          .from('university_memberships')
          .select('role, status, is_default')
          .eq('user_id', userId),
      ]);

      if (cancelled) return;

      if (profileResult.error) {
        console.error('PROFILE LOADING ERROR:', profileResult.error.message);
        setAccessResult({
          userId,
          isOnRedemptionRoute,
          status: 'error',
          message: 'Could not verify your account profile. Please retry.',
        });
        return;
      }

      if (membershipResult.error) {
        console.error(
          'MEMBERSHIP LOADING ERROR:',
          membershipResult.error.message
        );
        setAccessResult({
          userId,
          isOnRedemptionRoute,
          status: 'error',
          message:
            'Could not verify your university access. Please check your connection and retry.',
        });
        return;
      }

      const memberships = (membershipResult.data ?? []) as MembershipRow[];
      const dashboard = resolveDashboardRoute(
        profileResult.data.platform_role ?? null,
        profileResult.data.role ?? null,
        memberships
      );

      setAccessResult({
        userId,
        isOnRedemptionRoute,
        status: 'ready',
        dashboard,
      });
    };

    void loadAccess();

    return () => {
      cancelled = true;
    };
  }, [sessionChecked, userId, reloadNonce, isOnRedemptionRoute]);

  // Route users according to verified session and access state.
  useEffect(() => {
    if (!sessionChecked || isPasswordResetRoute) return;

    const isPublicRoute = PUBLIC_ROOTS.has(currentRoute);

    if (!session) {
      if (!isPublicRoute) {
        router.replace('/');
      }
      return;
    }

    if (!activeAccess || activeAccess.status !== 'ready' || isRecheckingRedemption) {
      return;
    }

    const { dashboard } = activeAccess;
    if (!dashboard) return;

    if (dashboard === ADMIN_REDEMPTION_ROUTE) {
      if (!isOnRedemptionRoute) {
        router.replace(ADMIN_REDEMPTION_ROUTE);
      }
      return;
    }

    if (SHARED_AUTH_ROOTS.has(currentRoute) || isOnRedemptionRoute) {
      return;
    }

    const expectedRoot = dashboard.split('/')[1] ?? '';
    if (currentRoute !== expectedRoot) {
      router.replace(dashboard);
    }
  }, [
    session,
    sessionChecked,
    activeAccess,
    isRecheckingRedemption,
    currentRoute,
    isOnRedemptionRoute,
    isPasswordResetRoute,
    router,
  ]);

  const handleRetry = () => {
    setAccessResult(null);
    setReloadNonce((n) => n + 1);
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('SIGN OUT ERROR:', error.message);
    }
  };

  if (!sessionChecked) {
    return null;
  }

  const showAccessLoading =
    Boolean(session) && !isPasswordResetRoute && activeAccess === null;

  const showAccessError =
    Boolean(session) &&
    !isPasswordResetRoute &&
    activeAccess?.status === 'error';

  const showUnassignedRole =
    Boolean(session) &&
    !isPasswordResetRoute &&
    activeAccess?.status === 'ready' &&
    activeAccess.dashboard === null;

  return (
    <ThemeProvider>
      {showAccessLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color="#2878E5" />
          <Text style={styles.stateSubtitle}>
            Verifying your campus access...
          </Text>
        </View>
      ) : showAccessError && activeAccess?.status === 'error' ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateTitle}>Access check failed</Text>
          <Text style={styles.stateSubtitle}>{activeAccess.message}</Text>
          <View style={styles.stateActions}>
            <Pressable style={styles.primaryButton} onPress={handleRetry}>
              <Text style={styles.primaryButtonText}>Retry</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={handleSignOut}>
              <Text style={styles.secondaryButtonText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      ) : showUnassignedRole ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateTitle}>Access not activated yet</Text>
          <Text style={styles.stateSubtitle}>
            Your account does not currently have an active supported campus
            dashboard assigned. Contact your university administrator or sign
            out to switch accounts.
          </Text>
          <View style={styles.stateActions}>
            <Pressable style={styles.primaryButton} onPress={handleRetry}>
              <Text style={styles.primaryButtonText}>Check again</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={handleSignOut}>
              <Text style={styles.secondaryButtonText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="role-selection" />
          <Stack.Screen name="login" />
          <Stack.Screen name="tabs" />
          <Stack.Screen name="professional" />
          <Stack.Screen name="admin" />
          <Stack.Screen name="founder" />
          <Stack.Screen name="assistant" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="auth/callback" />
          <Stack.Screen name="auth/reset-password" />
        </Stack>
      )}
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  stateContainer: {
    flex: 1,
    backgroundColor: '#F7F9FC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  stateTitle: {
    color: '#17253C',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateSubtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  stateActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: '#2878E5',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#E9EEF5',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  secondaryButtonText: {
    color: '#17253C',
    fontSize: 13,
    fontWeight: '700',
  },
});