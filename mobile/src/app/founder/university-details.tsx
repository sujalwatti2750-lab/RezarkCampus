
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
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

type Member = {
  membership_id: string;
  user_id: string;
  membership_role: string;
  membership_status: string;
  full_name: string | null;
  profile_role: string | null;
  joined_at: string;
};

export default function UniversityDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [university, setUniversity] = useState<University | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) {
      Alert.alert('Error', 'University ID is missing.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const { data: founder, error: founderError } =
        await supabase.rpc('is_platform_founder');

      if (founderError) throw founderError;

      if (!founder) {
        throw new Error('Founder authorization required.');
      }

      const { data: universityData, error: universityError } =
        await supabase
          .from('universities')
          .select('id, name, slug, status, created_at')
          .eq('id', id)
          .single();

      if (universityError) throw universityError;

      const { data: memberData, error: memberError } =
        await supabase.rpc('get_university_members', {
          p_university_id: id,
        });

      if (memberError) throw memberError;

      setUniversity(universityData as University);
      setMembers((memberData ?? []) as Member[]);
    } catch (error: any) {
      console.error('University details error:', error);

      Alert.alert(
        'Unable to load details',
        error?.message ?? 'Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(loadDetails);
  }, [loadDetails]);

  const refresh = () => {
    setRefreshing(true);
    loadDetails();
  };

  const countRole = (role: string) =>
    members.filter(
      (member: Member) =>
        member.membership_role === role &&
        member.membership_status === 'active'
    ).length;

  const renderMember = ({ item }: { item: Member }) => {
    const role = item.membership_role.toLowerCase();

    const icon =
      role === 'admin'
        ? 'shield-checkmark-outline'
        : role === 'professional'
          ? 'construct-outline'
          : 'person-outline';

    return (
      <View style={styles.memberCard}>
        <View style={styles.memberIcon}>
          <Ionicons name={icon} size={21} color="#3157D5" />
        </View>

        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>
            {item.full_name?.trim() || 'Name not provided'}
          </Text>

          <Text style={styles.memberRole}>
            {item.membership_role} ·{' '}
            {item.profile_role ?? 'Profile role unavailable'}
          </Text>

          <Text style={styles.memberDate}>
            Joined {new Date(item.joined_at).toLocaleDateString()}
          </Text>
        </View>

        <View
          style={[
            styles.memberStatus,
            item.membership_status === 'active'
              ? styles.activeBadge
              : styles.otherBadge,
          ]}
        >
          <Text
            style={[
              styles.memberStatusText,
              item.membership_status === 'active'
                ? styles.activeText
                : styles.otherText,
            ]}
          >
            {item.membership_status.toUpperCase()}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#3157D5" />
        <Text style={styles.loadingText}>
          Loading university details...
        </Text>
      </View>
    );
  }

  if (!university) {
    return (
      <View style={styles.loading}>
        <Text style={styles.emptyTitle}>University not found</Text>
        <Text style={styles.loadingText}>
          The university record could not be loaded.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Ionicons name="business-outline" size={27} color="#3157D5" />
          <Text style={styles.eyebrow}>UNIVERSITY MANAGEMENT</Text>
        </View>

        <Text style={styles.heading}>{university.name}</Text>
        <Text style={styles.slug}>{university.slug}</Text>

        <View
          style={[
            styles.universityStatus,
            university.status === 'active'
              ? styles.activeBadge
              : styles.otherBadge,
          ]}
        >
          <Text
            style={[
              styles.universityStatusText,
              university.status === 'active'
                ? styles.activeText
                : styles.otherText,
            ]}
          >
            {university.status.toUpperCase()}
          </Text>
        </View>

        <Text style={styles.registered}>
          Registered {new Date(university.created_at).toLocaleDateString()}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Membership overview</Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="people-outline" size={22} color="#3157D5" />
          <Text style={styles.statNumber}>{members.length}</Text>
          <Text style={styles.statLabel}>Total members</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="school-outline" size={22} color="#16834B" />
          <Text style={styles.statNumber}>{countRole('student')}</Text>
          <Text style={styles.statLabel}>Students</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="construct-outline" size={22} color="#A66A13" />
          <Text style={styles.statNumber}>
            {countRole('professional')}
          </Text>
          <Text style={styles.statLabel}>Professionals</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons
            name="shield-checkmark-outline"
            size={22}
            color="#7650B5"
          />
          <Text style={styles.statNumber}>{countRole('admin')}</Text>
          <Text style={styles.statLabel}>Administrators</Text>
        </View>
      </View>

      <View style={styles.memberHeader}>
        <Text style={styles.sectionTitle}>University members</Text>
        <Text style={styles.memberCount}>{members.length} records</Text>
      </View>

      <FlatList
        data={members}
        keyExtractor={(item) => item.membership_id}
        renderItem={renderMember}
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
            <Ionicons name="people-outline" size={42} color="#9AA4B5" />
            <Text style={styles.emptyTitle}>No members found</Text>
            <Text style={styles.loadingText}>
              Membership records will appear here when users join this
              university.
            </Text>
          </View>
        }
      />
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
  loading: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  loadingText: {
    color: '#8992A2',
    fontSize: 12,
    marginTop: 9,
    textAlign: 'center',
    lineHeight: 18,
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    marginBottom: 23,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  eyebrow: {
    fontSize: 10,
    color: '#3157D5',
    fontWeight: '800',
    letterSpacing: 1,
  },
  heading: {
    color: '#172033',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 14,
  },
  slug: {
    color: '#8992A2',
    fontSize: 12,
    marginTop: 5,
  },
  universityStatus: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 14,
  },
  universityStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  registered: {
    color: '#8992A2',
    fontSize: 11,
    marginTop: 13,
  },
  activeBadge: {
    backgroundColor: '#E5F7ED',
  },
  otherBadge: {
    backgroundColor: '#FFF1DD',
  },
  activeText: {
    color: '#16834B',
  },
  otherText: {
    color: '#A66A13',
  },
  sectionTitle: {
    color: '#172033',
    fontSize: 17,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 13,
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
  },
  statNumber: {
    fontSize: 25,
    fontWeight: '800',
    color: '#172033',
    marginTop: 9,
  },
  statLabel: {
    color: '#8992A2',
    fontSize: 11,
    marginTop: 3,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  memberCount: {
    color: '#8992A2',
    fontSize: 11,
  },
  list: {
    paddingBottom: 35,
    flexGrow: 1,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 13,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  memberIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EDF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    color: '#172033',
    fontSize: 13,
    fontWeight: '800',
  },
  memberRole: {
    color: '#667085',
    fontSize: 11,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  memberDate: {
    color: '#8992A2',
    fontSize: 10,
    marginTop: 4,
  },
  memberStatus: {
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  memberStatusText: {
    fontSize: 9,
    fontWeight: '800',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 35,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    color: '#172033',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 12,
  },
});
