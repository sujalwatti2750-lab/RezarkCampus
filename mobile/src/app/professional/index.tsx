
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

export default function ProfessionalDashboard() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
            <Text style={styles.heading}>Professional Hub</Text>
            <Text style={styles.subtitle}>
              Your campus work, all in one place.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/professional/profile')}
            activeOpacity={0.8}
          >
            <Ionicons name="person-outline" size={22} color="#2878E5" />
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroTag}>
              <View style={styles.heroDot} />
              <Text style={styles.heroTagText}>PROFESSIONAL WORKSPACE</Text>
            </View>
            <Ionicons
              name="construct-outline"
              size={51}
              color="#BBD8FF"
            />
          </View>

          <Text style={styles.heroTitle}>Good work starts here.</Text>
          <Text style={styles.heroDescription}>
            Manage campus service assignments, review new requests and keep
            your ongoing work organised.
          </Text>

          <TouchableOpacity
            style={styles.heroButton}
            onPress={() => router.push('/professional/jobs')}
            activeOpacity={0.85}
          >
            <Text style={styles.heroButtonText}>Explore available jobs</Text>
            <Ionicons name="arrow-forward" size={17} color="#173D70" />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your workspace</Text>
            <Text style={styles.sectionSubtitle}>
              Choose what you want to manage.
            </Text>
          </View>
        </View>

        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/professional/jobs')}
            activeOpacity={0.85}
          >
            <View style={styles.blueIcon}>
              <Ionicons name="briefcase-outline" size={25} color="#2878E5" />
            </View>
            <Text style={styles.actionTitle}>Available jobs</Text>
            <Text style={styles.actionDescription}>
              Review new campus service requests.
            </Text>
            <View style={styles.actionLink}>
              <Text style={styles.actionLinkText}>View jobs</Text>
              <Ionicons name="arrow-forward" size={15} color="#2878E5" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/professional/active-jobs')}
            activeOpacity={0.85}
          >
            <View style={styles.orangeIcon}>
              <Ionicons name="clipboard-outline" size={25} color="#C47C16" />
            </View>
            <Text style={styles.actionTitle}>Active jobs</Text>
            <Text style={styles.actionDescription}>
              Manage your ongoing assignments.
            </Text>
            <View style={styles.actionLink}>
              <Text style={styles.actionLinkText}>View active</Text>
              <Ionicons name="arrow-forward" size={15} color="#2878E5" />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>How it works</Text>
        </View>

        <View style={styles.stepsCard}>
          <WorkStep
            number="01"
            icon="search-outline"
            title="Review requests"
            description="Explore service requests assigned or made available to you."
          />
          <View style={styles.stepDivider} />
          <WorkStep
            number="02"
            icon="clipboard-outline"
            title="Manage assignments"
            description="Check the details and manage your ongoing campus work."
          />
          <View style={styles.stepDivider} />
          <WorkStep
            number="03"
            icon="checkmark-circle-outline"
            title="Complete the service"
            description="Update the assignment when the work is finished."
          />
        </View>

        <View style={styles.noticeCard}>
          <View style={styles.noticeIcon}>
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#2878E5"
            />
          </View>
          <View style={styles.noticeContent}>
            <Text style={styles.noticeTitle}>Campus work portal</Text>
            <Text style={styles.noticeDescription}>
              Job availability and assignment updates are demonstration
              features until the university backend is connected.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.profileLink}
          onPress={() => router.push('/professional/profile')}
          activeOpacity={0.8}
        >
          <View style={styles.profileLinkIcon}>
            <Ionicons name="person-outline" size={20} color="#526D91" />
          </View>
          <View style={styles.profileLinkContent}>
            <Text style={styles.profileLinkTitle}>Your professional profile</Text>
            <Text style={styles.profileLinkSubtitle}>
              View your account information and settings.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={19} color="#9AA7B8" />
        </TouchableOpacity>

        <Text style={styles.footer}>REZARK CAMPUS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function WorkStep({
  number,
  icon,
  title,
  description,
}: {
  number: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepIcon}>
        <Ionicons name={icon} size={21} color="#2878E5" />
      </View>
      <View style={styles.stepContent}>
        <Text style={styles.stepNumber}>STEP {number}</Text>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.7,
    marginBottom: 7,
  },
  heading: {
    color: '#172943',
    fontSize: 25,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8996A8',
    fontSize: 11,
    marginTop: 6,
  },
  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: '#173D70',
    borderRadius: 21,
    padding: 19,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#315781',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8FC6FF',
  },
  heroTagText: {
    color: '#D9E9FA',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 16,
  },
  heroDescription: {
    color: '#C5D6EA',
    fontSize: 11,
    lineHeight: 19,
    marginTop: 7,
    maxWidth: 280,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    paddingHorizontal: 15,
    paddingVertical: 11,
    marginTop: 17,
  },
  heroButtonText: {
    color: '#173D70',
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    marginTop: 27,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 5,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 11,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 13,
  },
  blueIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  orangeIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#FFF2DF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  actionTitle: {
    color: '#26364F',
    fontSize: 12,
    fontWeight: '800',
  },
  actionDescription: {
    color: '#8995A6',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 6,
    minHeight: 48,
  },
  actionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
  },
  actionLinkText: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '800',
  },
  stepsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  stepIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepContent: {
    flex: 1,
  },
  stepNumber: {
    color: '#2878E5',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  stepTitle: {
    color: '#26364F',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },
  stepDescription: {
    color: '#8995A6',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },
  stepDivider: {
    height: 1,
    backgroundColor: '#EEF1F5',
  },
  noticeCard: {
    flexDirection: 'row',
    gap: 11,
    backgroundColor: '#EAF2FF',
    borderRadius: 15,
    padding: 14,
    marginTop: 21,
  },
  noticeIcon: {
    paddingTop: 1,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    color: '#29446C',
    fontSize: 11,
    fontWeight: '800',
  },
  noticeDescription: {
    color: '#7187A5',
    fontSize: 10,
    lineHeight: 17,
    marginTop: 5,
  },
  profileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    padding: 13,
    marginTop: 17,
  },
  profileLinkIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0F3F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileLinkContent: {
    flex: 1,
  },
  profileLinkTitle: {
    color: '#26364F',
    fontSize: 11,
    fontWeight: '800',
  },
  profileLinkSubtitle: {
    color: '#8995A6',
    fontSize: 9,
    marginTop: 4,
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 27,
  },
});
