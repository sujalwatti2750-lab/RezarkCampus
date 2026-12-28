import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    ScrollView,
  StatusBar,
    Alert,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const initialServices = [
  {
    id: 'SRV-01',
    name: 'Electrical Repair',
    department: 'Electrical Department',
    description: 'Electrical faults, switches, lights and wiring.',
    icon: 'flash-outline' as const,
    active: true,
  },
  {
    id: 'SRV-02',
    name: 'Plumbing',
    department: 'Maintenance Department',
    description: 'Water leakage, taps and plumbing repairs.',
    icon: 'water-outline' as const,
    active: true,
  },
  {
    id: 'SRV-03',
    name: 'AC Maintenance',
    department: 'Mechanical Department',
    description: 'AC servicing and cooling-related issues.',
    icon: 'snow-outline' as const,
    active: true,
  },
  {
    id: 'SRV-04',
    name: 'Room Cleaning',
    department: 'Housekeeping Department',
    description: 'Hostel room and common-area cleaning.',
    icon: 'sparkles-outline' as const,
    active: true,
  },
  {
    id: 'SRV-05',
    name: 'Appliance Repair',
    department: 'Electrical Department',
    description: 'Repair of permitted electrical appliances.',
    icon: 'hardware-chip-outline' as const,
    active: false,
  },
  {
    id: 'SRV-06',
    name: 'General Maintenance',
    department: 'Maintenance Department',
    description: 'General hostel and campus maintenance.',
    icon: 'construct-outline' as const,
    active: true,
  },
];

export default function AdminServices() {
  
  const insets = useSafeAreaInsets();
const [services, setServices] = useState(initialServices);
  const [selectedFilter, setSelectedFilter] = useState('All');

  const activeCount = services.filter((item) => item.active).length;

  const filteredServices = services.filter((item) => {
    if (selectedFilter === 'Active') return item.active;
    if (selectedFilter === 'Inactive') return !item.active;
    return true;
  });

  const toggleService = (id: string) => {
    setServices((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, active: !item.active }
          : item
      )
    );
  };

  const showAddServiceMessage = () => {
    Alert.alert(
      'Add Service',
      'This is a demo screen. The service creation form and university approval workflow will be implemented during backend integration.'
    );
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>ADMIN MANAGEMENT</Text>
          <Text style={styles.heading}>Services</Text>
          <Text style={styles.subtitle}>
            Manage services offered across the university.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="construct-outline"
            size={25}
            color="#2878E5"
          />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>SERVICE CATEGORIES</Text>
          <Text style={styles.summaryValue}>{services.length}</Text>
          <Text style={styles.summaryCaption}>
            Available in the service directory
          </Text>
        </View>

        <View style={styles.summaryIcon}>
          <Ionicons
            name="grid-outline"
            size={30}
            color="#FFFFFF"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statTop}>
            <View style={[styles.statDot, { backgroundColor: '#159B68' }]} />
            <Text style={styles.statLabel}>Active Services</Text>
          </View>
          <Text style={[styles.statNumber, { color: '#159B68' }]}>
            {activeCount}
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statTop}>
            <View style={[styles.statDot, { backgroundColor: '#D88A1B' }]} />
            <Text style={styles.statLabel}>Inactive Services</Text>
          </View>
          <Text style={[styles.statNumber, { color: '#D88A1B' }]}>
            {services.length - activeCount}
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Service Directory</Text>
        <Text style={styles.demoLabel}>DEMO DATA</Text>
      </View>

      <View style={styles.filterRow}>
        {['All', 'Active', 'Inactive'].map((filter) => {
          const selected = selectedFilter === filter;

          return (
            <TouchableOpacity
              key={filter}
              onPress={() => setSelectedFilter(filter)}
              style={[
                styles.filterButton,
                selected && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.activeFilterText,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {filteredServices.map((service) => (
        <View key={service.id} style={styles.serviceCard}>
          <View style={styles.serviceTop}>
            <View style={styles.serviceIcon}>
              <Ionicons
                name={service.icon}
                size={23}
                color="#2878E5"
              />
            </View>

            <View style={styles.serviceInfo}>
              <Text style={styles.serviceName}>
                {service.name}
              </Text>
              <Text style={styles.serviceId}>{service.id}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: service.active
                    ? '#E8F8F1'
                    : '#FFF4DF',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: service.active
                      ? '#159B68'
                      : '#D88A1B',
                  },
                ]}
              >
                {service.active ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          <Text style={styles.description}>
            {service.description}
          </Text>

          <View style={styles.departmentRow}>
            <Ionicons
              name="business-outline"
              size={15}
              color="#8995A6"
            />
            <Text style={styles.departmentText}>
              {service.department}
            </Text>
          </View>

          <View style={styles.cardBottom}>
            <Text style={styles.toggleLabel}>
              {service.active ? 'Service enabled' : 'Service disabled'}
            </Text>

            <Switch
              value={service.active}
              onValueChange={() => toggleService(service.id)}
              trackColor={{
                false: '#D6DCE5',
                true: '#A9CDFB',
              }}
              thumbColor={service.active ? '#2878E5' : '#F4F4F4'}
            />
          </View>
        </View>
      ))}

      <TouchableOpacity
        style={styles.addButton}
        activeOpacity={0.8}
        onPress={showAddServiceMessage}
      >
        <Ionicons
          name="add-circle-outline"
          size={21}
          color="#FFFFFF"
        />
        <Text style={styles.addButtonText}>Add New Service</Text>
      </TouchableOpacity>

      <View style={styles.notice}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color="#2878E5"
        />
        <Text style={styles.noticeText}>
          Disabling a service hides it from new student requests. Existing requests will need to be handled separately.
        </Text>
      </View>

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
    justifyContent: 'space-between',
    alignItems: 'center',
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
    justifyContent: 'space-between',
    alignItems: 'center',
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
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#8995A6',
    fontWeight: '600',
  },
  statNumber: {
    fontSize: 23,
    fontWeight: '800',
    marginTop: 9,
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
  serviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 11,
  },
  serviceName: {
    fontSize: 13,
    color: '#172B4D',
    fontWeight: '800',
  },
  serviceId: {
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
  description: {
    fontSize: 11,
    lineHeight: 17,
    color: '#65748A',
    marginTop: 14,
  },
  departmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },
  departmentText: {
    fontSize: 10,
    color: '#65748A',
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    marginTop: 13,
    paddingTop: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 10,
    color: '#65748A',
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: '#2878E5',
    borderRadius: 13,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    marginTop: 5,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  notice: {
    backgroundColor: '#EAF2FF',
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 16,
  },
  noticeText: {
    flex: 1,
    fontSize: 10,
    color: '#34577F',
    lineHeight: 16,
  },
  footer: {
    textAlign: 'center',
    color: '#8995A6',
    fontSize: 10,
    marginTop: 18,
  },
});
