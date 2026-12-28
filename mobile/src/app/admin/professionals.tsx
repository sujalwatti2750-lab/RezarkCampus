import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    ScrollView,
  StatusBar,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const workers = [
  {
    id: 'PRO-101',
    name: 'Rahul Sharma',
    skill: 'Electrical Technician',
    department: 'Electrical Department',
    phone: '+91 98765 43210',
    status: 'Available',
    verified: true,
  },
  {
    id: 'PRO-102',
    name: 'Amit Verma',
    skill: 'Plumber',
    department: 'Maintenance Department',
    phone: '+91 98765 43211',
    status: 'Busy',
    verified: true,
  },
  {
    id: 'PRO-103',
    name: 'Sandeep Kumar',
    skill: 'AC Technician',
    department: 'Mechanical Department',
    phone: '+91 98765 43212',
    status: 'Available',
    verified: true,
  },
  {
    id: 'PRO-104',
    name: 'Vikas Singh',
    skill: 'Cleaning Staff',
    department: 'Housekeeping Department',
    phone: '+91 98765 43213',
    status: 'Pending Verification',
    verified: false,
  },
  {
    id: 'PRO-105',
    name: 'Manoj Patel',
    skill: 'General Maintenance',
    department: 'Maintenance Department',
    phone: '+91 98765 43214',
    status: 'Busy',
    verified: true,
  },
];

const filters = [
  'All',
  'Available',
  'Busy',
  'Pending Verification',
];

export default function AdminProfessionals() {
  
  const insets = useSafeAreaInsets();
const [selectedFilter, setSelectedFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredWorkers = useMemo(() => {
    return workers.filter((worker) => {
      const matchesFilter =
        selectedFilter === 'All' ||
        worker.status === selectedFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        worker.name.toLowerCase().includes(query) ||
        worker.skill.toLowerCase().includes(query) ||
        worker.department.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [selectedFilter, search]);

  const showWorkerDetails = (worker: (typeof workers)[number]) => {
    Alert.alert(
      worker.name,
      `ID: ${worker.id}\nSkill: ${worker.skill}\nDepartment: ${worker.department}\nPhone: ${worker.phone}\nAvailability: ${worker.status}\nVerified: ${worker.verified ? 'Yes' : 'Pending'}`
    );
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>ADMIN MANAGEMENT</Text>
          <Text style={styles.heading}>Professionals</Text>
          <Text style={styles.subtitle}>
            Manage university workers and their availability.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="people-outline"
            size={25}
            color="#2878E5"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>24</Text>
          <Text style={styles.statLabel}>Total Workers</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#159B68' }]}>
            16
          </Text>
          <Text style={styles.statLabel}>Available</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#D88A1B' }]}>
            6
          </Text>
          <Text style={styles.statLabel}>Busy</Text>
        </View>
      </View>

      <View style={styles.notice}>
        <Ionicons
          name="shield-checkmark-outline"
          size={19}
          color="#2878E5"
        />
        <Text style={styles.noticeText}>
          Worker verification and access are controlled by the university.
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Worker Directory</Text>
        <Text style={styles.demoLabel}>DEMO DATA</Text>
      </View>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={20}
          color="#8995A6"
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search name, skill or department..."
          placeholderTextColor="#AAB4C2"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons
              name="close-circle"
              size={19}
              color="#8995A6"
            />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {filters.map((filter) => {
          const active = selectedFilter === filter;

          return (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterButton,
                active && styles.activeFilter,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.activeFilterText,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.resultCount}>
        {filteredWorkers.length} professionals found
      </Text>

      {filteredWorkers.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name="people-outline"
            size={40}
            color="#AAB4C2"
          />
          <Text style={styles.emptyTitle}>No workers found</Text>
          <Text style={styles.emptySubtitle}>
            Try another search or filter.
          </Text>
        </View>
      ) : (
        filteredWorkers.map((worker) => {
          const pending = !worker.verified;
          const available = worker.status === 'Available';

          return (
            <View key={worker.id} style={styles.workerCard}>
              <View style={styles.workerTop}>
                <View style={styles.avatar}>
                  <Ionicons
                    name="person"
                    size={23}
                    color="#2878E5"
                  />
                </View>

                <View style={styles.workerInfo}>
                  <Text style={styles.workerName}>
                    {worker.name}
                  </Text>
                  <Text style={styles.workerId}>
                    {worker.id}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: pending
                        ? '#FFF4DF'
                        : available
                          ? '#E8F8F1'
                          : '#EAF2FF',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: pending
                          ? '#D88A1B'
                          : available
                            ? '#159B68'
                            : '#2878E5',
                      },
                    ]}
                  >
                    {worker.status}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Ionicons
                  name="construct-outline"
                  size={15}
                  color="#8995A6"
                />
                <Text style={styles.detailText}>
                  {worker.skill}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="business-outline"
                  size={15}
                  color="#8995A6"
                />
                <Text style={styles.detailText}>
                  {worker.department}
                </Text>
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.verification}>
                  <Ionicons
                    name={
                      worker.verified
                        ? 'checkmark-circle'
                        : 'alert-circle-outline'
                    }
                    size={15}
                    color={worker.verified ? '#159B68' : '#D88A1B'}
                  />
                  <Text
                    style={[
                      styles.verificationText,
                      {
                        color: worker.verified
                          ? '#159B68'
                          : '#D88A1B',
                      },
                    ]}
                  >
                    {worker.verified
                      ? 'Verified'
                      : 'Verification Pending'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => showWorkerDetails(worker)}
                >
                  <Text style={styles.viewButtonText}>
                    View Details
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color="#2878E5"
                  />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      <Text style={styles.footer}>
        University Service Management · Admin Panel
      </Text>
    </ScrollView>
    </>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  headerText: {
    flex: 1,
    paddingRight: 10,
  },
  eyebrow: {
    fontSize: 10,
    color: '#2878E5',
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  heading: {
    fontSize: 24,
    color: '#172B4D',
    fontWeight: '800',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 11,
    color: '#8995A6',
    marginTop: 5,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 13,
  },
  statNumber: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172B4D',
  },
  statLabel: {
    fontSize: 9,
    color: '#8995A6',
    marginTop: 5,
    fontWeight: '600',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF2FF',
    borderRadius: 12,
    padding: 13,
    gap: 9,
    marginBottom: 23,
  },
  noticeText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
    color: '#34577F',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B4D',
  },
  demoLabel: {
    fontSize: 9,
    color: '#D88A1B',
    fontWeight: '800',
    letterSpacing: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 48,
    gap: 9,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 11,
    color: '#172B4D',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
  },
  activeFilter: {
    backgroundColor: '#2878E5',
  },
  filterText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#65748A',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  resultCount: {
    fontSize: 10,
    color: '#8995A6',
    marginBottom: 12,
    fontWeight: '600',
  },
  workerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  workerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerInfo: {
    flex: 1,
    marginLeft: 11,
  },
  workerName: {
    fontSize: 13,
    color: '#172B4D',
    fontWeight: '800',
  },
  workerId: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    maxWidth: 115,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F2F6',
    marginVertical: 13,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 9,
  },
  detailText: {
    fontSize: 10,
    color: '#65748A',
    flex: 1,
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    paddingTop: 12,
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verification: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  verificationText: {
    fontSize: 9,
    fontWeight: '700',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
  },
  viewButtonText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2878E5',
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 30,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#8995A6',
    marginTop: 5,
  },
  footer: {
    textAlign: 'center',
    color: '#8995A6',
    fontSize: 10,
    marginTop: 18,
  },
});
