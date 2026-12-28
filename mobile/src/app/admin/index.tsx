
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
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
import { SAFETY_AND_HOSTEL_ENABLED } from '@/lib/feature-flags';

const quickActions = [
  {
    title: 'Requests',
    subtitle: 'Review campus service requests',
    icon: 'document-text-outline' as const,
    route: '/admin/requests',
  },
  {
    title: 'Professionals',
    subtitle: 'Manage university workers',
    icon: 'people-outline' as const,
    route: '/admin/professionals',
  },
  {
    title: 'Students',
    subtitle: 'View student records',
    icon: 'school-outline' as const,
    route: '/admin/students',
  },
  {
    title: 'Services',
    subtitle: 'Manage service categories',
    icon: 'construct-outline' as const,
    route: '/admin/services',
  },
  {
    title: 'Broadcasts',
    subtitle: 'Post outage & maintenance alerts',
    icon: 'megaphone-outline' as const,
    route: '/admin/announcements',
  },
  {
    title: 'Compliance Vault',
    subtitle: 'AICTE EoA, Fire NOC & drills',
    icon: 'shield-checkmark-outline' as const,
    route: '/admin/compliance-vault',
  },
  {
    title: 'Hostel Roll',
    subtitle: 'Outpasses & night-roll alerts',
    icon: 'bed-outline' as const,
    route: '/admin/hostel-operations',
  },
  {
    title: 'Continuity & Audits',
    subtitle: 'Welfare, shifts & NAAC VII',
    icon: 'leaf-outline' as const,
    route: '/admin/campus-ops-hub',
  },
];

export default function AdminDashboard() {
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      router.replace('/');
    } catch (error) {
      console.error('Admin logout error:', error);

      Alert.alert(
        'Logout failed',
        'Unable to log out. Please try again.'
      );

      setLoggingOut(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
          <Text style={styles.heading}>Admin Dashboard</Text>
          <Text style={styles.subheading}>
            University Service Management
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.7}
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

      {/* Welcome */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeText}>
          <Text style={styles.welcomeLabel}>
            ADMIN CONTROL PANEL
          </Text>
          <Text style={styles.welcomeTitle}>
            Welcome, Admin
          </Text>
          <Text style={styles.welcomeSubtitle}>
            Manage university services and monitor campus operations.
          </Text>
        </View>

        <Ionicons
          name="shield-checkmark-outline"
          size={45}
          color="#FFFFFF"
        />
      </View>

      {/* Management */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Management</Text>
        <Text style={styles.sectionCaption}>ADMIN TOOLS</Text>
      </View>

      <View style={styles.actionGrid}>
        {quickActions
          .filter(
            (item) =>
              SAFETY_AND_HOSTEL_ENABLED ||
              (item.route !== '/admin/compliance-vault' &&
                item.route !== '/admin/hostel-operations')
          )
          .map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.actionCard}
            activeOpacity={0.75}
            onPress={() => router.push(item.route as any)}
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

            <Ionicons
              name="arrow-forward"
              size={17}
              color="#8995A6"
              style={styles.actionArrow}
            />
          </TouchableOpacity>
        ))}
      </View>

      {/* Live data notice */}
      <View style={styles.infoCard}>
        <View style={styles.infoIcon}>
          <Ionicons
            name="analytics-outline"
            size={22}
            color="#2878E5"
          />
        </View>

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>
            Campus Overview
          </Text>
          <Text style={styles.infoDescription}>
            Operational statistics and recent activity will appear
            here when connected to verified campus records.
          </Text>
          <Text style={styles.infoStatus}>
            No sample data displayed
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Ionicons
          name="shield-checkmark-outline"
          size={15}
          color="#8995A6"
        />
        <Text style={styles.footerText}>
          University Service Management System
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
  headerText: {
    flex: 1,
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
    marginLeft: 12,
  },
  welcomeCard: {
    backgroundColor: '#2878E5',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  welcomeText: {
    flex: 1,
    paddingRight: 12,
  },
  welcomeLabel: {
    fontSize: 9,
    color: '#DCEAFF',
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
    minHeight: 145,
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
    paddingRight: 5,
    lineHeight: 15,
  },
  actionArrow: {
    position: 'absolute',
    right: 13,
    bottom: 13,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 3,
  },
  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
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
