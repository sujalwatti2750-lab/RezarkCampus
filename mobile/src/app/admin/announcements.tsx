import {
  createCampusAnnouncement,
  getAdminAnnouncements,
  setAnnouncementActive,
  type AnnouncementSeverity,
  type CampusAnnouncement,
} from '@/lib/governance';
import { formatTimestamp } from '@/lib/operations';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SEVERITIES: { value: AnnouncementSeverity; label: string }[] = [
  { value: 'info', label: 'Notice' },
  { value: 'warning', label: 'Maintenance' },
  { value: 'outage', label: 'Outage' },
];

const DURATIONS: { hours: number; label: string }[] = [
  { hours: 2, label: '2 hrs' },
  { hours: 6, label: '6 hrs' },
  { hours: 24, label: '24 hrs' },
  { hours: 0, label: 'Manual' },
];

function getBadgeStyle(severity: AnnouncementSeverity) {
  if (severity === 'outage') {
    return { bg: '#FCEAEA', color: '#D34E4E', label: 'OUTAGE' };
  }
  if (severity === 'warning') {
    return { bg: '#FFF4DF', color: '#C47C16', label: 'MAINTENANCE' };
  }
  return { bg: '#EAF2FF', color: '#2878E5', label: 'NOTICE' };
}

export default function AdminAnnouncementsScreen() {
  const [items, setItems] = useState<CampusAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [affectedArea, setAffectedArea] = useState('');
  const [body, setBody] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('warning');
  const [durationHours, setDurationHours] = useState<number>(6);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const list = await getAdminAnnouncements();
        if (active) {
          setItems(list);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load broadcasts.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const reload = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const list = await getAdminAnnouncements();
      setItems(list);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load broadcasts.'
      );
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setSubmitting(true);
    try {
      await createCampusAnnouncement({
        title,
        body,
        severity,
        affectedArea,
        durationHours: durationHours > 0 ? durationHours : undefined,
      });
      setModalVisible(false);
      setTitle('');
      setAffectedArea('');
      setBody('');
      setSeverity('warning');
      setDurationHours(6);
      await reload(true);
    } catch (err) {
      Alert.alert(
        'Publish failed',
        err instanceof Error ? err.message : 'Could not publish broadcast.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: CampusAnnouncement) => {
    setBusyId(item.id);
    try {
      await setAnnouncementActive(item.id, !item.isActive);
      await reload(true);
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update broadcast.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = items.filter((i) => i.isActive).length;

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={22} color="#172B4D" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Campus Broadcasts</Text>
          <TouchableOpacity
            style={styles.newButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void reload(true)}
              tintColor="#2878E5"
            />
          }
        >
          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryLabel}>ACTIVE ALERTS</Text>
              <Text style={styles.summaryValue}>{activeCount}</Text>
              <Text style={styles.summaryCaption}>
                Shown immediately on student home screens to deflect duplicate
                tickets
              </Text>
            </View>
            <View style={styles.summaryIcon}>
              <Ionicons name="megaphone-outline" size={28} color="#FFFFFF" />
            </View>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="large" color="#2878E5" />
              <Text style={styles.emptySubtitle}>Loading broadcasts...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Ionicons name="alert-circle-outline" size={36} color="#D34E4E" />
              <Text style={styles.emptyTitle}>Could not load broadcasts</Text>
              <Text style={styles.emptySubtitle}>{error}</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => void reload(false)}
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : items.length === 0 ? (
            <View style={styles.stateBox}>
              <Ionicons name="megaphone-outline" size={38} color="#AAB4C2" />
              <Text style={styles.emptyTitle}>No broadcasts posted yet</Text>
              <Text style={styles.emptySubtitle}>
                Post planned Wi-Fi, water, or electrical downtime alerts here.
              </Text>
            </View>
          ) : (
            items.map((item) => {
              const badge = getBadgeStyle(item.severity);
              const isBusy = busyId === item.id;

              return (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.severityBadge,
                        { backgroundColor: badge.bg },
                      ]}
                    >
                      <Text style={[styles.severityText, { color: badge.color }]}>
                        {badge.label}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.liveStatus,
                        item.isActive ? styles.activeText : styles.inactiveText,
                      ]}
                    >
                      {item.isActive ? 'LIVE' : 'ENDED'}
                    </Text>
                  </View>

                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardBody}>{item.body}</Text>

                  {item.affectedArea ? (
                    <Text style={styles.cardMeta}>
                      Area: {item.affectedArea}
                    </Text>
                  ) : null}

                  <Text style={styles.cardMeta}>
                    Posted: {formatTimestamp(item.createdAt)}
                    {item.endsAt
                      ? `  |  Ends: ${formatTimestamp(item.endsAt)}`
                      : ''}
                  </Text>

                  <TouchableOpacity
                    style={[
                      item.isActive
                        ? styles.resolveButton
                        : styles.reactivateButton,
                      isBusy && styles.disabledButton,
                    ]}
                    onPress={() => void handleToggleActive(item)}
                    disabled={isBusy}
                  >
                    {isBusy ? (
                      <ActivityIndicator
                        size="small"
                        color={item.isActive ? '#D34E4E' : '#2878E5'}
                      />
                    ) : (
                      <Text
                        style={
                          item.isActive
                            ? styles.resolveText
                            : styles.reactivateText
                        }
                      >
                        {item.isActive ? 'Mark Resolved / Hide' : 'Reactivate'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!submitting) setModalVisible(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Campus Broadcast</Text>
              <TouchableOpacity
                onPress={() => !submitting && setModalVisible(false)}
                disabled={submitting}
              >
                <Ionicons name="close" size={22} color="#172B4D" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>SEVERITY</Text>
              <View style={styles.chipRow}>
                {SEVERITIES.map((option) => {
                  const selected = severity === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setSeverity(option.value)}
                      disabled={submitting}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>TITLE</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Scheduled Water Tank Maintenance"
                placeholderTextColor="#9AA5B4"
                value={title}
                onChangeText={setTitle}
                editable={!submitting}
              />

              <Text style={styles.fieldLabel}>AFFECTED AREA (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Tagore Hostel / Block A & B"
                placeholderTextColor="#9AA5B4"
                value={affectedArea}
                onChangeText={setAffectedArea}
                editable={!submitting}
              />

              <Text style={styles.fieldLabel}>AUTO-EXPIRY</Text>
              <View style={styles.chipRow}>
                {DURATIONS.map((option) => {
                  const selected = durationHours === option.hours;
                  return (
                    <TouchableOpacity
                      key={option.label}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setDurationHours(option.hours)}
                      disabled={submitting}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>DETAILS</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Explain what is affected and expected restoration time..."
                placeholderTextColor="#9AA5B4"
                value={body}
                onChangeText={setBody}
                multiline
                editable={!submitting}
              />

              <TouchableOpacity
                style={[
                  styles.publishButton,
                  submitting && styles.disabledButton,
                ]}
                onPress={() => void handlePublish()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.publishButtonText}>
                    Publish Broadcast
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  backButton: {
    padding: 6,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172B4D',
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2878E5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  newButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  summaryCard: {
    backgroundColor: '#2878E5',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  summaryLabel: {
    color: '#DCEAFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 4,
  },
  summaryCaption: {
    color: '#E7F0FF',
    fontSize: 11,
    marginTop: 4,
    maxWidth: 220,
  },
  summaryIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#5595EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDF0F5',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  severityBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  severityText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  liveStatus: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  activeText: {
    color: '#159B68',
  },
  inactiveText: {
    color: '#8995A6',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172B4D',
  },
  cardBody: {
    fontSize: 12,
    lineHeight: 19,
    color: '#526176',
    marginTop: 5,
  },
  cardMeta: {
    fontSize: 10,
    color: '#8995A6',
    marginTop: 8,
  },
  resolveButton: {
    marginTop: 14,
    backgroundColor: '#FCEAEA',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  resolveText: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '800',
  },
  reactivateButton: {
    marginTop: 14,
    backgroundColor: '#EAF2FF',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  reactivateText: {
    color: '#2878E5',
    fontSize: 12,
    fontWeight: '800',
  },
  stateBox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 16,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#8995A6',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172B4D',
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  chipSelected: {
    backgroundColor: '#2878E5',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 13,
    color: '#172B4D',
  },
  textArea: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  publishButton: {
    backgroundColor: '#2878E5',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  publishButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
});