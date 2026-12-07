
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';

type UserRole =
  | 'student'
  | 'professional'
  | 'admin'
  | 'teacher'
  | 'staff'
  | 'founder';

type AdminMembershipStatus =
  | 'pending'
  | 'active'
  | 'none'
  | 'error';

const ADMIN_REDEMPTION_ROUTE = '/founder/redeem-admin-invitation';
type DashboardRoute =
  | '/founder'
  | '/founder/redeem-admin-invitation'
  | '/admin'
  | '/tabs'
  | '/professional';

function getDashboard(
  role: UserRole | null,
  adminStatus: AdminMembershipStatus
): DashboardRoute | null {
  switch (role) {
    case 'founder':
      return '/founder';

    case 'admin':
      if (adminStatus === 'pending') {
        return ADMIN_REDEMPTION_ROUTE;
      }

      if (adminStatus === 'active') {
        return '/admin';
      }

      return null;

    case 'student':
      return '/tabs';

    case 'professional':
      return '/professional';

    default:
      return null;
  }
}

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const currentRoute = segments[0];
  const isPasswordResetRoute = segments.join('/') === 'auth/reset-password';

  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  const [profileRole, setProfileRole] = useState<UserRole | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const [adminMembershipStatus, setAdminMembershipStatus] =
    useState<AdminMembershipStatus>('none');

  const [adminMembershipChecked, setAdminMembershipChecked] =
    useState(false);

  // Restore authentication session.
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

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      console.log('AUTH EVENT:', event);

      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load the authenticated user's verified profile role.
  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      if (!session) {
        setProfileRole(null);
        setProfileChecked(true);
        return;
      }

      setProfileChecked(false);
      setProfileRole(null);

      const { data, error } = await supabase
        .from('profiles')
        .select('role, platform_role')
        .eq('id', session.user.id)
        .single();

      if (!mounted) return;

      if (error) {
        console.error('PROFILE LOADING ERROR:', error.message);
        setProfileRole(null);
        setProfileChecked(true);
        return;
      }

      const verifiedRole: UserRole =
        data.platform_role === 'founder'
          ? 'founder'
          : (data.role as UserRole);

      console.log('VERIFIED ROLE:', verifiedRole);

      setProfileRole(verifiedRole);
      setProfileChecked(true);
    };

    if (sessionChecked) {
      loadProfile();
    }

    return () => {
      mounted = false;
    };
  }, [session, sessionChecked]);

  // Verify Admin university membership independently of the profile role.
  // Recheck when the top-level route changes, including after redemption.
  useEffect(() => {
    let mounted = true;

    const checkAdminMembership = async () => {
      if (!session || !sessionChecked || !profileChecked) return;

      if (profileRole !== 'admin') {
        setAdminMembershipStatus('none');
        setAdminMembershipChecked(true);
        return;
      }

      setAdminMembershipChecked(false);
      setAdminMembershipStatus('none');

      const { data, error } = await supabase
        .from('university_memberships')
        .select('status')
        .eq('user_id', session.user.id)
        .eq('role', 'admin');

      if (!mounted) return;

      if (error) {
        console.error('ADMIN MEMBERSHIP CHECK ERROR:', error.message);
        setAdminMembershipStatus('error');
        setAdminMembershipChecked(true);
        return;
      }

      const memberships = data ?? [];

      if (memberships.some((membership) => membership.status === 'active')) {
        setAdminMembershipStatus('active');
      } else if (
        memberships.some((membership) => membership.status === 'pending')
      ) {
        setAdminMembershipStatus('pending');
      } else {
        setAdminMembershipStatus('none');
      }

      setAdminMembershipChecked(true);
    };

    checkAdminMembership();

    return () => {
      mounted = false;
    };
  }, [session, sessionChecked, profileChecked, profileRole, currentRoute]);

  // Route authenticated users according to their verified role and membership.
  useEffect(() => {
    if (!sessionChecked) return;

    if (isPasswordResetRoute) return;

    const isPublicRoute =
      !currentRoute ||
      currentRoute === 'login' ||
      currentRoute === 'role-selection' ||
      currentRoute === 'auth';

    if (!session) {
      if (!isPublicRoute) {
        router.replace('/');
      }
      return;
    }

    if (!profileChecked) return;

    if (profileRole === 'admin' && !adminMembershipChecked) {
      return;
    }

    if (profileRole === 'admin' && adminMembershipStatus === 'error') {
      console.error('Admin routing blocked: membership verification failed.');
      return;
    }

    const dashboard = getDashboard(
      profileRole,
      adminMembershipStatus
    );

    console.log('CURRENT ROUTE:', currentRoute);
    console.log('PROFILE ROLE:', profileRole);
    console.log('ADMIN MEMBERSHIP:', adminMembershipStatus);
    console.log('EXPECTED ROUTE:', dashboard);

    if (!dashboard) {
      if (currentRoute !== 'role-selection') {
        router.replace('/role-selection');
      }
      return;
    }

    const expectedRoute = dashboard.replace('/', '');

    if (currentRoute !== expectedRoute) {
      router.replace(dashboard);
    }
  }, [
    session,
    sessionChecked,
    profileChecked,
    profileRole,
    adminMembershipStatus,
    adminMembershipChecked,
    currentRoute,
    isPasswordResetRoute,
    router,
  ]);

  if (!sessionChecked) {
    return null;
  }

  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="role-selection" />
        <Stack.Screen name="login" />
        <Stack.Screen name="tabs" />
        <Stack.Screen name="professional" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="founder" />
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="auth/reset-password" />
      </Stack>
    </ThemeProvider>
  );
}
