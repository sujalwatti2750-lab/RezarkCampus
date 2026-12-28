import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import {
  createCampusAnnouncement,
  getAdminAnnouncements,
  setAnnouncementActive,
  type AnnouncementSeverity,
  type CampusAnnouncement,
} from '@/lib/governance';
import { formatTimestamp } from '@/lib/operations';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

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
  const insets = useSafeAreaInsets();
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
  const [formError, setFormError] = useState<string | null>(null);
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
            toFriendlyError(err, 'Unable to load campus broadcasts right now.')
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
        toFriendlyError(err, 'Unable to load campus broadcasts right now.')
      );
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (title.trim().length < 3 || body.trim().length < 5) {
      setFormError('Enter both a clear title and broadcast details.');
      return;
    }

    setFormError(null);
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
      setFormError(
        toFriendlyError(err, 'Could not publish broadcast. Please retry.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const executeToggleActive = async (item: CampusAnnouncement) => {
    setBusyId(item.id);
    try {
      await setAnnouncementActive(item.id, !item.isActive);
      await reload(true);
    } catch (err) {
      Alert.alert(
        'Update failed',
        toFriendlyError(err, 'Could not update broadcast status.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = (item: CampusAnnouncement) => {
    if (item.isActive) {
      Alert.alert(
        'Hide live broadcast?',
        `Mark "${item.title}" as resolved and remove it from student home screens?`,
        [
          { text: 'Keep live', style: 'cancel' },
          {
            text: 'Hide broadcast',
            style: 'destructive',
            onPress: () => void executeToggleActive(item),
          },
        ]
      );
      return;
    }
    void executeToggleActive(item);
  };

  const activeCount = items.filter((i) => i.isActive).length;

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={TAP_HIT_SLOP}
          >
            <Ionicons name="arrow-back" size={22} color="#172B4D" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle} numberOfLines={1}>
            Campus Broadcasts
          </Text>
          <TouchableOpacity
            style={styles.newButton}
            onPress={() => {
              setFormError(null);
              setModalVisible(true);
            }}
            hitSlop={TAP_HIT_SLOP}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.container}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 32 },
          ]}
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
            <View style={styles.summaryTextCol}>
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
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  setFormError(null);
                  setModalVisible(true);
                }}
              >
                <Text style={styles.retryText}>Post broadcast</Text>
              </TouchableOpacity>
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
                      <Text
                        style={[styles.severityText, { color: badge.color }]}
                      >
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
                    <Text style={styles.cardMeta} numberOfLines={1}>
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
                    onPress={() => handleToggleActive(item)}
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

      <KeyboardSheetModal
        visible={modalVisible}
        eyebrow="CAMPUS NOTICE"
        title="New Campus Broadcast"
        onClose={() => setModalVisible(false)}
        closeDisabled={submitting}
      >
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

        <Text style={styles.fieldLabel}>TITLE *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Scheduled Water Tank Maintenance"
          placeholderTextColor="#9AA5B4"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (formError) setFormError(null);
          }}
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

        <Text style={styles.fieldLabel}>DETAILS *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Explain what is affected and expected restoration time..."
          placeholderTextColor="#9AA5B4"
          value={body}
          onChangeText={(t) => {
            setBody(t);
            if (formError) setFormError(null);
          }}
          multiline
          editable={!submitting}
        />

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <TouchableOpacity
          style={[styles.publishButton, submitting && styles.disabledButton]}
          onPress={() => void handlePublish()}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.publishButtonText}>Publish Broadcast</Text>
          )}
        </TouchableOpacity>
      </KeyboardSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FB' },
  topBar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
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
    minHeight: 38,
    borderRadius: 10,
  },
  newButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  container: { flex: 1 },
  content: { padding: 20 },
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
  summaryTextCol: { flex: 1 },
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
    lineHeight: 16,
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
  severityBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  severityText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  liveStatus: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  activeText: { color: '#159B68' },
  inactiveText: { color: '#8995A6' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#172B4D' },
  cardBody: { fontSize: 12, lineHeight: 19, color: '#526176', marginTop: 5 },
  cardMeta: { fontSize: 11, color: '#8995A6', marginTop: 8 },
  resolveButton: {
    marginTop: 14,
    backgroundColor: '#FCEAEA',
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    alignItems: 'center',
  },
  resolveText: { color: '#D34E4E', fontSize: 12, fontWeight: '800' },
  reactivateButton: {
    marginTop: 14,
    backgroundColor: '#EAF2FF',
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    alignItems: 'center',
  },
  reactivateText: { color: '#2878E5', fontSize: 12, fontWeight: '800' },
  stateBox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 28,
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
    fontSize: 12,
    color: '#8995A6',
    textAlign: 'center',
    lineHeight: 18,
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 10,
  },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginTop: 12,
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 13,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 10,
  },
  chipSelected: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTextSelected: { color: '#FFFFFF' },
  input: {
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13,
    color: '#172B4D',
  },
  textArea: { minHeight: 88, textAlignVertical: 'top' },
  formError: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  publishButton: {
    backgroundColor: '#2878E5',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  publishButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabledButton: { opacity: 0.6 },
});