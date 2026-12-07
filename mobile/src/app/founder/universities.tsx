
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

type University = {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended' | 'inactive';
  created_at: string;
};

const statusOptions = [
  { label: 'Activate', value: 'active' },
  { label: 'Suspend', value: 'suspended' },
  { label: 'Deactivate', value: 'inactive' },
] as const;

export default function UniversitiesScreen() {
  const router = useRouter();

  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [universityName, setUniversityName] = useState('');
  const [universitySlug, setUniversitySlug] = useState('');

  const loadUniversities = useCallback(async () => {
    try {
      const { data: founder, error: founderError } =
        await supabase.rpc('is_platform_founder');

      if (founderError) throw founderError;

      if (!founder) {
        throw new Error('Founder authorization required.');
      }

      const { data, error } = await supabase
        .from('universities')
        .select('id, name, slug, status, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setUniversities((data ?? []) as University[]);
    } catch (error: any) {
      Alert.alert(
        'Unable to load universities',
        error?.message ?? 'Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadUniversities();
    }, [loadUniversities])
  );

  const refresh = () => {
    setRefreshing(true);
    loadUniversities();
  };

  // Open the selected university details screen.
  const openUniversityDetails = (university: University) => {
    console.log('OPENING UNIVERSITY DETAILS:', university.id);

    router.push({
      pathname: '/founder/university-details',
      params: { id: university.id },
    });
  };

  const registerUniversity = async () => {
    const name = universityName.trim();
    const slug = universitySlug
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-');

    if (name.length < 2) {
      Alert.alert('Invalid name', 'Enter a university name.');
      return;
    }

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      Alert.alert(
        'Invalid slug',
        'Use lowercase letters, numbers and hyphens only.'
      );
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase.rpc('create_university', {
        p_name: name,
        p_slug: slug,
      });

      if (error) throw error;

      setModalVisible(false);
      setUniversityName('');
      setUniversitySlug('');

      Alert.alert('University registered', `${name} has been registered.`);
      await loadUniversities();
    } catch (error: any) {
      Alert.alert(
        'Registration failed',
        error?.message ?? 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Manage remains exclusively for changing university status.
  const changeStatus = (university: University) => {
    const actions = statusOptions.map((option) => ({
      text: option.label,
      onPress: async () => {
        if (university.status === option.value) return;

        try {
          const { error } = await supabase.rpc(
            'set_university_status',
            {
              p_university_id: university.id,
              p_status: option.value,
            }
          );

          if (error) throw error;

          await loadUniversities();

          Alert.alert(
            'Status updated',
            `${university.name} is now ${option.value}.`
          );
        } catch (error: any) {
          Alert.alert(
            'Update failed',
            error?.message ?? 'Unable to update status.'
          );
        }
      },
    }));

    Alert.alert(
      'Manage university',
      `Change status for ${university.name}`,
      [...actions, { text: 'Cancel', style: 'cancel' }]
    );
  };

  const renderUniversity = ({ item }: { item: University }) => {
    const active = item.status === 'active';

    return (
      <View style={styles.card}>
        <Pressable
          style={styles.cardTop}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            console.log('UNIVERSITY CARD PRESSED:', item.id);
            openUniversityDetails(item);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Open details for ${item.name}`}
        >
          <View style={styles.universityIcon}>
            <Ionicons
              name="business-outline"
              size={23}
              color="#3157D5"
            />
          </View>

          <View style={styles.universityInfo}>
            <Text style={styles.universityName}>{item.name}</Text>
            <Text style={styles.slug}>{item.slug}</Text>
            <Text style={styles.tapHint}>Tap to view details</Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              active ? styles.activeBadge : styles.otherBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                active ? styles.activeText : styles.otherText,
              ]}
            >
              {item.status.toUpperCase()}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color="#8992A2"
          />
        </Pressable>

        <View style={styles.cardFooter}>
          <Text style={styles.date}>
            Registered {new Date(item.created_at).toLocaleDateString()}
          </Text>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => changeStatus(item)}
            accessibilityRole="button"
            accessibilityLabel={`Manage status for ${item.name}`}
          >
            <Text style={styles.manageText}>Manage</Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color="#3157D5"
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#172033" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>Universities</Text>
          <Text style={styles.subtitle}>
            Manage universities registered on Rezark Campus
          </Text>
        </View>
      </View>

      <View style={styles.summary}>
        <View>
          <Text style={styles.summaryLabel}>Registered universities</Text>
          <Text style={styles.summaryNumber}>{universities.length}</Text>
        </View>
        <Ionicons name="school-outline" size={34} color="#3157D5" />
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={21} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Register university</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>All universities</Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#3157D5"
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={universities}
          keyExtractor={(item) => item.id}
          renderItem={renderUniversity}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor="#3157D5"
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="business-outline"
                size={42}
                color="#9AA4B5"
              />
              <Text style={styles.emptyTitle}>No universities found</Text>
              <Text style={styles.emptyText}>
                Register a university to get started.
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Register university</Text>
            <Text style={styles.modalSubtitle}>
              Create a new university on Rezark Campus.
            </Text>

            <Text style={styles.inputLabel}>University name</Text>
            <TextInput
              style={styles.input}
              placeholder="Example: CGC University"
              value={universityName}
              onChangeText={setUniversityName}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>University slug</Text>
            <TextInput
              style={styles.input}
              placeholder="example-university"
              value={universitySlug}
              onChangeText={setUniversitySlug}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.helper}>
              Slug must be unique and use lowercase letters, numbers and hyphens.
            </Text>

            <TouchableOpacity
              style={styles.addButton}
              onPress={registerUniversity}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.addButtonText}>
                  Register university
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setModalVisible(false)}
              disabled={saving}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    paddingTop: 55,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172033',
  },
  subtitle: {
    fontSize: 12,
    color: '#7B8495',
    marginTop: 4,
  },
  summary: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryLabel: {
    color: '#7B8495',
    fontSize: 13,
  },
  summaryNumber: {
    color: '#172033',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 5,
  },
  addButton: {
    backgroundColor: '#3157D5',
    borderRadius: 13,
    minHeight: 49,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    color: '#172033',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
  },
  list: {
    paddingBottom: 35,
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    width: '100%',
  },
  universityIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EDF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  universityInfo: {
    flex: 1,
  },
  universityName: {
    color: '#172033',
    fontSize: 15,
    fontWeight: '800',
  },
  slug: {
    color: '#8992A2',
    fontSize: 12,
    marginTop: 4,
  },
  tapHint: {
    color: '#3157D5',
    fontSize: 10,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  activeBadge: {
    backgroundColor: '#E5F7ED',
  },
  otherBadge: {
    backgroundColor: '#FFF1DD',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  activeText: {
    color: '#16834B',
  },
  otherText: {
    color: '#A66A13',
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    marginTop: 15,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  date: {
    color: '#8992A2',
    fontSize: 11,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    padding: 6,
  },
  manageText: {
    color: '#3157D5',
    fontWeight: '700',
    fontSize: 12,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 55,
  },
  emptyTitle: {
    color: '#172033',
    fontWeight: '800',
    fontSize: 16,
    marginTop: 12,
  },
  emptyText: {
    color: '#8992A2',
    fontSize: 12,
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,20,38,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#172033',
  },
  modalSubtitle: {
    color: '#7B8495',
    fontSize: 12,
    marginTop: 6,
    marginBottom: 22,
  },
  inputLabel: {
    color: '#344054',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E3E7EF',
    borderRadius: 11,
    paddingHorizontal: 13,
    height: 48,
    color: '#172033',
    marginBottom: 16,
  },
  helper: {
    color: '#8992A2',
    fontSize: 11,
    marginTop: -7,
    marginBottom: 18,
  },
  cancelButton: {
    alignItems: 'center',
    padding: 12,
  },
  cancelText: {
    color: '#667085',
    fontWeight: '700',
  },
});
