import { signInWithGoogle } from '@/lib/google-auth';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const services = [
  { name: 'Plumbing', detail: 'Water systems and repairs', icon: 'water-outline', color: '#EAF2FF', tint: '#2563EB' },
  { name: 'Electrical', detail: 'Power and maintenance', icon: 'flash-outline', color: '#FFF4E5', tint: '#D97706' },
  { name: 'AC & Cooling', detail: 'Climate care and support', icon: 'snow-outline', color: '#E7F7FA', tint: '#0891B2' },
  { name: 'Appliance Care', detail: 'Repairs and support', icon: 'construct-outline', color: '#F0EBFF', tint: '#7C3AED' },
  { name: 'Salon & Grooming', detail: 'Personal care services', icon: 'cut-outline', color: '#FCECF3', tint: '#DB2777' },
  { name: 'Housekeeping', detail: 'A cleaner campus', icon: 'sparkles-outline', color: '#EAF7EF', tint: '#16A34A' },
];

const benefits = [
  {
    number: '01',
    title: 'Discover campus services',
    description: 'Explore the support and services available through your university.',
    icon: 'search-outline',
  },
  {
    number: '02',
    title: 'Request assistance',
    description: 'Submit service requests with the information your campus team needs.',
    icon: 'document-text-outline',
  },
  {
    number: '03',
    title: 'Track every update',
    description: 'Stay informed as your request moves from submission to completion.',
    icon: 'time-outline',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);

  const openRoles = () => router.push('/role-selection');

  const handleGoogleSignIn = async () => {
    if (googleLoading) return;
    setGoogleLoading(true);

    try {
      const res = await signInWithGoogle();
      if (!res.cancelled) {
        router.replace('/role-selection');
      }
    } catch (err) {
      Alert.alert(
        'Google Sign-In failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
          >
            <View style={styles.brandRow}>
              <Image
                source={require('../../assets/images/rezark-logo.png')}
                style={styles.brandLogo}
                resizeMode="contain"
              />

              <View>
                <Text style={styles.brand}>REZARK</Text>
                <Text style={styles.brandSub}>C A M P U S</Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.signInButton}
            onPress={openRoles}
            activeOpacity={0.8}
          >
            <Text style={styles.signInText}>Sign in</Text>
            <Ionicons name="arrow-forward" size={15} color="#172554" />
          </TouchableOpacity>
        </View>

        {/* HERO */}
        <View style={styles.hero}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>CAMPUS, CONNECTED.</Text>
          </View>

          <Text style={styles.heroTitle}>
            Everything your{'\n'}
            campus needs.
          </Text>

          <Text style={styles.heroAccent}>One platform.</Text>

          <Text style={styles.heroDescription}>
            Discover services, raise requests and stay connected
            with your university support team.
          </Text>

          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={openRoles}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryButtonText}>Explore Rezark</Text>
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={openRoles}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryButtonText}>Get started</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.googleButton,
              googleLoading && styles.googleButtonDisabled,
            ]}
            onPress={() => void handleGoogleSignIn()}
            disabled={googleLoading}
            activeOpacity={0.85}
          >
            {googleLoading ? (
              <ActivityIndicator size="small" color="#172554" />
            ) : (
              <>
                <Ionicons name="logo-google" size={18} color="#DB4437" />
                <Text style={styles.googleButtonText}>
                  Continue with Google
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* INTRO */}
        <View style={styles.intro}>
          <Text style={styles.sectionEyebrow}>A BETTER CAMPUS EXPERIENCE</Text>
          <Text style={styles.introTitle}>
            Campus support,{'\n'}
            <Text style={styles.blueText}>simplified.</Text>
          </Text>
          <Text style={styles.introDescription}>
            From everyday maintenance to personal care, find the
            support you need through one organised digital experience.
          </Text>
        </View>

        {/* SERVICES */}
        <View style={styles.servicesSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionEyebrow}>EXPLORE</Text>
              <Text style={styles.sectionTitle}>Services for campus life.</Text>
              <Text style={styles.sectionDescription}>
                Everyday support, all in one place.
              </Text>
            </View>
            <View style={styles.sectionIcon}>
              <Ionicons name="grid-outline" size={20} color="#172554" />
            </View>
          </View>

          <View style={styles.serviceGrid}>
            {services.map((service) => (
              <TouchableOpacity
                key={service.name}
                style={styles.serviceCard}
                activeOpacity={0.85}
                onPress={openRoles}
              >
                <View
                  style={[
                    styles.serviceIcon,
                    { backgroundColor: service.color },
                  ]}
                >
                  <Ionicons
                    name={service.icon as any}
                    size={25}
                    color={service.tint}
                  />
                </View>
                <Text style={styles.serviceName}>{service.name}</Text>
                <Text style={styles.serviceDetail}>{service.detail}</Text>
                <View style={styles.serviceArrow}>
                  <Ionicons
                    name="arrow-up-right-box"
                    size={15}
                    color="#64748B"
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.availabilityNote}>
            Service availability depends on your university.
          </Text>
        </View>

        {/* HOW IT WORKS */}
        <View style={styles.howSection}>
          <Text style={styles.sectionEyebrow}>HOW IT WORKS</Text>
          <Text style={styles.sectionTitle}>A simpler way to get things done.</Text>
          <Text style={styles.sectionDescription}>
            Three simple steps connect you with campus support.
          </Text>

          <View style={styles.benefitList}>
            {benefits.map((benefit) => (
              <View key={benefit.number} style={styles.benefitCard}>
                <View style={styles.benefitNumber}>
                  <Text style={styles.benefitNumberText}>
                    {benefit.number}
                  </Text>
                </View>
                <View style={styles.benefitIcon}>
                  <Ionicons
                    name={benefit.icon as any}
                    size={22}
                    color="#2563EB"
                  />
                </View>
                <View style={styles.benefitCopy}>
                  <Text style={styles.benefitTitle}>{benefit.title}</Text>
                  <Text style={styles.benefitDescription}>
                    {benefit.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* ROLES */}
        <View style={styles.rolesSection}>
          <Text style={styles.sectionEyebrow}>ONE CAMPUS ECOSYSTEM</Text>
          <Text style={styles.sectionTitle}>
            Designed for everyone on campus.
          </Text>
          <Text style={styles.sectionDescription}>
            Different responsibilities, one connected platform.
          </Text>

          {[
            {
              title: 'Students',
              description: 'Discover services and track requests.',
              icon: 'school-outline',
              color: '#EAF2FF',
              tint: '#2563EB',
            },
            {
              title: 'Professionals',
              description: 'Manage assigned campus work.',
              icon: 'construct-outline',
              color: '#F0EBFF',
              tint: '#7C3AED',
            },
            {
              title: 'Administration',
              description: 'Oversee services and campus operations.',
              icon: 'shield-checkmark-outline',
              color: '#EAF7EF',
              tint: '#16834A',
            },
          ].map((role) => (
            <TouchableOpacity
              key={role.title}
              style={styles.roleCard}
              onPress={openRoles}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.roleIcon,
                  { backgroundColor: role.color },
                ]}
              >
                <Ionicons
                  name={role.icon as any}
                  size={24}
                  color={role.tint}
                />
              </View>
              <View style={styles.roleCopy}>
                <Text style={styles.roleTitle}>{role.title}</Text>
                <Text style={styles.roleDescription}>
                  {role.description}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={19}
                color="#64748B"
              />
            </TouchableOpacity>
          ))}

          <Text style={styles.availabilityNote}>
            Access is subject to university authorisation.
          </Text>
        </View>

        {/* FINAL CTA */}
        <View style={styles.finalSection}>
          <View style={styles.finalIcon}>
            <Ionicons name="layers" size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.finalEyebrow}>WELCOME TO REZARK CAMPUS</Text>
          <Text style={styles.finalTitle}>
            Your campus.{'\n'}
            <Text style={styles.finalAccent}>One platform.</Text>
          </Text>
          <Text style={styles.finalDescription}>
            Make campus services easier to discover, request and manage.
          </Text>
          <TouchableOpacity
            style={styles.finalButton}
            onPress={openRoles}
            activeOpacity={0.85}
          >
            <Text style={styles.finalButtonText}>Get started</Text>
            <Ionicons name="arrow-forward" size={18} color="#172554" />
          </TouchableOpacity>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.brandRow}>
            <Image
              source={require('../../assets/images/rezark-logo.png')}
              style={styles.footerLogo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.footerBrand}>REZARK</Text>
              <Text style={styles.footerBrandSub}>C A M P U S</Text>
            </View>
          </View>

          <Text style={styles.footerDescription}>
            A university-managed campus service platform.
          </Text>

          <View style={styles.footerDivider} />

          <View style={styles.footerBottom}>
            <Text style={styles.copyright}>© 2026 Rezark Campus</Text>
            <TouchableOpacity onPress={openRoles}>
              <Text style={styles.footerLink}>Sign in →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  scrollContent: {
    paddingBottom: 0,
  },
  header: {
    minHeight: 76,
    paddingHorizontal: 23,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F4',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 39,
    height: 39,
  },
  footerLogo: {
    width: 34,
    height: 34,
  },
  brand: {
    color: '#172554',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  brandSub: {
    color: '#7C8798',
    fontSize: 7,
    letterSpacing: 2.5,
    marginTop: 3,
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: '#D9DFE8',
    borderRadius: 30,
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  signInText: {
    color: '#172554',
    fontSize: 12,
    fontWeight: '700',
  },
  hero: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 43,
    paddingBottom: 48,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 21,
  },
  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  eyebrow: {
    color: '#4169C9',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heroTitle: {
    color: '#172554',
    fontSize: 38,
    lineHeight: 45,
    fontWeight: '800',
    letterSpacing: -1.4,
  },
  heroAccent: {
    color: '#2563EB',
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: -1.2,
  },
  heroDescription: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 23,
    marginTop: 17,
    maxWidth: 340,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 23,
  },
  primaryButton: {
    backgroundColor: '#172554',
    borderRadius: 30,
    paddingHorizontal: 19,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#D5DCE7',
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  secondaryButtonText: {
    color: '#172554',
    fontSize: 12,
    fontWeight: '700',
  },
  googleButton: {
    minHeight: 48,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#D9DFE8',
    borderRadius: 30,
    paddingHorizontal: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  googleButtonDisabled: {
    opacity: 0.65,
  },
  googleButtonText: {
    color: '#172554',
    fontSize: 12,
    fontWeight: '700',
  },
  intro: {
    paddingHorizontal: 24,
    paddingTop: 55,
    paddingBottom: 48,
    backgroundColor: '#F7F8FA',
  },
  sectionEyebrow: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 13,
  },
  introTitle: {
    color: '#172554',
    fontSize: 33,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1.1,
  },
  blueText: {
    color: '#2563EB',
  },
  introDescription: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 22,
    marginTop: 15,
    maxWidth: 340,
  },
  servicesSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 21,
    paddingTop: 45,
    paddingBottom: 45,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 23,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    color: '#172554',
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  sectionDescription: {
    color: '#718096',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  sectionIcon: {
    width: 41,
    height: 41,
    borderRadius: 14,
    backgroundColor: '#EFF4FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceCard: {
    width: '48.3%',
    minHeight: 155,
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    padding: 14,
    marginBottom: 12,
    justifyContent: 'flex-end',
  },
  serviceIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 14,
    left: 14,
  },
  serviceName: {
    color: '#172554',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 47,
  },
  serviceDetail: {
    color: '#718096',
    fontSize: 10,
    marginTop: 5,
    lineHeight: 15,
    paddingRight: 8,
  },
  serviceArrow: {
    position: 'absolute',
    right: 12,
    top: 13,
  },
  availabilityNote: {
    color: '#8993A3',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 8,
  },
  howSection: {
    backgroundColor: '#F4F6FA',
    paddingHorizontal: 23,
    paddingTop: 55,
    paddingBottom: 55,
  },
  benefitList: {
    marginTop: 25,
    gap: 12,
  },
  benefitCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EDF4',
    borderRadius: 17,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  benefitNumber: {
    alignSelf: 'flex-start',
    marginRight: 11,
    marginTop: 3,
  },
  benefitNumberText: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '800',
  },
  benefitIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  benefitCopy: {
    flex: 1,
  },
  benefitTitle: {
    color: '#172554',
    fontSize: 13,
    fontWeight: '700',
  },
  benefitDescription: {
    color: '#718096',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  rolesSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 23,
    paddingTop: 55,
    paddingBottom: 55,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  roleIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCopy: {
    flex: 1,
    paddingHorizontal: 13,
  },
  roleTitle: {
    color: '#172554',
    fontSize: 13,
    fontWeight: '700',
  },
  roleDescription: {
    color: '#718096',
    fontSize: 10,
    marginTop: 5,
  },
  finalSection: {
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingTop: 53,
    paddingBottom: 58,
  },
  finalIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: '#172554',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  finalEyebrow: {
    color: '#4169C9',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  finalTitle: {
    color: '#172554',
    textAlign: 'center',
    fontSize: 34,
    lineHeight: 43,
    fontWeight: '800',
    letterSpacing: -1.1,
    marginTop: 17,
  },
  finalAccent: {
    color: '#2563EB',
  },
  finalDescription: {
    color: '#64748B',
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 20,
    marginTop: 14,
    maxWidth: 290,
  },
  finalButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 23,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#DCE5F1',
  },
  finalButtonText: {
    color: '#172554',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: '#172554',
    paddingHorizontal: 24,
    paddingTop: 31,
    paddingBottom: 27,
  },
  footerBrand: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1.7,
  },
  footerBrandSub: {
    color: '#C0CBE0',
    fontSize: 7,
    letterSpacing: 2,
    marginTop: 2,
  },
  footerDescription: {
    color: '#C0CBE0',
    fontSize: 11,
    marginTop: 21,
  },
  footerDivider: {
    height: 1,
    backgroundColor: '#405274',
    marginVertical: 19,
  },
  footerBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  copyright: {
    color: '#AAB8D0',
    fontSize: 10,
  },
  footerLink: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});