import AntiRaggingModal from '@/components/anti-ragging-modal';
import CampusAnnouncementsBanner from '@/components/campus-announcements-banner';
import { AppText as Text } from '@/components/ui/app-text';
import {
  AuraActionRow,
  AuraHeroCard,
  AuraInkButton,
} from '@/components/ui/aura-primitives';
import { FadeIn } from '@/components/ui/fade-in';
import { SAFETY_AND_HOSTEL_ENABLED } from '@/lib/feature-flags';
import { supabase } from '@/lib/supabase';
import { TAP_HIT_SLOP } from '@/lib/ui-helpers';
import { AURA } from '@/theme/aura';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const quickServices: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  bg: string;
}[] = [
  {
    title: 'Electrical',
    icon: 'flash-outline',
    bg: '#FFF6E8',
    tint: '#B97312',
  },
  {
    title: 'Plumbing',
    icon: 'water-outline',
    bg: '#EEF4FF',
    tint: '#2463B8',
  },
  {
    title: 'AC & Cooling',
    icon: 'snow-outline',
    bg: '#EAFAF4',
    tint: '#14815B',
  },
  {
    title: 'Appliance',
    icon: 'construct-outline',
    bg: '#F4EEFF',
    tint: '#6C47B6',
  },
];

export default function StudentHomeScreen() {
  const router = useRouter();
  const [firstName, setFirstName] = useState<string>('there');
  const [safetyModalVisible, setSafetyModalVisible] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadGreeting() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!active || !user) return;

        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .maybeSingle();

        if (!active) return;
        const name = profile?.full_name?.trim().split(/\s+/)[0];
        if (name) {
          setFirstName(name);
        }
      } catch {
        // Keep default greeting on transient lookup error
      }
    }

    void loadGreeting();
    return () => {
      active = false;
    };
  }, []);

  const openExplore = () => router.push('/tabs/explore');
  const openRequests = () => router.push('/tabs/requests');
  const openCreateRequest = (service?: string) =>
    router.push(
      service
        ? { pathname: '/tabs/create-request', params: { service } }
        : '/tabs/create-request'
    );
  const openSharedIssues = () => router.push('/tabs/shared-issues');
  const openHostelLifecycle = () => router.push('/tabs/hostel-lifecycle');
  const openCampusHub = () => router.push('/tabs/campus-hub');
  const openProfile = () => router.push('/tabs/profile');
  const openNotifications = () => router.push('/notifications');
  const openAssistant = () => router.push('/assistant');

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <FadeIn style={styles.flexOne}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.brandRow}>
                <Image
                  source={require('../../../assets/images/rezark-logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <View style={styles.greetingCol}>
                  <Text style={styles.brandTag} numberOfLines={1}>
                    REZARK CAMPUS
                  </Text>
                  <Text style={styles.greeting} numberOfLines={1}>
                    Hello, {firstName}
                  </Text>
                </View>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={openNotifications}
                  hitSlop={TAP_HIT_SLOP}
                  activeOpacity={0.8}
                  accessibilityLabel="Notifications"
                >
                  <Ionicons
                    name="notifications-outline"
                    size={20}
                    color={AURA.ink}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={openProfile}
                  hitSlop={TAP_HIT_SLOP}
                  activeOpacity={0.8}
                  accessibilityLabel="Profile"
                >
                  <Ionicons name="person-outline" size={20} color={AURA.ink} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Conditional live campus broadcast banner */}
            <CampusAnnouncementsBanner />

            {/* Aura Pastel Hero Card */}
            <AuraHeroCard style={styles.heroSpacing} variant="lavenderPeach">
              <View style={styles.heroHeaderRow}>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.livePillText}>Campus Concierge</Text>
                </View>
                <TouchableOpacity
                  style={styles.qrChip}
                  onPress={() => openCreateRequest()}
                  hitSlop={TAP_HIT_SLOP}
                  activeOpacity={0.8}
                >
                  <Ionicons name="qr-code-outline" size={14} color={AURA.ink} />
                  <Text style={styles.qrChipText}>Scan QR</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.heroTitle}>
                Everything campus needs, sorted.
              </Text>
              <Text style={styles.heroSub}>
                Report room faults, request outpasses, or track live fixes from
                one clean workspace.
              </Text>

              <AuraInkButton
                title="New service request"
                icon="add-circle-outline"
                onPress={() => openCreateRequest()}
                style={styles.heroCta}
              />

              <View style={styles.heroMiniRow}>
                <TouchableOpacity
                  style={styles.miniStatBtn}
                  onPress={openRequests}
                  activeOpacity={0.8}
                >
                  <Text style={styles.miniStatLabel}>Requests</Text>
                  <Text style={styles.miniStatAction}>Track live</Text>
                </TouchableOpacity>

                <View style={styles.miniDivider} />

                <TouchableOpacity
                  style={styles.miniStatBtn}
                  onPress={openExplore}
                  activeOpacity={0.8}
                >
                  <Text style={styles.miniStatLabel}>Directory</Text>
                  <Text style={styles.miniStatAction}>All services</Text>
                </TouchableOpacity>

                <View style={styles.miniDivider} />

                <TouchableOpacity
                  style={styles.miniStatBtn}
                  onPress={openAssistant}
                  activeOpacity={0.8}
                >
                  <Text style={styles.miniStatLabel}>AI Guide</Text>
                  <Text style={styles.miniStatAction}>Ask help</Text>
                </TouchableOpacity>
              </View>
            </AuraHeroCard>

            {/* Quick Services Row */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick report</Text>
              <TouchableOpacity
                onPress={openExplore}
                hitSlop={TAP_HIT_SLOP}
                activeOpacity={0.7}
              >
                <Text style={styles.sectionLink}>See all</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.quickGrid}>
              {quickServices.map((service) => (
                <TouchableOpacity
                  key={service.title}
                  style={styles.quickCard}
                  onPress={() => openCreateRequest(service.title)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.quickIconWrap,
                      { backgroundColor: service.bg },
                    ]}
                  >
                    <Ionicons
                      name={service.icon}
                      size={21}
                      color={service.tint}
                    />
                  </View>
                  <Text style={styles.quickLabel} numberOfLines={1}>
                    {service.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Campus Shortcuts — Clean Aura Action Rows */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Campus tools</Text>
            </View>

            <View style={styles.rowsStack}>
              <AuraActionRow
                label="Community feed"
                value="Shared campus issues"
                badge="Upvote"
                icon="flame-outline"
                onPress={openSharedIssues}
              />

              {SAFETY_AND_HOSTEL_ENABLED ? (
                <AuraActionRow
                  label="Hostel life"
                  value="Outpass & room change"
                  icon="bed-outline"
                  onPress={openHostelLifecycle}
                />
              ) : null}

              <AuraActionRow
                label="Wellbeing, spaces, L&F, green"
                value="Campus utility hub"
                badge="4 tools"
                icon="sparkles-outline"
                onPress={openCampusHub}
              />

              {SAFETY_AND_HOSTEL_ENABLED ? (
                <AuraActionRow
                  label="Isolated committee vault"
                  value="Anti-ragging & undertaking"
                  icon="shield-checkmark-outline"
                  accentColor={AURA.danger}
                  onPress={() => setSafetyModalVisible(true)}
                />
              ) : null}

              <AuraActionRow
                label="24/7 campus guidance"
                value="Rezark AI assistant"
                icon="chatbubble-ellipses-outline"
                onPress={openAssistant}
              />
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                REZARK CAMPUS {'\u00B7'} CONNECTED UNIVERSITY OPERATIONS
              </Text>
            </View>
          </ScrollView>
        </FadeIn>
      </SafeAreaView>

      <AntiRaggingModal
        visible={safetyModalVisible}
        onClose={() => setSafetyModalVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AURA.bg,
  },
  flexOne: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  greetingCol: {
    flex: 1,
  },
  brandTag: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: AURA.inkMuted,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -0.4,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AURA.surface,
    borderWidth: 1,
    borderColor: AURA.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSpacing: {
    marginBottom: 24,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: AURA.radiusPill,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: AURA.success,
  },
  livePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: AURA.ink,
  },
  qrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    paddingHorizontal: 11,
    minHeight: 32,
    borderRadius: AURA.radiusPill,
  },
  qrChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: AURA.ink,
  },
  heroTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -0.6,
    marginTop: 16,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 19,
    color: AURA.inkSecondary,
    marginTop: 8,
  },
  heroCta: {
    marginTop: 18,
  },
  heroMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  miniStatBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  miniStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: AURA.inkMuted,
  },
  miniStatAction: {
    fontSize: 12,
    fontWeight: '700',
    color: AURA.ink,
  },
  miniDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(17, 18, 22, 0.08)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AURA.ink,
    letterSpacing: -0.3,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: AURA.inkSecondary,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  quickCard: {
    flex: 1,
    backgroundColor: AURA.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AURA.border,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 8,
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: AURA.ink,
    textAlign: 'center',
  },
  rowsStack: {
    gap: 10,
    marginBottom: 24,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: AURA.inkMuted,
  },
});