
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '@/lib/supabase';

const managementActions = [
  {
    title: 'Universities',
    subtitle: 'Manage registered institutions',
    icon: 'business-outline' as const,
    route: '/founder/universities' as const,
  },
  {
  title: 'Administrators',
  subtitle: 'Appoint and manage university admins',
  icon: 'shield-checkmark-outline' as const,
  route: '/founder/admins' as const,
},
  {
    title: 'Platform Analytics',
    subtitle: 'Monitor platform-wide operations',
    icon: 'analytics-outline' as const,
  },
  {
    title: 'Audit & Security',
    subtitle: 'Review platform activity and access',
    icon: 'lock-closed-outline' as const,
  },
];

type FounderStatus = 'checking' | 'verified' | 'denied' | 'error';

export default function FounderDashboard() {
  const [loggingOut, setLoggingOut] = useState(false);
  const [founderStatus, setFounderStatus] =
    useState<FounderStatus>('checking');

  useEffect(() => {
    let mounted = true;

    const verifyFounder = async () => {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData.user) {
          if (mounted) setFounderStatus('error');
          return;
        }

        const { data, error } = await supabase.rpc(
          'is_platform_founder'
        );

        if (error) throw error;

        if (data !== true) {
          if (mounted) setFounderStatus('denied');
          return;
        }

        if (mounted) setFounderStatus('verified');

        const { data: memberships, error: membershipError } =
          await supabase
            .from('university_memberships')
            .select('id, university_id, user_id, role, status');

        if (membershipError) throw membershipError;

        console.log('Founder membership access:', memberships);
      } catch (error) {
        console.error('Founder verification error:', error);

        if (mounted) setFounderStatus('error');
      }
    };

    verifyFounder();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace('/');
    } catch (error) {
      console.error('Founder logout error:', error);

      Alert.alert(
        'Logout failed',
        'Unable to log out. Please try again.'
      );

      setLoggingOut(false);
    }
  };

  const handleManagementAction = (
    item: (typeof managementActions)[number]
  ) => {
    if (item.route) {
      router.push(item.route);
      return;
    }

    Alert.alert(
      item.title,
      'This management module is not available yet. It will be implemented in the next development phase.'
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
          <Text style={styles.heading}>Founder Console</Text>
          <Text style={styles.subheading}>
            Platform Administration
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color="#D94848" />
          ) : (
            <Ionicons
              name="log-out-outline"
              size={23}
              color="#D94848"
            />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.welcomeCard}>
        <View style={styles.welcomeText}>
          <Text style={styles.welcomeLabel}>
            PLATFORM OWNER
          </Text>

          <Text style={styles.welcomeTitle}>
            Welcome, Founder
          </Text>

          <Text style={styles.welcomeSubtitle}>
            Oversee universities, administrators and the Rezark Campus platform.
          </Text>
        </View>

        <Ionicons
          name="diamond-outline"
          size={43}
          color="#FFFFFF"
        />
      </View>

      <View style={styles.infoCard}>
        <Ionicons
          name={
            founderStatus === 'verified'
              ? 'shield-checkmark'
              : founderStatus === 'checking'
                ? 'time-outline'
                : 'alert-circle-outline'
          }
          size={23}
          color={
            founderStatus === 'verified'
              ? '#16A34A'
              : founderStatus === 'checking'
                ? '#2878E5'
                : '#D94848'
          }
        />

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>
            Database Authorization
          </Text>

          <Text style={styles.infoDescription}>
            {founderStatus === 'checking'
              ? 'Checking Founder credentials...'
              : founderStatus === 'verified'
                ? 'Verified: Supabase recognizes this account as Global Founder.'
                : founderStatus === 'denied'
                  ? 'Access denied: This account is not recognized as Founder.'
                  : 'Verification failed. Check your connection and database function.'}
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Platform Management
        </Text>

        <Text style={styles.sectionCaption}>
          FOUNDER TOOLS
        </Text>
      </View>

      <View style={styles.actionGrid}>
        {managementActions.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.actionCard}
            activeOpacity={0.75}
            onPress={() => handleManagementAction(item)}
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name={item.icon}
                size={23}
                color="#2878E5"
              />
            </View>

            <Text style={styles.actionTitle}>
              {item.title}
            </Text>

            <Text style={styles.actionSubtitle}>
              {item.subtitle}
            </Text>

            <View style={styles.cardFooter}>
              <Text style={styles.cardAction}>
                {item.route ? 'Open module' : 'Coming soon'}
              </Text>

              <Ionicons
                name="arrow-forward"
                size={14}
                color="#2878E5"
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.infoCard}>
        <Ionicons
          name="information-circle-outline"
          size={23}
          color="#2878E5"
        />

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>
            Platform Status
          </Text>

          <Text style={styles.infoDescription}>
            University records are connected to the live Supabase database.
            Additional platform statistics will appear as modules are implemented.
          </Text>

          <Text style={styles.infoStatus}>
            No sample data displayed
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Ionicons
          name="shield-checkmark-outline"
          size={15}
          color="#8995A6"
        />

        <Text style={styles.footerText}>
          Rezark Campus · Founder Console
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 5,
  },
  subheading: {
    fontSize: 12,
    color: '#8995A6',
    marginTop: 4,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeCard: {
    backgroundColor: '#172B4D',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  welcomeText: {
    flex: 1,
    paddingRight: 12,
  },
  welcomeLabel: {
    fontSize: 9,
    color: '#B9CBE4',
    fontWeight: '800',
    letterSpacing: 1,
  },
  welcomeTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 9,
  },
  welcomeSubtitle: {
    fontSize: 11,
    color: '#E7F0FF',
    lineHeight: 17,
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B4D',
  },
  sectionCaption: {
    fontSize: 9,
    color: '#8995A6',
    fontWeight: '800',
    letterSpacing: 1,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    minHeight: 165,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
  },
  actionSubtitle: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 5,
    lineHeight: 15,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: 12,
    gap: 5,
  },
  cardAction: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2878E5',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
  },
  infoDescription: {
    fontSize: 11,
    color: '#8995A6',
    lineHeight: 17,
    marginTop: 5,
  },
  infoStatus: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2878E5',
    marginTop: 9,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
    gap: 7,
  },
  footerText: {
    fontSize: 10,
    color: '#8995A6',
  },
});
