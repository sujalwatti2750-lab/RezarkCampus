
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const initialRequests = [
  {
    id: 'REQ-1028',
    title: 'Electrical Repair',
    student: 'Aarav Sharma',
    location: 'Hostel Block A · Room 204',
    priority: 'Urgent',
    status: 'Pending',
    date: 'Today, 10:30 AM',
  },
  {
    id: 'REQ-1027',
    title: 'Water Leakage',
    student: 'Rohan Verma',
    location: 'Hostel Block B · Room 108',
    priority: 'Normal',
    status: 'Assigned',
    date: 'Today, 09:15 AM',
  },
  {
    id: 'REQ-1026',
    title: 'Room Cleaning',
    student: 'Priya Singh',
    location: 'Hostel Block C · Room 312',
    priority: 'Low',
    status: 'Completed',
    date: 'Yesterday, 04:20 PM',
  },
  {
    id: 'REQ-1025',
    title: 'AC Maintenance',
    student: 'Karan Patel',
    location: 'Academic Block · Room 105',
    priority: 'Normal',
    status: 'Pending',
    date: 'Yesterday, 02:10 PM',
  },
  {
    id: 'REQ-1024',
    title: 'Plumbing Repair',
    student: 'Neha Gupta',
    location: 'Hostel Block A · Room 115',
    priority: 'Urgent',
    status: 'Assigned',
    date: 'Yesterday, 11:45 AM',
  },
];

const filters = ['All', 'Pending', 'Assigned', 'Completed'];

export default function AdminRequests() {
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filteredRequests =
    selectedFilter === 'All'
      ? initialRequests
      : initialRequests.filter(
          (request) => request.status === selectedFilter
        );

  const getStatusColor = (status: string) => {
    if (status === 'Pending') return '#D88A1B';
    if (status === 'Assigned') return '#2878E5';
    return '#159B68';
  };

  const getStatusBackground = (status: string) => {
    if (status === 'Pending') return '#FFF4DF';
    if (status === 'Assigned') return '#EAF2FF';
    return '#E8F8F1';
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ADMIN MANAGEMENT</Text>
          <Text style={styles.heading}>Service Requests</Text>
          <Text style={styles.subtitle}>
            Review and monitor campus service requests.
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons
            name="document-text-outline"
            size={24}
            color="#2878E5"
          />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>TOTAL REQUESTS</Text>
          <Text style={styles.summaryValue}>128</Text>
          <Text style={styles.summaryCaption}>
            University service requests
          </Text>
        </View>
        <View style={styles.summaryIcon}>
          <Ionicons
            name="clipboard-outline"
            size={32}
            color="#FFFFFF"
          />
        </View>
      </View>

      <View style={styles.filterSection}>
        <Text style={styles.sectionTitle}>Request List</Text>
        <Text style={styles.demoLabel}>DEMO DATA</Text>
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

      {filteredRequests.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name="file-tray-outline"
            size={40}
            color="#AAB4C2"
          />
          <Text style={styles.emptyTitle}>No requests found</Text>
          <Text style={styles.emptySubtitle}>
            There are no requests in this category.
          </Text>
        </View>
      ) : (
        filteredRequests.map((request) => {
          const statusColor = getStatusColor(request.status);
          const statusBackground = getStatusBackground(
            request.status
          );

          return (
            <View key={request.id} style={styles.requestCard}>
              <View style={styles.cardTop}>
                <View style={styles.serviceIcon}>
                  <Ionicons
                    name="construct-outline"
                    size={22}
                    color="#2878E5"
                  />
                </View>

                <View style={styles.requestInfo}>
                  <Text style={styles.requestTitle}>
                    {request.title}
                  </Text>
                  <Text style={styles.requestId}>
                    {request.id}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: statusBackground },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: statusColor },
                    ]}
                  >
                    {request.status}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Ionicons
                  name="person-outline"
                  size={15}
                  color="#8995A6"
                />
                <Text style={styles.detailText}>
                  {request.student}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="location-outline"
                  size={15}
                  color="#8995A6"
                />
                <Text style={styles.detailText}>
                  {request.location}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color="#8995A6"
                />
                <Text style={styles.detailText}>
                  {request.date}
                </Text>
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.priorityRow}>
                  <View
                    style={[
                      styles.priorityDot,
                      {
                        backgroundColor:
                          request.priority === 'Urgent'
                            ? '#E34E4E'
                            : request.priority === 'Normal'
                              ? '#E99A25'
                              : '#159B68',
                      },
                    ]}
                  />
                  <Text style={styles.priorityText}>
                    {request.priority} Priority
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.reviewButton}
                  onPress={() =>
                    Alert.alert(
                      request.id,
                      'Demo request details. Assignment controls will be added in the next stage.'
                    )
                  }
                >
                  <Text style={styles.reviewText}>Review</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={15}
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
    letterSpacing: 1.4,
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172B4D',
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
    marginBottom: 25,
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
    fontSize: 11,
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
  filterSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B4D',
  },
  demoLabel: {
    color: '#D88A1B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 16,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 10,
  },
  activeFilter: {
    backgroundColor: '#2878E5',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#65748A',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestInfo: {
    flex: 1,
    marginLeft: 11,
  },
  requestTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172B4D',
  },
  requestId: {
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
    fontSize: 11,
    color: '#65748A',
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
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 10,
    color: '#65748A',
    fontWeight: '600',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  reviewText: {
    fontSize: 11,
    color: '#2878E5',
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 16,
    marginTop: 5,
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
