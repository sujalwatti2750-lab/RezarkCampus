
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

type JobStatus = 'Assigned' | 'In Progress' | 'Completed';

type ActiveJob = {
  id: string;
  title: string;
  location: string;
  description: string;
  student: string;
  status: JobStatus;
};

const demoJobs: ActiveJob[] = [
  {
    id: 'RZK-2026-103',
    title: 'Plumbing service',
    location: 'Block C · Room 112',
    description: 'Water leakage near the bathroom washbasin.',
    student: 'Student #STU204',
    status: 'In Progress',
  },
  {
    id: 'RZK-2026-101',
    title: 'Electrical repair',
    location: 'Block A · Room 204',
    description: 'Ceiling fan inspection and repair.',
    student: 'Student #STU187',
    status: 'Assigned',
  },
  {
    id: 'RZK-2026-099',
    title: 'Room cleaning',
    location: 'Block B · Room 305',
    description: 'Basic room cleaning and dust removal.',
    student: 'Student #STU156',
    status: 'Completed',
  },
];

const filters = ['All', 'Assigned', 'In Progress', 'Completed'] as const;

export default function ActiveJobsScreen() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');

  const filteredJobs = useMemo(
    () =>
      demoJobs.filter(
        (job) => filter === 'All' || job.status === filter
      ),
    [filter]
  );

  const counts = {
    all: demoJobs.length,
    assigned: demoJobs.filter((job) => job.status === 'Assigned').length,
    progress: demoJobs.filter((job) => job.status === 'In Progress').length,
    completed: demoJobs.filter((job) => job.status === 'Completed').length,
  };

  const getStatusStyle = (status: JobStatus) => {
    switch (status) {
      case 'Assigned':
        return {
          backgroundColor: '#EAF2FF',
          color: '#2878E5',
          icon: 'clipboard-outline' as const,
        };
      case 'In Progress':
        return {
          backgroundColor: '#FFF3E5',
          color: '#C47C16',
          icon: 'time-outline' as const,
        };
      default:
        return {
          backgroundColor: '#E8F7ED',
          color: '#32945B',
          icon: 'checkmark-circle-outline' as const,
        };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>REZARK CAMPUS</Text>
            <Text style={styles.heading}>Active jobs</Text>
            <Text style={styles.subtitle}>
              Your assigned campus service work
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="briefcase-outline" size={23} color="#216BD0" />
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryLabel}>TOTAL SERVICE JOBS</Text>
              <Text style={styles.summaryNumber}>{counts.all}</Text>
              <Text style={styles.summaryCaption}>
                Overview of your demo assignments
              </Text>
            </View>

            <View style={styles.summaryIcon}>
              <Ionicons name="clipboard-outline" size={27} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryStats}>
            <View>
              <Text style={styles.statNumber}>{counts.assigned}</Text>
              <Text style={styles.statLabel}>Assigned</Text>
            </View>
            <View>
              <Text style={styles.statNumber}>{counts.progress}</Text>
              <Text style={styles.statLabel}>In progress</Text>
            </View>
            <View>
              <Text style={styles.statNumber}>{counts.completed}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Job overview</Text>
          <Text style={styles.sectionCaption}>FILTER BY STATUS</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        >
          {filters.map((item) => (
            <TouchableOpacity
              key={item}
              activeOpacity={0.8}
              onPress={() => setFilter(item)}
              style={[
                styles.filterChip,
                filter === item && styles.activeFilterChip,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Service assignments</Text>
          <Text style={styles.countText}>
            {filteredJobs.length} found
          </Text>
        </View>

        {filteredJobs.length > 0 ? (
          filteredJobs.map((job) => {
            const status = getStatusStyle(job.status);

            return (
              <View key={job.id} style={styles.jobCard}>
                <View style={styles.jobTop}>
                  <View style={styles.jobIcon}>
                    <Ionicons
                      name="construct-outline"
                      size={23}
                      color="#216BD0"
                    />
                  </View>

                  <View style={styles.jobInfo}>
                    <Text style={styles.jobTitle}>{job.title}</Text>
                    <Text style={styles.jobId}>{job.id}</Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: status.backgroundColor },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: status.color }]}>
                      {job.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.description}>{job.description}</Text>

                <View style={styles.detailRow}>
                  <Ionicons
                    name="person-outline"
                    size={16}
                    color="#8A97A8"
                  />
                  <Text style={styles.detailText}>{job.student}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color="#8A97A8"
                  />
                  <Text style={styles.detailText}>{job.location}</Text>
                </View>

                <View style={styles.jobFooter}>
                  <View
                    style={[
                      styles.statusIcon,
                      { backgroundColor: status.backgroundColor },
                    ]}
                  >
                    <Ionicons
                      name={status.icon}
                      size={16}
                      color={status.color}
                    />
                  </View>
                  <Text style={styles.footerStatus}>
                    {job.status === 'Assigned'
                      ? 'Awaiting work commencement'
                      : job.status === 'In Progress'
                        ? 'Service currently in progress'
                        : 'Service marked as completed'}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Ionicons
              name="file-tray-outline"
              size={38}
              color="#9AA8BA"
            />
            <Text style={styles.emptyTitle}>No jobs found</Text>
            <Text style={styles.emptySubtitle}>
              There are no jobs under this status.
            </Text>
          </View>
        )}

        <View style={styles.noticeCard}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color="#2878E5"
          />
          <Text style={styles.noticeText}>
            These are sample assignments for demonstration. Actual job
            assignments and status updates will be managed by the university
            after backend integration.
          </Text>
        </View>

        <Text style={styles.footer}>POWERED BY REZARK CAMPUS</Text>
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
  headerText: {
    flex: 1,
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
    fontSize: 12,
    marginTop: 6,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: '#216BD0',
    borderRadius: 20,
    padding: 19,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#D8E8FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryCaption: {
    color: '#E0EDFF',
    fontSize: 10,
    marginTop: 3,
  },
  summaryIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#FFFFFF30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#FFFFFF35',
    marginVertical: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#D8E8FF',
    fontSize: 10,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#17253C',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCaption: {
    color: '#9AA6B5',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  filterList: {
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
  },
  activeFilterChip: {
    backgroundColor: '#216BD0',
    borderColor: '#216BD0',
  },
  filterText: {
    color: '#64738A',
    fontSize: 11,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 23,
    marginBottom: 13,
  },
  countText: {
    color: '#8995A6',
    fontSize: 11,
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 17,
    padding: 15,
    marginBottom: 13,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  jobIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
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
    color: '#A0ABBA',
    fontSize: 9,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  description: {
    color: '#66758A',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 15,
    marginBottom: 9,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  detailText: {
    color: '#7C899B',
    fontSize: 10,
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: '#EDF0F5',
    marginTop: 15,
    paddingTop: 13,
  },
  statusIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerStatus: {
    color: '#66758A',
    fontSize: 10,
    fontWeight: '600',
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
  },
  emptyTitle: {
    color: '#26364F',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 12,
  },
  emptySubtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 6,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EAF2FF',
    padding: 14,
    borderRadius: 13,
    marginTop: 10,
  },
  noticeText: {
    flex: 1,
    color: '#536984',
    fontSize: 10,
    lineHeight: 17,
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 27,
  },
});
