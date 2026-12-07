
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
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
};

type AdminRecord = {
  record_type: string;
  record_id: string;
  user_id: string | null;
  email: string | null;
  full_name: string | null;
  record_status: string;
  expires_at: string | null;
  created_at: string;
};

export default function FounderAdminsScreen() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] =
    useState<University | null>(null);
  const [records, setRecords] = useState<AdminRecord[]>([]);
  const [email, setEmail] = useState('');
  const [deliveryMethod, setDeliveryMethod] =
    useState<'code' | 'email'>('code');
  const [invitationToken, setInvitationToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [copied, setCopied] = useState(false);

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
        .select('id, name')
        .order('name');

      if (error) throw error;

      const list = (data ?? []) as University[];
      setUniversities(list);

      if (list.length > 0) {
        setSelectedUniversity((current) =>
          list.find((item) => item.id === current?.id) ?? list[0]
        );
      } else {
        setSelectedUniversity(null);
        setRecords([]);
      }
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

  const loadRecords = useCallback(async () => {
    if (!selectedUniversity) {
      setRecords([]);
      return;
    }

    try {
      const { data, error } = await supabase.rpc(
        'get_university_admin_overview',
        {
          p_university_id: selectedUniversity.id,
        }
      );

      if (error) throw error;
      setRecords((data ?? []) as AdminRecord[]);
    } catch (error: any) {
      Alert.alert(
        'Unable to load administrators',
        error?.message ?? 'Please try again.'
      );
    }
  }, [selectedUniversity]);

  useFocusEffect(
    useCallback(() => {
      loadUniversities();
    }, [loadUniversities])
  );

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [loadRecords])
  );

  const refresh = async () => {
    setRefreshing(true);
    await loadUniversities();
    await loadRecords();
    setRefreshing(false);
  };

  const createInvitation = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert('Invalid email', 'Enter a valid administrator email.');
      return;
    }

    if (!selectedUniversity) {
      Alert.alert('Select a university', 'Choose a university first.');
      return;
    }

    setSaving(true);
    setInvitationToken('');
    setCopied(false);

    try {
      const { data, error } = await supabase.rpc(
        'create_admin_invitation',
        {
          p_university_id: selectedUniversity.id,
          p_email: cleanEmail,
          p_delivery_method: deliveryMethod,
        }
      );

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result?.invitation_token) {
        console.error('Invitation RPC response:', data);
        throw new Error(
          'Invitation token missing from database response.'
        );
      }

      setInvitationToken(result.invitation_token);
      setEmail('');

      await loadRecords();
    } catch (error: any) {
      console.error('Invitation creation error:', error);

      Alert.alert(
        'Invitation failed',
        error?.message ?? 'Unable to create invitation.'
      );
    } finally {
      setSaving(false);
    }
  };

  const copyInvitationToken = async () => {
    if (!invitationToken) {
      Alert.alert('No token', 'Create an invitation first.');
      return;
    }

    try {
      await Clipboard.setStringAsync(invitationToken);
      setCopied(true);

      Alert.alert(
        'Token copied',
        'The complete invitation token has been copied. Paste it somewhere secure.'
      );
    } catch (error: any) {
      Alert.alert(
        'Copy failed',
        error?.message ?? 'Unable to copy the invitation token.'
      );
    }
  };

  const revokeInvitation = (record: AdminRecord) => {
    Alert.alert(
      'Revoke invitation?',
      `Revoke the pending invitation for ${record.email ?? 'this user'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.rpc(
                'revoke_admin_invitation',
                {
                  p_invitation_id: record.record_id,
                }
              );

              if (error) throw error;

              await loadRecords();

              Alert.alert(
                'Invitation revoked',
                'The invitation is no longer redeemable.'
              );
            } catch (error: any) {
              Alert.alert(
                'Revoke failed',
                error?.message ?? 'Unable to revoke invitation.'
              );
            }
          },
        },
      ]
    );
  };

  const renderRecord = ({ item }: { item: AdminRecord }) => {
    const isInvitation = item.record_type === 'invitation';
    const isActive =
      item.record_status === 'active' ||
      item.record_status === 'redeemed';

    return (
      <View style={styles.recordCard}>
        <View style={styles.recordIcon}>
          <Ionicons
            name={
              isInvitation
                ? 'mail-outline'
                : 'shield-checkmark-outline'
            }
            size={22}
            color="#3157D5"
          />
        </View>

        <View style={styles.recordInfo}>
          <Text style={styles.recordName}>
            {item.full_name || item.email || 'Administrator'}
          </Text>

          <Text style={styles.recordMeta}>
            {isInvitation ? 'Invitation' : 'Admin membership'}
          </Text>

          <Text style={styles.recordMeta}>
            {item.email || 'Email unavailable'}
          </Text>

          {item.expires_at && (
            <Text style={styles.recordMeta}>
              Expires {new Date(item.expires_at).toLocaleString()}
            </Text>
          )}
        </View>

        <View style={styles.recordActions}>
          <Text
            style={[
              styles.status,
              isActive ? styles.activeStatus : styles.pendingStatus,
            ]}
          >
            {item.record_status.toUpperCase()}
          </Text>

          {isInvitation && item.record_status === 'pending' && (
            <TouchableOpacity
              onPress={() => revokeInvitation(item)}
              style={styles.revokeButton}
            >
              <Text style={styles.revokeText}>Revoke</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3157D5" />
        <Text style={styles.helper}>Loading admin management...</Text>
      </View>
    );
  }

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
          <Text style={styles.heading}>Administrators</Text>
          <Text style={styles.subtitle}>
            University admin appointments
          </Text>
        </View>
      </View>

      <Text style={styles.label}>Select university</Text>

      <View style={styles.universityList}>
        {universities.map((university) => (
          <TouchableOpacity
            key={university.id}
            style={[
              styles.universityChip,
              selectedUniversity?.id === university.id &&
                styles.selectedChip,
            ]}
            onPress={() => setSelectedUniversity(university)}
          >
            <Text
              style={[
                styles.chipText,
                selectedUniversity?.id === university.id &&
                  styles.selectedChipText,
              ]}
            >
              {university.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.inviteButton}
        onPress={() => {
          setInvitationToken('');
          setCopied(false);
          setModalVisible(true);
        }}
        disabled={!selectedUniversity}
      >
        <Ionicons
          name="person-add-outline"
          size={20}
          color="#FFFFFF"
        />
        <Text style={styles.inviteButtonText}>
          Appoint administrator
        </Text>
      </TouchableOpacity>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Admin records</Text>
        <Text style={styles.count}>{records.length} records</Text>
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) =>
          `${item.record_type}-${item.record_id}`
        }
        renderItem={renderRecord}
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
              name="shield-outline"
              size={40}
              color="#9AA4B5"
            />
            <Text style={styles.emptyTitle}>No admin records</Text>
            <Text style={styles.helper}>
              Invitations and administrator memberships will appear here.
            </Text>
          </View>
        }
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) setModalVisible(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Appoint administrator
            </Text>

            <Text style={styles.helper}>
              University: {selectedUniversity?.name}
            </Text>

            <Text style={styles.label}>Administrator email</Text>

            <TextInput
              style={styles.input}
              placeholder="admin@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>
              Invitation delivery method
            </Text>

            <View style={styles.methodRow}>
              <TouchableOpacity
                style={[
                  styles.methodButton,
                  deliveryMethod === 'code' && styles.selectedMethod,
                ]}
                onPress={() => setDeliveryMethod('code')}
              >
                <Text
                  style={[
                    styles.methodText,
                    deliveryMethod === 'code' &&
                      styles.selectedMethodText,
                  ]}
                >
                  Manual code
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  deliveryMethod === 'email' && styles.selectedMethod,
                ]}
                onPress={() => setDeliveryMethod('email')}
              >
                <Text
                  style={[
                    styles.methodText,
                    deliveryMethod === 'email' &&
                      styles.selectedMethodText,
                  ]}
                >
                  Email
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.helper}>
              Email delivery is not integrated yet. Both options currently
              generate a token for manual sharing.
            </Text>

            <TouchableOpacity
              style={[
                styles.inviteButton,
                saving && styles.disabledButton,
              ]}
              onPress={createInvitation}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.inviteButtonText}>
                  Create invitation
                </Text>
              )}
            </TouchableOpacity>

            {invitationToken !== '' && (
              <View style={styles.tokenBox}>
                <Text style={styles.tokenTitle}>
                  One-time invitation token
                </Text>

                <Text selectable style={styles.tokenText}>
                  {invitationToken}
                </Text>

                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={copyInvitationToken}
                >
                  <Ionicons
                    name={copied ? 'checkmark-circle-outline' : 'copy-outline'}
                    size={17}
                    color="#3157D5"
                  />
                  <Text style={styles.copyText}>
                    {copied ? 'Copied to clipboard' : 'Copy invitation token'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.helper}>
                  This token is shown only once. Share it privately with
                  the invited administrator. It expires after 24 hours.
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                if (saving) return;
                setModalVisible(false);
                setInvitationToken('');
                setCopied(false);
              }}
              disabled={saving}
            >
              <Text style={styles.cancelText}>Close</Text>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F7FB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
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
    color: '#8992A2',
    fontSize: 12,
    marginTop: 4,
  },
  label: {
    color: '#344054',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 9,
  },
  universityList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 17,
  },
  universityChip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  selectedChip: {
    backgroundColor: '#3157D5',
  },
  chipText: {
    color: '#344054',
    fontSize: 12,
    fontWeight: '600',
  },
  selectedChipText: {
    color: '#FFFFFF',
  },
  inviteButton: {
    backgroundColor: '#3157D5',
    minHeight: 49,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 14,
    marginBottom: 22,
  },
  inviteButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.65,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    color: '#172033',
    fontWeight: '800',
  },
  count: {
    fontSize: 11,
    color: '#8992A2',
  },
  list: {
    paddingBottom: 35,
    flexGrow: 1,
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 13,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recordIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EDF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordInfo: {
    flex: 1,
  },
  recordName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172033',
  },
  recordMeta: {
    fontSize: 10,
    color: '#8992A2',
    marginTop: 4,
  },
  recordActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  status: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    overflow: 'hidden',
  },
  activeStatus: {
    color: '#16834B',
    backgroundColor: '#E5F7ED',
  },
  pendingStatus: {
    color: '#A66A13',
    backgroundColor: '#FFF1DD',
  },
  revokeButton: {
    padding: 5,
  },
  revokeText: {
    color: '#D94848',
    fontSize: 10,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 45,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172033',
    marginTop: 12,
  },
  helper: {
    color: '#8992A2',
    fontSize: 11,
    marginTop: 7,
    lineHeight: 16,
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
    padding: 20,
    maxHeight: '90%',
  },
  modalTitle: {
    color: '#172033',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 7,
  },
  input: {
    height: 48,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#E3E7EF',
    backgroundColor: '#F5F7FB',
    paddingHorizontal: 13,
    color: '#172033',
    marginBottom: 17,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  methodButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F1F3F8',
    alignItems: 'center',
  },
  selectedMethod: {
    backgroundColor: '#3157D5',
  },
  methodText: {
    fontSize: 12,
    color: '#344054',
    fontWeight: '700',
  },
  selectedMethodText: {
    color: '#FFFFFF',
  },
  tokenBox: {
    backgroundColor: '#F1F5FF',
    borderRadius: 12,
    padding: 13,
    marginTop: 8,
  },
  tokenTitle: {
    color: '#172033',
    fontSize: 12,
    fontWeight: '800',
  },
  tokenText: {
    color: '#3157D5',
    fontSize: 12,
    marginTop: 9,
    lineHeight: 19,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    paddingVertical: 7,
  },
  copyText: {
    color: '#3157D5',
    fontSize: 11,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    padding: 13,
  },
  cancelText: {
    color: '#667085',
    fontWeight: '700',
  },
});
