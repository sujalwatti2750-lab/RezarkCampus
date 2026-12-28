
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const notifications = [
  {
    id: '1',
    title: 'Request submitted successfully',
    message: 'Your maintenance request has been received by the campus team.',
    time: '10 minutes ago',
    icon: 'checkmark-circle-outline' as const,
    color: '#2878E5',
    unread: true,
  },
  {
    id: '2',
    title: 'Price estimate pending',
    message: 'Your service estimate will appear here after team review.',
    time: '2 hours ago',
    icon: 'pricetag-outline' as const,
    color: '#D99427',
    unread: true,
  },
  {
    id: '3',
    title: 'Welcome to Rezark Campus',
    message: 'Use Rezark to request and track campus maintenance services.',
    time: 'Yesterday',
    icon: 'notifications-outline' as const,
    color: '#269B75',
    unread: false,
  },
];

export default function NotificationsScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#17253C" />
        </TouchableOpacity>
        <Text style={styles.heading}>Notifications</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.subtitle}>
            Updates about your service requests
          </Text>
          <Text style={styles.count}>2 unread</Text>
        </View>

        {notifications.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.8}
            style={[
              styles.notificationCard,
              item.unread && styles.unreadCard,
            ]}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: `${item.color}15` },
              ]}
            >
              <Ionicons name={item.icon} size={23} color={item.color} />
            </View>

            <View style={styles.notificationContent}>
              <View style={styles.titleRow}>
                <Text style={styles.notificationTitle}>{item.title}</Text>
                {item.unread && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <View style={styles.demoNote}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color="#2878E5"
          />
          <Text style={styles.demoText}>
            Campus announcements and request updates will appear here in real time as they are
            enabled after backend integration.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  backButton: { width: 42, height: 42, justifyContent: 'center' },
  heading: { fontSize: 18, fontWeight: '700', color: '#17253C' },
  content: { padding: 20, paddingBottom: 40 },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  subtitle: { fontSize: 13, color: '#8793A3' },
  count: { fontSize: 12, fontWeight: '700', color: '#2878E5' },
  notificationCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 15,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF1F5',
    gap: 13,
  },
  unreadCard: { backgroundColor: '#F8FAFF', borderColor: '#E2ECFC' },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationContent: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#17253C',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2878E5',
  },
  message: {
    fontSize: 12,
    lineHeight: 19,
    color: '#718096',
    marginTop: 6,
  },
  time: {
    fontSize: 11,
    color: '#A0AAB7',
    marginTop: 9,
  },
  demoNote: {
    flexDirection: 'row',
    gap: 9,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F0F6FF',
    marginTop: 12,
  },
  demoText: { flex: 1, fontSize: 12, lineHeight: 18, color: '#66758A' },
});
