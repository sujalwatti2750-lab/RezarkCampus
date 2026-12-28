
import { Ionicons } from '@expo/vector-icons';
import CampusAnnouncementsBanner from '@/components/campus-announcements-banner';
import { useRouter } from 'expo-router';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { glassSurface, heroGradient, screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

const quickServices = [
  {
    title: 'Electrical',
    icon: 'flash-outline',
    color: '#FFF1D9',
    tint: '#D99122',
  },
  {
    title: 'Plumbing',
    icon: 'water-outline',
    color: '#E7F0FF',
    tint: '#3975C9',
  },
  {
    title: 'AC & Cooling',
    icon: 'snow-outline',
    color: '#E3F6F3',
    tint: '#238F83',
  },
  {
    title: 'Appliance Care',
    icon: 'construct-outline',
    color: '#F0EAFE',
    tint: '#7955B8',
  },
];

export default function StudentHomeScreen() {
  const router = useRouter();

  const openExplore = () => router.push('/tabs/explore');
  const openRequests = () => router.push('/tabs/requests');
  const openSharedIssues = () => router.push('/tabs/shared-issues');
  const openProfile = () => router.push('/tabs/profile');
  const openNotifications = () => router.push('/notifications');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <FadeIn style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.replace('/')}
            style={styles.brandButton}
          >
            <Image
              source={require('../../../assets/images/rezark-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            <View style={styles.brandText}>
              <Text style={styles.brandName}>REZARK</Text>
              <Text style={styles.brandSub}>C A M P U S</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={openNotifications}
              activeOpacity={0.8}
            >
              <Ionicons
                name="notifications-outline"
                size={21}
                color="#263957"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.headerButton, styles.profileButton]}
              onPress={openProfile}
              activeOpacity={0.8}
            >
              <Ionicons
                name="person-outline"
                size={21}
                color="#315FC4"
              />
            </TouchableOpacity>
          </View>
        </View>

        <CampusAnnouncementsBanner />

        <TouchableOpacity style={styles.sharedIssuesShortcut} activeOpacity={0.85} onPress={openSharedIssues}><Ionicons name="flame-outline" size={18} color="#2878E5" /><Text style={styles.sharedIssuesText}>Shared Campus Issues — Upvote duplicate hostel faults</Text><Ionicons name="chevron-forward" size={16} color="#2878E5" /></TouchableOpacity>

        {/* HERO */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroEyebrow}>
              <View style={styles.heroDot} />
              <Text style={styles.heroEyebrowText}>YOUR CAMPUS, CONNECTED</Text>
            </View>

            <View style={styles.heroGraphic}>
              <View style={styles.heroGraphicInner}>
                <Ionicons
                  name="business-outline"
                  size={48}
                  color="#FFFFFF"
                />
              </View>
              <View style={styles.heroCheck}>
                <Ionicons name="checkmark" size={15} color="#FFFFFF" />
              </View>
            </View>
          </View>

          <Text style={styles.heroTitle}>
            Everything campus needs.
          </Text>

          <Text style={styles.heroAccent}>
            One simple platform.
          </Text>

          <Text style={styles.heroDescription}>
            Discover services, request assistance and stay connected
            with your university.
          </Text>

          <TouchableOpacity
            style={styles.heroButton}
            onPress={openExplore}
            activeOpacity={0.85}
          >
            <Text style={styles.heroButtonText}>Explore services</Text>
            <Ionicons name="arrow-forward" size={18} color="#172D55" />
          </TouchableOpacity>

          <View style={styles.heroFooter}>
            <Text style={styles.heroFooterText}>A BETTER CAMPUS EXPERIENCE</Text>
            <Text style={styles.heroFooterText}>REZARK 01</Text>
          </View>
        </View>

        {/* QUICK SERVICES */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Quick services</Text>
              <Text style={styles.sectionSubtitle}>
                What can we help you with?
              </Text>
            </View>

            <TouchableOpacity onPress={openExplore} activeOpacity={0.7}>
              <Text style={styles.viewAll}>View all ›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.quickServices}>
            {quickServices.map((service) => (
              <TouchableOpacity
                key={service.title}
                style={styles.quickService}
                onPress={openExplore}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.quickIcon,
                    { backgroundColor: service.color },
                  ]}
                >
                  <Ionicons
                    name={service.icon as any}
                    size={25}
                    color={service.tint}
                  />
                </View>

                <Text style={styles.quickLabel}>{service.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* REQUEST TRACKER */}
        <TouchableOpacity
          style={styles.requestBanner}
          onPress={openRequests}
          activeOpacity={0.85}
        >
          <View style={styles.requestIcon}>
            <Ionicons
              name="clipboard-outline"
              size={27}
              color="#FFFFFF"
            />
          </View>

          <View style={styles.requestCopy}>
            <Text style={styles.requestTitle}>Your campus requests</Text>
            <Text style={styles.requestSubtitle}>
              Track services and check updates
            </Text>
          </View>

          <View style={styles.requestArrow}>
            <Ionicons name="arrow-forward" size={21} color="#172D55" />
          </View>
        </TouchableOpacity>

        {/* CAMPUS HUB */}
        <View style={styles.hubSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Campus hub</Text>
              <Text style={styles.sectionSubtitle}>
                Everything you need, in one place.
              </Text>
            </View>
          </View>

          <View style={styles.hubGrid}>
            <TouchableOpacity
              style={[styles.hubCard, styles.hubBlue]}
              onPress={openExplore}
              activeOpacity={0.85}
            >
              <View style={styles.hubIconBlue}>
                <Ionicons
                  name="grid-outline"
                  size={24}
                  color="#315FC4"
                />
              </View>

              <View style={styles.hubCardBottom}>
                <Text style={styles.hubTitle}>Service directory</Text>
                <Text style={styles.hubSubtitle}>
                  Explore campus services
                </Text>
                <View style={styles.hubArrow}>
                  <Ionicons
                    name="arrow-forward"
                    size={17}
                    color="#315FC4"
                  />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hubCard, styles.hubGreen]}
              onPress={openRequests}
              activeOpacity={0.85}
            >
              <View style={styles.hubIconGreen}>
                <Ionicons
                  name="time-outline"
                  size={24}
                  color="#26845E"
                />
              </View>

              <View style={styles.hubCardBottom}>
                <Text style={styles.hubTitle}>Request history</Text>
                <Text style={styles.hubSubtitle}>
                  Review your requests
                </Text>
                <View style={styles.hubArrow}>
                  <Ionicons
                    name="arrow-forward"
                    size={17}
                    color="#26845E"
                  />
                </View>
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.helpCard}
            onPress={() => router.push('/assistant')}
            activeOpacity={0.8}
          >
            <View style={styles.helpIcon}>
              <Ionicons
                name="help-circle-outline"
                size={22}
                color="#7955B8"
              />
            </View>

            <View style={styles.helpCopy}>
              <Text style={styles.helpTitle}>Need assistance?</Text>
              <Text style={styles.helpSubtitle}>
                Find help and support information.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color="#8995A6"
            />
          </TouchableOpacity>
        </View>

        {/* RECENT ACTIVITY */}
        <View style={styles.activitySection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Recent activity</Text>
              <Text style={styles.sectionSubtitle}>
                Your campus service activity.
              </Text>
            </View>

            <TouchableOpacity onPress={openRequests} activeOpacity={0.7}>
              <Text style={styles.viewAll}>View all ›</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.activityCard}
            onPress={openRequests}
            activeOpacity={0.8}
          >
            <View style={styles.activityIcon}>
              <Ionicons
                name="document-text-outline"
                size={25}
                color="#315FC4"
              />
            </View>

            <View style={styles.activityCopy}>
              <Text style={styles.activityTitle}>
                Your activity appears here
              </Text>
              <Text style={styles.activitySubtitle}>
                Create a service request to get started.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color="#A0A9B7"
            />
          </TouchableOpacity>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.footerDivider} />
          <Text style={styles.footerBrand}>REZARK CAMPUS</Text>
          <Text style={styles.footerCaption}>
            UNIVERSITY SERVICES. CONNECTED.
          </Text>
        </View>
      </ScrollView>
      </FadeIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sharedIssuesShortcut: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EEF5FF', borderWidth: 1, borderColor: '#CFE1FC', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14 },
  sharedIssuesText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#17253C' },
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    ...screenBackground,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },

  // HEADER
  header: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  brandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logo: {
    width: 43,
    height: 43,
  },
  brandText: {
    justifyContent: 'center',
  },
  brandName: {
    color: '#172D55',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  brandSub: {
    color: '#8995A6',
    fontSize: 9,
    letterSpacing: 2.4,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButton: {
    backgroundColor: '#EAF0FC',
    borderColor: '#EAF0FC',
  },

  // HERO
  hero: {
    backgroundColor: '#1C345F',
    borderRadius: 23,
    padding: 21,
    paddingTop: 22,
    overflow: 'hidden',
    marginBottom: 30,
    ...heroGradient,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heroDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#7ED3B0',
  },
  heroEyebrowText: {
    color: '#DCE7F8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  heroGraphic: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 1,
    borderColor: '#59749F',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  heroGraphicInner: {
    width: 66,
    height: 66,
    borderRadius: 21,
    backgroundColor: '#49658F',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  heroCheck: {
    position: 'absolute',
    right: -1,
    bottom: 2,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: '#219D77',
    borderWidth: 2,
    borderColor: '#1C345F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
    marginTop: 12,
    maxWidth: '88%',
  },
  heroAccent: {
    color: '#B9D0F6',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  heroDescription: {
    color: '#D4DFEF',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 13,
    maxWidth: '90%',
  },
  heroButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 19,
  },
  heroButtonText: {
    color: '#172D55',
    fontSize: 11,
    fontWeight: '800',
  },
  heroFooter: {
    borderTopWidth: 1,
    borderTopColor: '#52698D',
    marginTop: 17,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroFooterText: {
    color: '#C0CDE0',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },

  // SECTION HEADERS
  section: {
    marginBottom: 26,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  sectionTitle: {
    color: '#172D55',
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 5,
  },
  viewAll: {
    color: '#315FC4',
    fontSize: 11,
    fontWeight: '700',
  },

  // QUICK SERVICES
  quickServices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  quickService: {
    flex: 1,
    alignItems: 'center',
  },
  quickIcon: {
    width: 67,
    height: 67,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: '#33435B',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 9,
  },

  // REQUEST BANNER
  requestBanner: {
    backgroundColor: '#263F70',
    borderRadius: 19,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 31,
    ...heroGradient,
  },
  requestIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: '#49658F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestCopy: {
    flex: 1,
    marginLeft: 13,
  },
  requestTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  requestSubtitle: {
    color: '#D2DDED',
    fontSize: 10,
    marginTop: 5,
  },
  requestArrow: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // CAMPUS HUB
  hubSection: {
    marginBottom: 30,
  },
  hubGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  hubCard: {
    flex: 1,
    minHeight: 177,
    borderRadius: 18,
    padding: 15,
    justifyContent: 'space-between',
  },
  hubBlue: {
    backgroundColor: '#E8F0FF',
  },
  hubGreen: {
    backgroundColor: '#E6F4EC',
  },
  hubIconBlue: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#D7E5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubIconGreen: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#D1EBDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubCardBottom: {
    marginTop: 25,
  },
  hubTitle: {
    color: '#263957',
    fontSize: 12,
    fontWeight: '800',
  },
  hubSubtitle: {
    color: '#718096',
    fontSize: 10,
    lineHeight: 14,
    marginTop: 5,
  },
  hubArrow: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  helpCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 13,
    ...glassSurface,
  },
  helpIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#F0EBFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpCopy: {
    flex: 1,
    marginLeft: 12,
  },
  helpTitle: {
    color: '#263957',
    fontSize: 12,
    fontWeight: '700',
  },
  helpSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 4,
  },

  // RECENT ACTIVITY
  activitySection: {
    marginBottom: 30,
  },
  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E9EDF3',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    ...glassSurface,
  },
  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCopy: {
    flex: 1,
    marginLeft: 12,
  },
  activityTitle: {
    color: '#263957',
    fontSize: 11,
    fontWeight: '800',
  },
  activitySubtitle: {
    color: '#8995A6',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
  },

  // FOOTER
  footer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 14,
  },
  footerDivider: {
    height: 1,
    backgroundColor: '#E0E5ED',
    width: '100%',
    marginBottom: 24,
  },
  footerBrand: {
    color: '#52617A',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2.4,
  },
  footerCaption: {
    color: '#A1AAB8',
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 7,
  },
});
