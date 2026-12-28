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

const students = [
  {
    id: 'STU-2026-101',
    name: 'Aarav Sharma',
    course: 'B.Tech CSE',
    year: '1st Year',
    hostel: 'Block A · Room 204',
    phone: '+91 98765 12340',
    status: 'Active',
  },
  {
    id: 'STU-2026-102',
    name: 'Rohan Verma',
    course: 'B.Tech AI & ML',
    year: '1st Year',
    hostel: 'Block B · Room 108',
    phone: '+91 98765 12341',
    status: 'Active',
  },
  {
    id: 'STU-2026-103',
    name: 'Priya Singh',
    course: 'BBA',
    year: '2nd Year',
    hostel: 'Block C · Room 312',
    phone: '+91 98765 12342',
    status: 'Active',
  },
  {
    id: 'STU-2026-104',
    name: 'Karan Patel',
    course: 'B.Tech Mechanical',
    year: '2nd Year',
    hostel: 'Block A · Room 115',
    phone: '+91 98765 12343',
    status: 'Active',
  },
  {
    id: 'STU-2026-105',
    name: 'Neha Gupta',
    course: 'B.Tech CSE',
    year: '3rd Year',
    hostel: 'Block D · Room 220',
    phone: '+91 98765 12344',
    status: 'Inactive',
  },
];

const filters = ['All', 'Active', 'Inactive'];

export default function AdminStudents() {
  
  const insets = useSafeAreaInsets();
const [selectedFilter, setSelectedFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesFilter =
        selectedFilter === 'All' ||
        student.status === selectedFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        student.name.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query) ||
        student.course.toLowerCase().includes(query) ||
        student.hostel.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [selectedFilter, search]);

  const showStudentDetails = (student: (typeof students)[number]) => {
    Alert.alert(
      student.name,
      `Student ID: ${student.id}\nCourse: ${student.course}\nYear: ${student.year}\nHostel: ${student.hostel}\nPhone: ${student.phone}\nStatus: ${student.status}`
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
          <Text style={styles.heading}>Students</Text>
          <Text style={styles.subtitle}>
            View and manage university student records.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="school-outline"
            size={25}
            color="#2878E5"
          />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>REGISTERED STUDENTS</Text>
          <Text style={styles.summaryValue}>2,450</Text>
          <Text style={styles.summaryCaption}>
            Across all academic departments
          </Text>
        </View>

        <View style={styles.summaryIcon}>
          <Ionicons
            name="people"
            size={30}
            color="#FFFFFF"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>2,380</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#D88A1B' }]}>
            70
          </Text>
          <Text style={styles.statLabel}>Inactive</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Student Directory</Text>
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
          placeholder="Search name, ID, course or hostel..."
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

      <View style={styles.filterRow}>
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
      </View>

      <Text style={styles.resultCount}>
        {filteredStudents.length} students found
      </Text>

      {filteredStudents.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name="school-outline"
            size={40}
            color="#AAB4C2"
          />
          <Text style={styles.emptyTitle}>
            No students found
          </Text>
          <Text style={styles.emptySubtitle}>
            Try another search or filter.
          </Text>
        </View>
      ) : (
        filteredStudents.map((student) => (
          <View key={student.id} style={styles.studentCard}>
            <View style={styles.studentTop}>
              <View style={styles.avatar}>
                <Ionicons
                  name="person"
                  size={22}
                  color="#2878E5"
                />
              </View>

              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>
                  {student.name}
                </Text>
                <Text style={styles.studentId}>
                  {student.id}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      student.status === 'Active'
                        ? '#E8F8F1'
                        : '#FFF4DF',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        student.status === 'Active'
                          ? '#159B68'
                          : '#D88A1B',
                    },
                  ]}
                >
                  {student.status}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Ionicons
                name="book-outline"
                size={15}
                color="#8995A6"
              />
              <Text style={styles.detailText}>
                {student.course} · {student.year}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="location-outline"
                size={15}
                color="#8995A6"
              />
              <Text style={styles.detailText}>
                {student.hostel}
              </Text>
            </View>

            <View style={styles.cardBottom}>
              <View style={styles.contactInfo}>
                <Ionicons
                  name="call-outline"
                  size={14}
                  color="#8995A6"
                />
                <Text style={styles.phoneText}>
                  {student.phone}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => showStudentDetails(student)}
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
        ))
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
  summaryCard: {
    backgroundColor: '#2878E5',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  summaryLabel: {
    color: '#DCEAFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryCaption: {
    color: '#E7F0FF',
    fontSize: 10,
    marginTop: 3,
  },
  summaryIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: '#5595EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 15,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#159B68',
  },
  statLabel: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 5,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    marginBottom: 13,
  },
  searchInput: {
    flex: 1,
    fontSize: 11,
    color: '#172B4D',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 15,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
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
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  studentTop: {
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
  studentInfo: {
    flex: 1,
    marginLeft: 11,
  },
  studentName: {
    fontSize: 13,
    color: '#172B4D',
    fontWeight: '800',
  },
  studentId: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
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
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  phoneText: {
    fontSize: 9,
    color: '#65748A',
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
