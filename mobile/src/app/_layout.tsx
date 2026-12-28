import { ThemeProvider } from '@/context/ThemeContext';
import {
  CURRENT_DPDP_POLICY_VERSION,
  hasCurrentUserConsent,
  recordCurrentUserConsent,
} from '@/lib/governance';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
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
      consentGranted: boolean;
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
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  const activeAccess =
    userId && accessResult?.userId === userId ? accessResult : null;

  const isRecheckingRedemption =
    activeAccess?.status === 'ready' &&
    activeAccess.dashboard === ADMIN_REDEMPTION_ROUTE &&
    activeAccess.isOnRedemptionRoute !== isOnRedemptionRoute;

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

  useEffect(() => {
    if (!sessionChecked || !userId) return;

    let cancelled = false;

    const loadAccess = async () => {
      try {
        const [profileResult, membershipResult, consentGranted] =
          await Promise.all([
            supabase
              .from('profiles')
              .select('role, platform_role')
              .eq('id', userId)
              .single(),
            supabase
              .from('university_memberships')
              .select('role, status, is_default')
              .eq('user_id', userId),
            hasCurrentUserConsent(userId),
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
          consentGranted,
        });
      } catch (err) {
        if (cancelled) return;
        setAccessResult({
          userId,
          isOnRedemptionRoute,
          status: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Could not verify your campus access. Please retry.',
        });
      }
    };

    void loadAccess();

    return () => {
      cancelled = true;
    };
  }, [sessionChecked, userId, reloadNonce, isOnRedemptionRoute]);

  useEffect(() => {
    if (!sessionChecked || isPasswordResetRoute) return;

    const isPublicRoute = PUBLIC_ROOTS.has(currentRoute);

    if (!session) {
      if (!isPublicRoute) {
        router.replace('/');
      }
      return;
    }

    if (
      !activeAccess ||
      activeAccess.status !== 'ready' ||
      isRecheckingRedemption ||
      !activeAccess.consentGranted
    ) {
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

  const handleAcceptConsent = async () => {
    setConsentSaving(true);
    setConsentError(null);
    try {
      await recordCurrentUserConsent(true);
      setAccessResult(null);
      setReloadNonce((n) => n + 1);
    } catch (error) {
      setConsentError(
        error instanceof Error
          ? error.message
          : 'Could not record consent. Please try again.'
      );
    } finally {
      setConsentSaving(false);
    }
  };

  const handleDeclineConsent = async () => {
    setConsentSaving(true);
    setConsentError(null);
    try {
      await recordCurrentUserConsent(false);
    } catch {
      // Proceed with sign-out even if decline record cannot be written.
    } finally {
      setConsentSaving(false);
      await handleSignOut();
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

  const showConsentGate =
    Boolean(session) &&
    !isPasswordResetRoute &&
    activeAccess?.status === 'ready' &&
    activeAccess.dashboard !== null &&
    !activeAccess.consentGranted;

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
      ) : showConsentGate ? (
        <ScrollView
          contentContainerStyle={styles.consentContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.consentCard}>
            <Text style={styles.consentEyebrow}>
              DATA PRIVACY NOTICE ({CURRENT_DPDP_POLICY_VERSION.toUpperCase()})
            </Text>
            <Text style={styles.consentTitle}>
              Consent for Campus Service Operations
            </Text>
            <Text style={styles.consentLead}>
              In line with India&apos;s Digital Personal Data Protection (DPDP)
              Act, please review how Rezark Campus processes your personal data
              for your university.
            </Text>

            <View style={styles.consentSection}>
              <Text style={styles.consentSectionTitle}>What we collect</Text>
              <Text style={styles.consentBullet}>
                - Account identity (name, institutional email, university role).
              </Text>
              <Text style={styles.consentBullet}>
                - Service request details (building, room, issue description,
                status history).
              </Text>
              <Text style={styles.consentBullet}>
                - Issue or resolution photos you explicitly attach.
              </Text>
            </View>

            <View style={styles.consentSection}>
              <Text style={styles.consentSectionTitle}>How it is used</Text>
              <Text style={styles.consentBullet}>
                - Routing and resolving hostel and campus maintenance requests
                with authorised university operators and assigned technicians.
              </Text>
              <Text style={styles.consentBullet}>
                - Sending status notifications and campus outage announcements.
              </Text>
              <Text style={styles.consentBullet}>
                - Never sold to third parties or shared across unrelated
                universities.
              </Text>
            </View>

            {consentError ? (
              <Text style={styles.consentErrorText}>{consentError}</Text>
            ) : null}

            <Pressable
              style={[
                styles.consentPrimaryButton,
                consentSaving && styles.disabledButton,
              ]}
              onPress={() => void handleAcceptConsent()}
              disabled={consentSaving}
            >
              {consentSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  I Agree &amp; Continue
                </Text>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.consentSecondaryButton,
                consentSaving && styles.disabledButton,
              ]}
              onPress={() => void handleDeclineConsent()}
              disabled={consentSaving}
            >
              <Text style={styles.secondaryButtonText}>
                Decline &amp; Sign Out
              </Text>
            </Pressable>
          </View>
        </ScrollView>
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
  consentContainer: {
    flexGrow: 1,
    backgroundColor: '#F5F7FB',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  consentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E5ECF5',
  },
  consentEyebrow: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  consentTitle: {
    color: '#17253C',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 28,
  },
  consentLead: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
  consentSection: {
    backgroundColor: '#F7F9FC',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    gap: 6,
  },
  consentSectionTitle: {
    color: '#17253C',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  consentBullet: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 18,
  },
  consentErrorText: {
    color: '#D34E4E',
    fontSize: 12,
    marginTop: 14,
    fontWeight: '600',
  },
  consentPrimaryButton: {
    backgroundColor: '#2878E5',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  consentSecondaryButton: {
    backgroundColor: '#EEF2F7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
});