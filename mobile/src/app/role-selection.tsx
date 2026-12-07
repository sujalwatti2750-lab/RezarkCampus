
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const roles = [
  {
    id: 'student',
    title: 'Student',
    description: 'Explore services, raise requests and track their progress.',
    icon: 'school-outline',
    color: '#315FC4',
    background: '#EAF0FF',
  },
  {
    id: 'professional',
    title: 'Professional',
    description: 'View assigned work and manage campus service requests.',
    icon: 'construct-outline',
    color: '#7754B8',
    background: '#F0EAFC',
  },
  {
    id: 'admin',
    title: 'Administrator',
    description: 'Manage campus services, people and operations.',
    icon: 'shield-checkmark-outline',
    color: '#26364F',
    background: '#E9EDF3',
  },
];

export default function RoleSelection() {
  const router = useRouter();

  const selectRole = (role: string) => {
    router.push({
      pathname: '/login',
      params: { role },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace('/')}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={19} color="#172554" />
          <Text style={styles.backText}>Back to home</Text>
        </TouchableOpacity>

        <View style={styles.brandBlock}>
          <Text style={styles.brand}>REZARK</Text>
          <Text style={styles.brandSub}>C A M P U S</Text>
        </View>

        <View style={styles.headingBlock}>
          <Text style={styles.eyebrow}>WELCOME TO REZARK</Text>

          <Text style={styles.title}>
            How will you{'\n'}
            <Text style={styles.titleAccent}>access campus?</Text>
          </Text>

          <Text style={styles.subtitle}>
            Select your role to continue to the appropriate sign-in experience.
          </Text>
        </View>

        <View style={styles.roleList}>
          {roles.map((role) => (
            <TouchableOpacity
              key={role.id}
              style={styles.roleCard}
              activeOpacity={0.82}
              onPress={() => selectRole(role.id)}
            >
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: role.background },
                ]}
              >
                <Ionicons
                  name={role.icon as any}
                  size={26}
                  color={role.color}
                />
              </View>

              <View style={styles.roleContent}>
                <Text style={styles.roleTitle}>{role.title}</Text>
                <Text style={styles.roleDescription}>
                  {role.description}
                </Text>
              </View>

              <View style={styles.arrowContainer}>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color="#475569"
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.notice}>
          <Ionicons
            name="lock-closed-outline"
            size={17}
            color="#64748B"
          />
          <Text style={styles.noticeText}>
            Administrator and professional access is subject to university
            authorisation.
          </Text>
        </View>

        <Text style={styles.footer}>
          REZARK CAMPUS · CONNECTED UNIVERSITY SERVICES
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  container: {
    paddingHorizontal: 23,
    paddingTop: 12,
    paddingBottom: 35,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingVertical: 10,
  },
  backText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  brandBlock: {
    marginTop: 25,
  },
  brand: {
    color: '#172554',
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  brandSub: {
    color: '#7B8495',
    fontSize: 8,
    letterSpacing: 2.5,
    marginTop: 3,
  },
  headingBlock: {
    marginTop: 43,
    marginBottom: 27,
  },
  eyebrow: {
    color: '#4169C9',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 15,
  },
  title: {
    color: '#172554',
    fontSize: 33,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1.1,
  },
  titleAccent: {
    color: '#4169C9',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 13,
  },
  roleList: {
    gap: 13,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6EAF0',
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 105,
  },
  iconContainer: {
    width: 51,
    height: 51,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleContent: {
    flex: 1,
    paddingHorizontal: 13,
  },
  roleTitle: {
    color: '#172554',
    fontSize: 15,
    fontWeight: '700',
  },
  roleDescription: {
    color: '#718096',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  arrowContainer: {
    width: 33,
    height: 33,
    borderRadius: 17,
    backgroundColor: '#F1F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 23,
    padding: 14,
    backgroundColor: '#EAEFF5',
    borderRadius: 13,
  },
  noticeText: {
    flex: 1,
    color: '#64748B',
    fontSize: 11,
    lineHeight: 17,
  },
  footer: {
    textAlign: 'center',
    color: '#9AA2AF',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 29,
  },
});
