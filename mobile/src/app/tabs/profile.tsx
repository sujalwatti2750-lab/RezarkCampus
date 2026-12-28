import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { FadeIn } from '@/components/ui/fade-in';
import { glassSurface, screenBackground } from '@/components/ui/glass';

type ProfileData = {
  fullName: string | null;
  role: string;
  platformRole: string;
  email: string | null;
  universityName: string | null;
  membershipRole: string | null;
  membershipStatus: string | null;
  createdAt: string | null;
};

const COLORS = {
  background: '#F5F7FA',
  navy: '#172554',
  muted: '#718096',
  blue: '#2563EB',
  border: '#E8EDF4',
  white: '#FFFFFF',
};

function readable(value: string | null | undefined, fallback = 'Not available') {
  if (!value || !value.trim()) return fallback;
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value: string | null) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function ProfileScreen() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoadError(null);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) {
      router.replace('/');
      return;
    }

    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, role, platform_role, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    const { data: membership, error: membershipError } = await supabase
      .from('university_memberships')
      .select('university_id, role, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .eq('is_default', true)
      .limit(1)
      .maybeSingle();

    if (membershipError) throw membershipError;

    let universityName: string | null = null;

    if (membership?.university_id) {
      const { data: university, error: universityError } = await supabase
        .from('universities')
        .select('name')
        .eq('id', membership.university_id)
        .maybeSingle();

      if (universityError) throw universityError;
      universityName = university?.name ?? null;
    }

    setProfile({
      fullName: profileRow?.full_name ?? null,
      role: profileRow?.role ?? 'student',
      platformRole: profileRow?.platform_role ?? 'user',
      email: user.email ?? null,
      universityName,
      membershipRole: membership?.role ?? null,
      membershipStatus: membership?.status ?? null,
      createdAt: profileRow?.created_at ?? null,
    });
  }, []);

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        await loadProfile();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to load profile data.';
        console.error('PROFILE LOAD ERROR:', error);
        if (active) setLoadError(message);
      } finally {
        if (active) setLoading(false);
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [loadProfile]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadProfile();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to refresh profile.';
      setLoadError(message);
      Alert.alert('Profile could not refresh', message);
    } finally {
      setRefreshing(false);
    }
  }, [loadProfile]);

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out of Rezark Campus?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            setIsSigningOut(true);
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            router.replace('/');
          } catch (error) {
            console.error('Logout error:', error);
            Alert.alert(
              'Unable to sign out',
              error instanceof Error ? error.message : 'Please try again.',
            );
            setIsSigningOut(false);
          }
        },
      },
    ]);
  };

  const showInformation = (title: string, message: string) => {
    Alert.alert(title, message);
  };

  const displayName = profile?.fullName?.trim() || 'Student';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const menuItems = [
    {
      title: 'Personal information',
      subtitle: 'Registered account details',
      icon: 'person-outline' as const,
      color: '#2563EB',
      background: '#EAF2FF',
      onPress: () =>
        showInformation(
          'Personal information',
          `Name: ${displayName}\nEmail: ${profile?.email ?? 'Not available'}\nAccount role: ${readable(profile?.role)}\n\nYour registered identity is read-only in this version.`,
        ),
    },
    {
      title: 'My campus',
      subtitle: 'University and membership details',
      icon: 'school-outline' as const,
      color: '#7C3AED',
      background: '#F1EBFF',
      onPress: () =>
        showInformation(
          'My campus',
          `University: ${profile?.universityName ?? 'No active university found'}\nMembership role: ${readable(profile?.membershipRole)}\nMembership status: ${readable(profile?.membershipStatus)}`,
        ),
    },
    {
      title: 'Help and support',
      subtitle: 'Get assistance with your account',
      icon: 'help-circle-outline' as const,
      color: '#0891B2',
      background: '#E6F7FA',
      onPress: () =>
        showInformation(
          'Help and support',
          'For account, campus access or app issues, contact your university administrator or the Rezark Campus support team.',
        ),
    },
    {
      title: 'About Rezark',
      subtitle: 'About Rezark Campus',
      icon: 'information-circle-outline' as const,
      color: '#16A34A',
      background: '#EAF7EF',
      onPress: () =>
        showInformation(
          'About Rezark Campus',
          'Rezark Campus is a campus-focused platform designed to connect students with campus services and experiences.',
        ),
    },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.blue} />
          <Text style={styles.stateText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <FadeIn style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
            <Text style={styles.heading}>My Profile</Text>
            <Text style={styles.subtitle}>
              Your account, campus details and preferences.
            </Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="person-outline" size={22} color={COLORS.navy} />
          </View>
        </View>

        {loadError ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={21} color="#B42318" />
            <View style={styles.errorContent}>
              <Text style={styles.errorTitle}>Profile data unavailable</Text>
              <Text style={styles.errorMessage}>{loadError}</Text>
              <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials || 'S'}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{displayName}</Text>
              <Text style={styles.email} numberOfLines={2}>
                {profile?.email ?? 'Email not available'}
              </Text>
              <View style={styles.roleBadge}>
                <View style={styles.roleDot} />
                <Text style={styles.roleText}>
                  {readable(profile?.role, 'STUDENT').toUpperCase()} ACCOUNT
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.profileDivider} />
          <View style={styles.profileFooter}>
            <Ionicons
              name="shield-checkmark-outline"
              size={17}
              color={COLORS.blue}
            />
            <Text style={styles.profileFooterText}>
              Registered campus account
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Account information</Text>
          <Text style={styles.sectionCaption}>READ ONLY</Text>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow
            icon="school-outline"
            label="University"
            value={profile?.universityName ?? 'No active university'}
          />
          <DetailRow
            icon="people-outline"
            label="Membership"
            value={
              profile?.membershipRole
                ? readable(profile.membershipRole)
                : 'Not available'
            }
          />
          <DetailRow
            icon="checkmark-circle-outline"
            label="Membership status"
            value={readable(profile?.membershipStatus)}
            last
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Account settings</Text>
          <Text style={styles.sectionCaption}>SETTINGS</Text>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              style={[
                styles.menuItem,
                index !== menuItems.length - 1 && styles.menuDivider,
              ]}
              activeOpacity={0.75}
              onPress={item.onPress}
            >
              <View style={[styles.menuIcon, { backgroundColor: item.background }]}>
                <Ionicons name={item.icon} size={21} color={item.color} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#A0A9B7" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.accountMeta}>
          <Text style={styles.metaLabel}>ACCOUNT CREATED</Text>
          <Text style={styles.metaValue}>{formatDate(profile?.createdAt ?? null)}</Text>
        </View>

        <TouchableOpacity
          style={[styles.logoutButton, isSigningOut && styles.logoutDisabled]}
          onPress={handleLogout}
          disabled={isSigningOut}
          activeOpacity={0.8}
        >
          {isSigningOut ? (
            <ActivityIndicator color="#DC4545" />
          ) : (
            <Ionicons name="log-out-outline" size={20} color="#DC4545" />
          )}
          <Text style={styles.logoutText}>
            {isSigningOut ? 'Signing out...' : 'Sign out'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.version}>REZARK CAMPUS · VERSION 1.0</Text>
      </ScrollView>
      </FadeIn>
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  label,
  value,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailDivider]}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={18} color="#64748B" />
      </View>
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    ...screenBackground,
  },
  content: {
    paddingHorizontal: 21,
    paddingTop: 10,
    paddingBottom: 35,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 13,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 23,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: '#4169C9',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  heading: {
    color: COLORS.navy,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EAF0FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    ...glassSurface,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 21,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#315FC4',
    fontSize: 23,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '700',
  },
  email: {
    color: '#8490A1',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#EDF4FF',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 9,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: COLORS.blue,
    marginRight: 6,
  },
  roleText: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  profileDivider: {
    height: 1,
    backgroundColor: '#EDF0F4',
    marginVertical: 16,
  },
  profileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileFooterText: {
    color: COLORS.muted,
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 27,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#26364D',
    fontSize: 16,
    fontWeight: '700',
  },
  sectionCaption: {
    color: '#9AA4B2',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...glassSurface,
  },
  detailRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  detailIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    color: '#8B96A5',
    fontSize: 10,
  },
  detailValue: {
    color: '#26364D',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...glassSurface,
  },
  menuItem: {
    minHeight: 77,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  menuIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuContent: {
    flex: 1,
    marginLeft: 13,
  },
  menuTitle: {
    color: '#26364D',
    fontSize: 13,
    fontWeight: '600',
  },
  menuSubtitle: {
    color: '#8B96A5',
    fontSize: 10,
    marginTop: 5,
  },
  accountMeta: {
    marginTop: 22,
    paddingHorizontal: 3,
  },
  metaLabel: {
    color: '#9AA4B2',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  metaValue: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 5,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF5F4',
    borderColor: '#F5C7C2',
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginBottom: 15,
    gap: 10,
    ...glassSurface,
  },
  errorContent: {
    flex: 1,
  },
  errorTitle: {
    color: '#912018',
    fontSize: 12,
    fontWeight: '700',
  },
  errorMessage: {
    color: '#8A3B35',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 9,
  },
  retryText: {
    color: '#B42318',
    fontSize: 11,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F9DADA',
    paddingVertical: 16,
    borderRadius: 15,
    marginTop: 27,
  },
  logoutDisabled: {
    opacity: 0.6,
  },
  logoutText: {
    color: '#DC4545',
    fontSize: 13,
    fontWeight: '700',
  },
  version: {
    textAlign: 'center',
    color: '#A0AAB7',
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 23,
  },
});
