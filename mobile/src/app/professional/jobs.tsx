
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const sampleJobs = [
  {
    id: 'JOB-101',
    title: 'Electrical repair',
    location: 'Block A · Room 204',
    priority: 'Urgent',
    description: 'Ceiling fan is not working.',
    icon: 'flash-outline' as const,
    color: '#C47C16',
    background: '#FFF2DF',
  },
  {
    id: 'JOB-102',
    title: 'Plumbing service',
    location: 'Block B · Room 105',
    priority: 'Normal',
    description: 'Water tap needs repair.',
    icon: 'water-outline' as const,
    color: '#2878C7',
    background: '#E5F2FF',
  },
  {
    id: 'JOB-103',
    title: 'Room cleaning',
    location: 'Block C · Room 302',
    priority: 'Low',
    description: 'Regular room cleaning required.',
    icon: 'sparkles-outline' as const,
    color: '#32945B',
    background: '#E8F7ED',
  },
  {
    id: 'JOB-104',
    title: 'Appliance repair',
    location: 'Block A · Room 110',
    priority: 'Urgent',
    description: 'Washing machine is not starting.',
    icon: 'desktop-outline' as const,
    color: '#8056C9',
    background: '#F0EAFF',
  },
];

const filters = ['All', 'Urgent', 'Normal', 'Low'];

export default function ProfessionalJobsScreen() {
  const [filter, setFilter] = useState('All');

  const filteredJobs = useMemo(
    () =>
      filter === 'All'
        ? sampleJobs
        : sampleJobs.filter((job) => job.priority === filter),
    [filter]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>PROFESSIONAL WORKSPACE</Text>
            <Text style={styles.heading}>Available jobs</Text>
            <Text style={styles.subtitle}>
              Explore campus service requests.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="briefcase-outline" size={23} color="#2878E5" />
          </View>
        </View>

        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View>
              <Text style={styles.overviewLabel}>REQUEST QUEUE</Text>
              <Text style={styles.overviewNumber}>{sampleJobs.length}</Text>
              <Text style={styles.overviewCaption}>
                Sample requests in this demonstration
              </Text>
            </View>
            <View style={styles.overviewIcon}>
              <Ionicons name="clipboard-outline" size={29} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.overviewDivider} />

          <View style={styles.overviewBottom}>
            <Ionicons name="information-circle-outline" size={15} color="#C5D6EA" />
            <Text style={styles.overviewNote}>
              These listings are demonstration data.
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Filter by priority</Text>
          <Text style={styles.resultCount}>
            {filteredJobs.length} shown
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((item) => {
            const active = filter === item;

            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                activeOpacity={0.8}
                style={[
                  styles.filterButton,
                  active && styles.activeFilter,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Service requests</Text>
          <Text style={styles.listCaption}>Newest first</Text>
        </View>

        {filteredJobs.length > 0 ? (
          <View style={styles.jobList}>
            {filteredJobs.map((job) => (
              <View style={styles.jobCard} key={job.id}>
                <View style={styles.jobTop}>
                  <View
                    style={[
                      styles.jobIcon,
                      { backgroundColor: job.background },
                    ]}
                  >
                    <Ionicons
                      name={job.icon}
                      size={24}
                      color={job.color}
                    />
                  </View>

                  <View style={styles.jobInfo}>
                    <Text style={styles.jobTitle}>{job.title}</Text>
                    <Text style={styles.jobId}>{job.id}</Text>
                  </View>

                  <View
                    style={[
                      styles.priorityBadge,
                      job.priority === 'Urgent'
                        ? styles.urgentBadge
                        : job.priority === 'Normal'
                          ? styles.normalBadge
                          : styles.lowBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.priorityText,
                        job.priority === 'Urgent'
                          ? styles.urgentText
                          : job.priority === 'Normal'
                            ? styles.normalText
                            : styles.lowText,
                      ]}
                    >
                      {job.priority}
                    </Text>
                  </View>
                </View>

                <View style={styles.locationRow}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color="#8995A6"
                  />
                  <Text style={styles.location}>{job.location}</Text>
                </View>

                <View style={styles.descriptionBox}>
                  <Text style={styles.descriptionLabel}>ISSUE DETAILS</Text>
                  <Text style={styles.description}>{job.description}</Text>
                </View>

                <View style={styles.jobFooter}>
                  <View style={styles.demoTag}>
                    <View style={styles.demoDot} />
                    <Text style={styles.demoText}>DEMO LISTING</Text>
                  </View>
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={19}
                    color="#A0ABBA"
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="briefcase-outline"
              size={35}
              color="#8995A6"
            />
            <Text style={styles.emptyTitle}>No requests found</Text>
            <Text style={styles.emptySubtitle}>
              Try selecting a different priority.
            </Text>
          </View>
        )}

        <View style={styles.noticeCard}>
          <Ionicons
            name="shield-checkmark-outline"
            size={21}
            color="#2878E5"
          />
          <Text style={styles.noticeText}>
            Official job assignments and availability will be managed by
            the university after backend integration.
          </Text>
        </View>

        <Text style={styles.footer}>REZARK CAMPUS</Text>
      </ScrollView>
    </SafeAreaView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  heading: {
    color: '#172943',
    fontSize: 26,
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
    borderRadius: 15,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewCard: {
    backgroundColor: '#173D70',
    borderRadius: 20,
    padding: 19,
  },
  overviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overviewLabel: {
    color: '#BBD2ED',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  overviewNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 7,
  },
  overviewCaption: {
    color: '#C5D6EA',
    fontSize: 10,
    marginTop: 3,
  },
  overviewIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#315781',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewDivider: {
    height: 1,
    backgroundColor: '#355985',
    marginVertical: 15,
  },
  overviewBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  overviewNote: {
    color: '#C5D6EA',
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 15,
    fontWeight: '800',
  },
  resultCount: {
    color: '#8995A6',
    fontSize: 10,
  },
  filterRow: {
    gap: 9,
    paddingBottom: 3,
  },
  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E9EDF3',
  },
  activeFilter: {
    backgroundColor: '#2878E5',
    borderColor: '#2878E5',
  },
  filterText: {
    color: '#718096',
    fontSize: 10,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 13,
  },
  listCaption: {
    color: '#8995A6',
    fontSize: 10,
  },
  jobList: {
    gap: 12,
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 17,
    padding: 15,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  jobIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    color: '#26364F',
    fontSize: 13,
    fontWeight: '800',
  },
  jobId: {
    color: '#9AA5B4',
    fontSize: 9,
    marginTop: 5,
    fontWeight: '600',
  },
  priorityBadge: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  urgentBadge: {
    backgroundColor: '#FCEAEA',
  },
  normalBadge: {
    backgroundColor: '#FFF4DF',
  },
  lowBadge: {
    backgroundColor: '#E9F7ED',
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  urgentText: {
    color: '#D34E4E',
  },
  normalText: {
    color: '#B17A20',
  },
  lowText: {
    color: '#32945B',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 15,
  },
  location: {
    color: '#738198',
    fontSize: 10,
    fontWeight: '600',
  },
  descriptionBox: {
    backgroundColor: '#F7F9FC',
    borderRadius: 11,
    padding: 12,
    marginTop: 13,
  },
  descriptionLabel: {
    color: '#9AA5B4',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  description: {
    color: '#526176',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5,
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
  },
  demoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D69B3B',
  },
  demoText: {
    color: '#9AA5B4',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 35,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
  },
  emptyTitle: {
    color: '#26364F',
    fontWeight: '800',
    marginTop: 12,
  },
  emptySubtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 5,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EAF2FF',
    padding: 14,
    borderRadius: 13,
    marginTop: 20,
  },
  noticeText: {
    flex: 1,
    color: '#526D91',
    fontSize: 10,
    lineHeight: 17,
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
