import {
  AuraBentoTile,
  AuraHeroCard,
  AuraTickProgress,
} from '@/components/ui/aura-primitives';
import {
  getNaacCriterionViiSummary,
  getWelfareComplianceSummary,
} from '@/lib/addons';
import { SAFETY_AND_HOSTEL_ENABLED } from '@/lib/feature-flags';
import { supabase } from '@/lib/supabase';
import { TAP_HIT_SLOP } from '@/lib/ui-helpers';
import { AURA } from '@/theme/aura';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

const quickActions: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: Href;
}[] = [
  {
    title: 'Requests',
    subtitle: 'Review campus service tickets',
    icon: 'document-text-outline',
    route: '/admin/requests',
  },
  {
    title: 'Professionals',
    subtitle: 'Manage campus technicians',
    icon: 'people-outline',
    route: '/admin/professionals',
  },
  {
    title: 'Students',
    subtitle: 'View student directory',
    icon: 'school-outline',
    route: '/admin/students',
  },
  {
    title: 'Services',
    subtitle: 'Manage service categories',
    icon: 'construct-outline',
    route: '/admin/services',
  },
  {
    title: 'Broadcasts',
    subtitle: 'Post live outage alerts',
    icon: 'megaphone-outline',
    route: '/admin/announcements',
  },
  {
    title: 'Compliance Vault',
    subtitle: 'AICTE EoA, Fire NOC & drills',
    icon: 'shield-checkmark-outline',
    route: '/admin/compliance-vault',
  },
  {
    title: 'Hostel Roll',
    subtitle: 'Outpasses & night-roll alerts',
    icon: 'bed-outline',
    route: '/admin/hostel-operations',
  },
  {
    title: 'Continuity & Audits',
    subtitle: 'Welfare, shifts & NAAC VII',
    icon: 'leaf-outline',
    route: '/admin/campus-ops-hub',
  },
];

type LiveStats = {
  counselingBookings: number;
  activeMentors: number;
  openRpwd: number;
  openWasteFlags: number;
  resolvedWasteFlags: number;
};

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const [loggingOut, setLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<LiveStats | null>(null);

  const fetchMetrics = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [welfareRes, greenRes] = await Promise.all([
        getWelfareComplianceSummary().catch(() => null),
        getNaacCriterionViiSummary().catch(() => null),
      ]);
      if (welfareRes || greenRes) {
        setStats({
          counselingBookings: welfareRes?.counseling_bookings_total ?? 0,
          activeMentors: welfareRes?.active_mentors ?? 0,
          openRpwd: welfareRes?.open_accessibility_barriers ?? 0,
          openWasteFlags: greenRes?.open_waste_flags ?? 0,
          resolvedWasteFlags: greenRes?.resolved_waste_flags ?? 0,
        });
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      const [welfareRes, greenRes] = await Promise.all([
        getWelfareComplianceSummary().catch(() => null),
        getNaacCriterionViiSummary().catch(() => null),
      ]);
      if (!active) return;
      if (welfareRes || greenRes) {
        setStats({
          counselingBookings: welfareRes?.counseling_bookings_total ?? 0,
          activeMentors: welfareRes?.active_mentors ?? 0,
          openRpwd: welfareRes?.open_accessibility_barriers ?? 0,
          openWasteFlags: greenRes?.open_waste_flags ?? 0,
          resolvedWasteFlags: greenRes?.resolved_waste_flags ?? 0,
        });
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const executeLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace('/');
    } catch {
      Alert.alert('Logout failed', 'Unable to log out. Please try again.');
      setLoggingOut(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign out of Admin?', 'You will need to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => void executeLogout(),
      },
    ]);
  };

  const totalWaste =
    (stats?.openWasteFlags ?? 0) + (stats?.resolvedWasteFlags ?? 0);
  const greenResolutionPct =
    totalWaste > 0
      ? Math.round(((stats?.resolvedWasteFlags ?? 0) / totalWaste) * 100)
      : 100;

  const visibleActions = quickActions.filter(
    (item) =>
      SAFETY_AND_HOSTEL_ENABLED ||
      (item.route !== '/admin/compliance-vault' &&
        item.route !== '/admin/hostel-operations')
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchMetrics(true)}
            tintColor={AURA.ink}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
            <Text style={styles.heading} numberOfLines={1}>
              Operations
            </Text>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={confirmLogout}
            disabled={loggingOut}
            hitSlop={TAP_HIT_SLOP}
            activeOpacity={0.75}
            accessibilityLabel="Sign out"
          >
            {loggingOut ? (
              <ActivityIndicator color={AURA.danger} />
            ) : (
              <Ionicons name="log-out-outline" size={21} color={AURA.danger} />
            )}
          </TouchableOpacity>
        </View>

        {/* Aura Pastel Readiness Hero */}
        <AuraHeroCard style={styles.heroSpacing} variant="mintLavender">
          <View style={styles.heroTopRow}>
            <Text style={styles.heroEyebrow}>CAMPUS HEALTH</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>Live staging</Text>
            </View>
          </View>

          <View style={styles.heroMetricRow}>
            <Text style={styles.heroBigNum}>{greenResolutionPct}%</Text>
            <Text style={styles.heroBigSub}>
              sustainability &amp; ops clearance
            </Text>
          </View>

          <AuraTickProgress percent={greenResolutionPct} totalTicks={24} />
        </AuraHeroCard>

        {/* Live 2x2 Bento KPIs */}
        <View style={styles.bentoRow}>
          <AuraBentoTile
            label="Open RPwD"
            value={stats?.openRpwd ?? 0}
            sublabel="Accessibility queue"
            icon="accessibility-outline"
            onPress={() => router.push('/admin/campus-ops-hub')}
          />
          <AuraBentoTile
            label="Waste Flags"
            value={stats?.openWasteFlags ?? 0}
            sublabel="NAAC Criterion VII"
            icon="leaf-outline"
            highlight
            onPress={() => router.push('/admin/campus-ops-hub')}
          />
        </View>

        <View style={[styles.bentoRow, styles.bentoGapBottom]}>
          <AuraBentoTile
            label="Counseling"
            value={stats?.counselingBookings ?? 0}
            sublabel="Anonymised total"
            icon="heart-outline"
            onPress={() => router.push('/admin/campus-ops-hub')}
          />
          <AuraBentoTile
            label="Mentors"
            value={stats?.activeMentors ?? 0}
            sublabel="Active faculty/peers"
            icon="people-outline"
            onPress={() => router.push('/admin/campus-ops-hub')}
          />
        </View>

        {/* Management Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Control center</Text>
          <Text style={styles.sectionCaption}>
            {visibleActions.length} MODULES
          </Text>
        </View>

        <View style={styles.actionGrid}>
          {visibleActions.map((item) => (
            <TouchableOpacity
              key={item.title}
              style={styles.actionCard}
              activeOpacity={0.78}
              onPress={() => router.push(item.route)}
            >
              <View style={styles.actionTop}>
                <View style={styles.actionIcon}>
                  <Ionicons name={item.icon} size={20} color={AURA.ink} />
                </View>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={AURA.inkMuted}
                />
              </View>

              <Text style={styles.actionTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.actionSubtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Ionicons
            name="shield-checkmark-outline"
            size={14}
            color={AURA.inkMuted}
          />
          <Text style={styles.footerText}>
            RLS-Isolated University Operations
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AURA.bg,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: AURA.inkMuted,
    letterSpacing: 1.4,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -0.6,
    marginTop: 2,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AURA.surface,
    borderWidth: 1,
    borderColor: AURA.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSpacing: {
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: AURA.inkSecondary,
  },
  heroBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AURA.radiusPill,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: AURA.ink,
  },
  heroMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 10,
  },
  heroBigNum: {
    fontSize: 38,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -1,
  },
  heroBigSub: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: AURA.inkSecondary,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  bentoGapBottom: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -0.3,
  },
  sectionCaption: {
    fontSize: 10,
    color: AURA.inkMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 20,
  },
  actionCard: {
    width: '48.2%',
    backgroundColor: AURA.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AURA.border,
    padding: 15,
    minHeight: 130,
    justifyContent: 'space-between',
  },
  actionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: AURA.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AURA.ink,
  },
  actionSubtitle: {
    fontSize: 11,
    color: AURA.inkMuted,
    marginTop: 4,
    lineHeight: 15,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  footerText: {
    fontSize: 11,
    color: AURA.inkMuted,
  },
});