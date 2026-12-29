import ProfessionalVerificationForm from '@/components/ProfessionalVerificationForm';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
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

export default function ProfessionalProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('Loading account...');
  const [loggingOut, setLoggingOut] = useState(false);
  const [showVerification, setShowVerification] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      const { data, error } = await supabase.auth.getUser();

      if (!mounted) return;

      if (error || !data.user) {
        setEmail('Account information unavailable');
        return;
      }

      setEmail(data.user.email || 'Email not available');
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  const showDemoAlert = (title: string) => {
    Alert.alert(
      title,
      'This feature will be available after university backend integration.'
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Log out',
      'Are you sure you want to log out of your professional account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: async () => {
            if (loggingOut) return;

            setLoggingOut(true);

            try {
              const { error } = await supabase.auth.signOut();

              if (error) {
                throw error;
              }

              router.replace('/');
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : 'Something went wrong. Please try again.';

              Alert.alert('Logout failed', message);
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 20) + 15 },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.flexOne}>
            <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
            <Text style={styles.heading}>My Profile</Text>
            <Text style={styles.subtitle}>
              Your professional account and preferences.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="person-outline" size={23} color="#216BD0" />
          </View>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={38} color="#216BD0" />
          </View>

          <Text style={styles.profileTitle}>Professional Account</Text>

          <Text style={styles.profileSubtitle}>
            University service professional
          </Text>

          <View style={styles.accountBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.accountBadgeText}>Supabase account</Text>
          </View>

          <View style={styles.emailBox}>
            <Ionicons name="mail-outline" size={18} color="#216BD0" />
            <Text style={styles.emailText} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>

        <View style={styles.infoBanner}>
          <View style={styles.infoIcon}>
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#216BD0"
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>University-managed profile</Text>
            <Text style={styles.infoDescription}>
              Your professional identity, skills, verification and campus
              assignments will be managed by the university.
            </Text>
          </View>
        </View>

        <Pressable
          style={styles.verifyCard}
          onPress={() => setShowVerification(true)}
        >
          <View style={styles.verifyIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={22}
              color="#2878E5"
            />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.verifyTitle}>Professional Verification</Text>
            <Text style={styles.verifySubtitle} numberOfLines={1}>
              Manage profile, credentials & review status
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#8995A6" />
        </Pressable>

        <Text style={styles.sectionTitle}>Account information</Text>

        <View style={styles.menuCard}>
          <InfoRow icon="mail-outline" label="Registered email" value={email} />

          <InfoRow
            icon="briefcase-outline"
            label="Account type"
            value="Professional"
          />

          <InfoRow
            icon="business-outline"
            label="Platform"
            value="Rezark Campus"
            last
          />
        </View>

        <Text style={styles.sectionTitle}>Professional services</Text>

        <View style={styles.menuCard}>
          <ActionRow
            icon="person-circle-outline"
            label="Professional details"
            description="Manage your registered skills and information"
            onPress={() => setShowVerification(true)}
          />

          <ActionRow
            icon="document-text-outline"
            label="Documents and verification"
            description="University-managed verification records"
            onPress={() => setShowVerification(true)}
          />

          <ActionRow
            icon="help-circle-outline"
            label="Help and support"
            description="Get assistance with campus services"
            onPress={() => showDemoAlert('Help and support')}
          />

          <ActionRow
            icon="information-circle-outline"
            label="About Rezark Campus"
            description="Platform information"
            onPress={() => showDemoAlert('About Rezark Campus')}
            last
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.logoutButton, loggingOut && styles.logoutDisabled]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color="#D94D4D" />
          ) : (
            <Ionicons name="log-out-outline" size={19} color="#D94D4D" />
          )}

          <Text style={styles.logoutText}>
            {loggingOut ? 'Logging out...' : 'Log out'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>REZARK CAMPUS</Text>
        <Text style={styles.version}>
          Professional application · Version 1.0.0
        </Text>
        <Text style={styles.demoNote}>
          Some account features are still in demo mode.
        </Text>
      </ScrollView>

      <Modal
        visible={showVerification}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowVerification(false)}
      >
        <View
          style={[
            styles.modalContainer,
            {
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Verification Details</Text>
            <Pressable
              style={styles.closeBtn}
              onPress={() => setShowVerification(false)}
              hitSlop={10}
            >
              <Ionicons name="close" size={22} color="#172B4D" />
            </Pressable>
          </View>

          <ProfessionalVerificationForm universityId={null} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({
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
    <View style={[styles.infoRow, !last && styles.rowBorder]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={19} color="#216BD0" />
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function ActionRow({
  icon,
  label,
  description,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      style={[styles.actionRow, !last && styles.rowBorder]}
      onPress={onPress}
    >
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color="#216BD0" />
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.actionLabel}>{label}</Text>
        <Text style={styles.actionDescription}>{description}</Text>
      </View>

      <Ionicons name="chevron-forward" size={17} color="#A0ABBA" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  flexOne: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 7,
  },
  heading: {
    color: '#17253C',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 6,
  },
  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 19,
    padding: 21,
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  profileTitle: {
    color: '#17253C',
    fontSize: 19,
    fontWeight: '800',
  },
  profileSubtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 5,
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAF7EE',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 13,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#32945B',
  },
  accountBadgeText: {
    color: '#32945B',
    fontSize: 10,
    fontWeight: '700',
  },
  emailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#F5F8FC',
    width: '100%',
    padding: 12,
    borderRadius: 11,
    marginTop: 18,
  },
  emailText: {
    color: '#53647B',
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#EAF2FF',
    padding: 14,
    borderRadius: 14,
    marginTop: 16,
  },
  infoIcon: {
    marginTop: 1,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: '#244D83',
    fontSize: 12,
    fontWeight: '800',
  },
  infoDescription: {
    color: '#536984',
    fontSize: 10,
    lineHeight: 17,
    marginTop: 5,
  },
  verifyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E5EDF9',
  },
  verifyIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172B4D',
  },
  verifySubtitle: {
    fontSize: 11,
    color: '#65748A',
    marginTop: 2,
  },
  sectionTitle: {
    color: '#17253C',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 25,
    marginBottom: 12,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 15,
    paddingHorizontal: 13,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F6',
  },
  rowIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    color: '#8995A6',
    fontSize: 10,
  },
  rowValue: {
    color: '#26364F',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 11,
  },
  actionLabel: {
    color: '#26364F',
    fontSize: 12,
    fontWeight: '700',
  },
  actionDescription: {
    color: '#8995A6',
    fontSize: 9,
    marginTop: 4,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: '#F2DCDC',
    backgroundColor: '#FFF9F9',
    borderRadius: 13,
    padding: 15,
    marginTop: 25,
  },
  logoutDisabled: {
    opacity: 0.6,
  },
  logoutText: {
    color: '#D94D4D',
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    color: '#8995A6',
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 25,
  },
  version: {
    color: '#AAB3BF',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 6,
  },
  demoNote: {
    color: '#AAB3BF',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 5,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7EBF1',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172B4D',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});