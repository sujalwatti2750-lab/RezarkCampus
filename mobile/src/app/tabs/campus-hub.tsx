import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import {
  bookCampusSpace,
  createAccessibilityRequest,
  createCounselingBooking,
  getActiveCampusSpaces,
  getCampusLostFoundFeed,
  reportLostFoundItem,
  reportWasteSpotting,
  submitEquityGrievance,
  submitLostFoundClaim,
  TELE_MANAS_HELPLINE,
  type AccessibilityCategory,
  type CounselingMode,
  type LostFoundCategory,
  type LostFoundFeedItem,
  type WasteSpottingType,
} from '@/lib/addons';
import { formatTimestamp } from '@/lib/operations';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

type HubTab = 'welfare' | 'spaces' | 'green';

type SpaceItem = {
  id: string;
  space_code: string;
  name: string;
  space_type: string;
  building: string;
  capacity: number | null;
  requires_hod_approval: boolean;
};

const COUNSELING_MODES: { value: CounselingMode; label: string }[] = [
  { value: 'in_person', label: 'In-Person' },
  { value: 'tele_session', label: 'Tele-Session' },
  { value: 'mentor_checkin', label: 'Faculty Mentor' },
];

const RPWD_CATEGORIES: { value: AccessibilityCategory; label: string }[] = [
  { value: 'physical_ramp_lift', label: 'Ramp / Lift' },
  { value: 'accessible_washroom', label: 'Washroom' },
  { value: 'tactile_signage', label: 'Tactile Path' },
  { value: 'digital_access', label: 'Digital Access' },
  { value: 'exam_scribe_extra_time', label: 'Exam Scribe' },
];

const LF_CATEGORIES: { value: LostFoundCategory; label: string }[] = [
  { value: 'id_card', label: 'ID Card' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'keys', label: 'Keys' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'books', label: 'Books' },
  { value: 'other', label: 'Other' },
];

const WASTE_TYPES: { value: WasteSpottingType; label: string }[] = [
  { value: 'overflowing_tank', label: 'Overflowing Tank' },
  { value: 'leaking_valve', label: 'Leaking Valve' },
  { value: 'idle_ac_lights', label: 'Idle AC / Lights' },
  { value: 'unsegregated_waste', label: 'Unsegregated Waste' },
];

export default function CampusHubScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<HubTab>('welfare');
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [lostFound, setLostFound] = useState<LostFoundFeedItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Counseling state
  const [sessionMode, setSessionMode] = useState<CounselingMode>('in_person');
  const [hoursAhead, setHoursAhead] = useState('24');
  const [urgentDistress, setUrgentDistress] = useState(false);

  // RPwD state
  const [rpwdCategory, setRpwdCategory] =
    useState<AccessibilityCategory>('physical_ramp_lift');
  const [rpwdBuilding, setRpwdBuilding] = useState('');
  const [rpwdTitle, setRpwdTitle] = useState('');
  const [rpwdDesc, setRpwdDesc] = useState('');

  // Equity state
  const [equityCategory, setEquityCategory] = useState('Academic fairness');
  const [equitySummary, setEquitySummary] = useState('');

  // Space booking state
  const [selectedSpaceId, setSelectedSpaceId] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDurationHrs, setEventDurationHrs] = useState('2');

  // Lost & Found modal state
  const [lfModalOpen, setLfModalOpen] = useState(false);
  const [lfKind, setLfKind] = useState<'lost' | 'found'>('found');
  const [lfCategory, setLfCategory] = useState<LostFoundCategory>('id_card');
  const [lfTitle, setLfTitle] = useState('');
  const [lfDesc, setLfDesc] = useState('');
  const [lfHint, setLfHint] = useState('');
  const [lfBuilding, setLfBuilding] = useState('');

  // Claim modal state
  const [claimItem, setClaimItem] = useState<LostFoundFeedItem | null>(null);
  const [claimProof, setClaimProof] = useState('');

  // Green spotter state
  const [wasteType, setWasteType] =
    useState<WasteSpottingType>('idle_ac_lights');
  const [wasteBuilding, setWasteBuilding] = useState('');
  const [wasteRoom, setWasteRoom] = useState('');
  const [wasteNotes, setWasteNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchSpacesAndFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [spaceRows, lfRows] = await Promise.all([
        getActiveCampusSpaces(),
        getCampusLostFoundFeed(),
      ]);
      const typedSpaces = spaceRows as SpaceItem[];
      setSpaces(typedSpaces);
      if (typedSpaces.length > 0) {
        setSelectedSpaceId((prev) => prev || typedSpaces[0].id);
      }
      setLostFound((lfRows ?? []) as LostFoundFeedItem[]);
      setFeedError(null);
    } catch (err) {
      setFeedError(
        toFriendlyError(err, 'Unable to load spaces and lost & found right now.')
      );
    } finally {
      setLoadingFeed(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [spaceRows, lfRows] = await Promise.all([
          getActiveCampusSpaces(),
          getCampusLostFoundFeed(),
        ]);
        if (!active) return;
        const typedSpaces = spaceRows as SpaceItem[];
        setSpaces(typedSpaces);
        if (typedSpaces.length > 0) {
          setSelectedSpaceId(typedSpaces[0].id);
        }
        setLostFound((lfRows ?? []) as LostFoundFeedItem[]);
        setFeedError(null);
      } catch (err) {
        if (!active) return;
        setFeedError(
          toFriendlyError(err, 'Unable to load spaces and lost & found right now.')
        );
      } finally {
        if (active) setLoadingFeed(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  const handleBookCounseling = async () => {
    setFormError(null);
    setSubmitting(true);
    try {
      const hrs = Math.max(1, Number.parseInt(hoursAhead, 10) || 24);
      const slotIso = new Date(Date.now() + hrs * 3_600_000).toISOString();
      await createCounselingBooking({
        preferredSlotIso: slotIso,
        sessionMode,
        isUrgentDistress: urgentDistress,
      });
      Alert.alert(
        'Private booking sent',
        'Visible only to campus counselors (never general admin queues).'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not request counseling session.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRpwd = async () => {
    if (!rpwdBuilding.trim() || rpwdTitle.trim().length < 3 || rpwdDesc.trim().length < 5) {
      setFormError('Enter building, barrier title, and brief description.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await createAccessibilityRequest({
        category: rpwdCategory,
        building: rpwdBuilding,
        title: rpwdTitle,
        description: rpwdDesc,
        priority: 'urgent',
      });
      setRpwdTitle('');
      setRpwdDesc('');
      Alert.alert(
        'Accessibility barrier logged',
        'Fast-tracked to Facilities and the Equal Opportunity Cell.'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not submit accessibility request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitEquity = async () => {
    if (equitySummary.trim().length < 10) {
      setFormError('Enter at least 10 characters for your grievance summary.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await submitEquityGrievance({
        grievanceCategory: equityCategory,
        summary: equitySummary,
      });
      setEquitySummary('');
      Alert.alert(
        'Grievance filed privately',
        'Routed strictly to the neutral inquiry committee.'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not file grievance.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookSpace = async () => {
    if (!selectedSpaceId || eventTitle.trim().length < 3) {
      setFormError('Select a campus space and enter an event title.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const hrs = Math.max(1, Number.parseInt(eventDurationHrs, 10) || 2);
      const start = new Date(Date.now() + 2 * 3_600_000);
      const end = new Date(start.getTime() + hrs * 3_600_000);
      await bookCampusSpace({
        spaceId: selectedSpaceId,
        title: eventTitle,
        startsAtIso: start.toISOString(),
        endsAtIso: end.toISOString(),
      });
      setEventTitle('');
      Alert.alert(
        'Booking requested',
        'Conflict check passed. Queued for HOD/caretaker sign-off.'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not book this slot.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogLostFound = async () => {
    if (!lfTitle.trim() || !lfDesc.trim() || !lfBuilding.trim()) {
      setFormError('Enter item title, public description, and building.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await reportLostFoundItem({
        reportKind: lfKind,
        category: lfCategory,
        title: lfTitle,
        publicDescription: lfDesc,
        privateIdentifierHint: lfHint,
        building: lfBuilding,
      });
      setLfModalOpen(false);
      setLfTitle('');
      setLfDesc('');
      setLfHint('');
      setLfBuilding('');
      await fetchSpacesAndFeed(true);
      Alert.alert('Logged', 'Added to the verified Lost & Found vault.');
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not save Lost & Found item.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitClaim = async () => {
    if (!claimItem || claimProof.trim().length < 4) {
      setFormError('Describe a private detail to verify ownership.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await submitLostFoundClaim({
        itemId: claimItem.item_id,
        proofNote: claimProof,
      });
      setClaimItem(null);
      setClaimProof('');
      Alert.alert('Claim submitted', 'Staff will verify your proof at handover.');
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not submit claim.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportWaste = async () => {
    if (!wasteBuilding.trim()) {
      setFormError('Enter the building or hostel block.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await reportWasteSpotting({
        wasteType,
        building: wasteBuilding,
        room: wasteRoom,
        notes: wasteNotes,
      });
      setWasteRoom('');
      setWasteNotes('');
      Alert.alert(
        'Green flag logged',
        'Added to your campus NAAC Criterion VII sustainability log.'
      );
    } catch (err) {
      setFormError(toFriendlyError(err, 'Could not submit waste report.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={TAP_HIT_SLOP}
          >
            <Ionicons name="arrow-back" size={22} color="#17253C" />
          </TouchableOpacity>
          <Text style={styles.topTitle} numberOfLines={1}>
            Campus Welfare &amp; Utility Hub
          </Text>
          <View style={styles.spacer} />
        </View>

        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom, 16) + 88 },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void fetchSpacesAndFeed(true)}
                tintColor="#2878E5"
              />
            }
          >
            <View style={styles.segmentRow}>
              {(
                [
                  ['welfare', 'Wellbeing'],
                  ['spaces', 'Spaces & L&F'],
                  ['green', 'Green Audit'],
                ] as const
              ).map(([key, label]) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.segment, tab === key && styles.segmentActive]}
                  onPress={() => {
                    setTab(key);
                    setFormError(null);
                  }}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      tab === key && styles.segmentTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {formError ? <Text style={styles.errorBanner}>{formError}</Text> : null}

            {tab === 'welfare' ? (
              <>
                <View style={styles.helplineCard}>
                  <Ionicons name="heart-outline" size={20} color="#0F766E" />
                  <Text style={styles.helplineText}>
                    24/7 Tele-MANAS Mental Health Helpline: {TELE_MANAS_HELPLINE}
                  </Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardEyebrow}>CONFIDENTIAL COUNSELING</Text>
                  <Text style={styles.cardTitle}>Book Private Session</Text>
                  <View style={styles.chipRow}>
                    {COUNSELING_MODES.map((m) => (
                      <TouchableOpacity
                        key={m.value}
                        style={[
                          styles.chip,
                          sessionMode === m.value && styles.chipActive,
                        ]}
                        onPress={() => setSessionMode(m.value)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            sessionMode === m.value && styles.chipTextActive,
                          ]}
                        >
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Preferred hours from now (e.g. 24)"
                    placeholderTextColor="#9AA5B4"
                    keyboardType="number-pad"
                    value={hoursAhead}
                    onChangeText={setHoursAhead}
                  />
                  <TouchableOpacity
                    style={styles.toggleRow}
                    onPress={() => setUrgentDistress((prev) => !prev)}
                  >
                    <Ionicons
                      name={urgentDistress ? 'checkbox' : 'square-outline'}
                      size={20}
                      color="#B91C1C"
                    />
                    <Text style={styles.toggleText}>
                      Priority / urgent distress support needed
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, submitting && styles.disabled]}
                    disabled={submitting}
                    onPress={() => void handleBookCounseling()}
                  >
                    <Text style={styles.primaryBtnText}>
                      Request Private Slot
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardEyebrow}>RPWD ACCESSIBILITY FAST-TRACK</Text>
                  <Text style={styles.cardTitle}>Report Barrier / Scribe Need</Text>
                  <View style={styles.chipRow}>
                    {RPWD_CATEGORIES.map((c) => (
                      <TouchableOpacity
                        key={c.value}
                        style={[
                          styles.chip,
                          rpwdCategory === c.value && styles.chipActive,
                        ]}
                        onPress={() => setRpwdCategory(c.value)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            rpwdCategory === c.value && styles.chipTextActive,
                          ]}
                        >
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Building / Block *"
                    placeholderTextColor="#9AA5B4"
                    value={rpwdBuilding}
                    onChangeText={setRpwdBuilding}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Barrier or accommodation title *"
                    placeholderTextColor="#9AA5B4"
                    value={rpwdTitle}
                    onChangeText={setRpwdTitle}
                  />
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Details (e.g. broken ramp handrail or exam scribe request) *"
                    placeholderTextColor="#9AA5B4"
                    multiline
                    textAlignVertical="top"
                    value={rpwdDesc}
                    onChangeText={setRpwdDesc}
                  />
                  <TouchableOpacity
                    style={[styles.primaryBtn, submitting && styles.disabled]}
                    disabled={submitting}
                    onPress={() => void handleSubmitRpwd()}
                  >
                    <Text style={styles.primaryBtnText}>
                      Submit Accessibility Request
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardEyebrow}>NEUTRAL GRIEVANCE LANE</Text>
                  <Text style={styles.cardTitle}>Equal Opportunity Inquiry</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Category (e.g. Academic fairness, harassment)"
                    placeholderTextColor="#9AA5B4"
                    value={equityCategory}
                    onChangeText={setEquityCategory}
                  />
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Confidential summary (committee-only access) *"
                    placeholderTextColor="#9AA5B4"
                    multiline
                    textAlignVertical="top"
                    value={equitySummary}
                    onChangeText={setEquitySummary}
                  />
                  <TouchableOpacity
                    style={[styles.secondaryBtn, submitting && styles.disabled]}
                    disabled={submitting}
                    onPress={() => void handleSubmitEquity()}
                  >
                    <Text style={styles.secondaryBtnText}>
                      File Neutral Grievance
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : tab === 'spaces' ? (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardEyebrow}>CONFLICT-CHECKED BOOKING</Text>
                  <Text style={styles.cardTitle}>Reserve Hall, Lab or Space</Text>
                  {loadingFeed ? (
                    <ActivityIndicator color="#2878E5" />
                  ) : spaces.length === 0 ? (
                    <Text style={styles.mutedText}>
                      No active spaces configured yet by your campus operator.
                    </Text>
                  ) : (
                    <>
                      <View style={styles.chipRow}>
                        {spaces.map((s) => (
                          <TouchableOpacity
                            key={s.id}
                            style={[
                              styles.chip,
                              selectedSpaceId === s.id && styles.chipActive,
                            ]}
                            onPress={() => setSelectedSpaceId(s.id)}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                selectedSpaceId === s.id && styles.chipTextActive,
                              ]}
                            >
                              {s.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="Event / lab session title *"
                        placeholderTextColor="#9AA5B4"
                        value={eventTitle}
                        onChangeText={setEventTitle}
                      />
                      <TextInput
                        style={styles.input}
                        placeholder="Duration in hours (e.g. 2)"
                        placeholderTextColor="#9AA5B4"
                        keyboardType="number-pad"
                        value={eventDurationHrs}
                        onChangeText={setEventDurationHrs}
                      />
                      <TouchableOpacity
                        style={[styles.primaryBtn, submitting && styles.disabled]}
                        disabled={submitting}
                        onPress={() => void handleBookSpace()}
                      >
                        <Text style={styles.primaryBtnText}>
                          Check Conflicts &amp; Request
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>

                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Verified Lost &amp; Found</Text>
                  <TouchableOpacity
                    style={styles.smallBtn}
                    onPress={() => {
                      setFormError(null);
                      setLfModalOpen(true);
                    }}
                  >
                    <Text style={styles.smallBtnText}>+ Report Item</Text>
                  </TouchableOpacity>
                </View>

                {loadingFeed ? (
                  <ActivityIndicator color="#2878E5" />
                ) : feedError ? (
                  <View style={styles.stateBox}>
                    <Text style={styles.mutedText}>{feedError}</Text>
                    <TouchableOpacity
                      style={styles.smallBtn}
                      onPress={() => void fetchSpacesAndFeed(true)}
                    >
                      <Text style={styles.smallBtnText}>Retry</Text>
                    </TouchableOpacity>
                  </View>
                ) : lostFound.length === 0 ? (
                  <View style={styles.stateBox}>
                    <Ionicons name="search-outline" size={30} color="#94A3B8" />
                    <Text style={styles.mutedText}>
                      No open lost or found listings right now.
                    </Text>
                  </View>
                ) : (
                  lostFound.map((item) => (
                    <View key={item.item_id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardEyebrow}>
                          {item.report_kind.toUpperCase()} {'\u00B7'}{' '}
                          {item.category.replace('_', ' ').toUpperCase()}
                        </Text>
                        <Text style={styles.mutedText}>
                          {formatTimestamp(item.created_at)}
                        </Text>
                      </View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.mutedText}>
                        {item.public_description} {'\u00B7'} {item.building}
                      </Text>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => {
                          setFormError(null);
                          setClaimItem(item);
                        }}
                      >
                        <Text style={styles.secondaryBtnText}>
                          Submit Ownership Proof
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardEyebrow}>
                  NAAC CRITERION VII {'\u00B7'} SUSTAINABILITY
                </Text>
                <Text style={styles.cardTitle}>Spot Water or Energy Waste</Text>
                <Text style={styles.mutedText}>
                  Flag overflowing hostel tanks, leaking valves, or empty
                  classrooms with ACs/lights left on.
                </Text>
                <View style={styles.chipRow}>
                  {WASTE_TYPES.map((w) => (
                    <TouchableOpacity
                      key={w.value}
                      style={[
                        styles.chip,
                        wasteType === w.value && styles.chipActive,
                      ]}
                      onPress={() => setWasteType(w.value)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          wasteType === w.value && styles.chipTextActive,
                        ]}
                      >
                        {w.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Building / Hostel Block *"
                  placeholderTextColor="#9AA5B4"
                  value={wasteBuilding}
                  onChangeText={setWasteBuilding}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Room / Floor (optional)"
                  placeholderTextColor="#9AA5B4"
                  value={wasteRoom}
                  onChangeText={setWasteRoom}
                />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Notes (optional)"
                  placeholderTextColor="#9AA5B4"
                  multiline
                  textAlignVertical="top"
                  value={wasteNotes}
                  onChangeText={setWasteNotes}
                />
                <TouchableOpacity
                  style={[styles.greenBtn, submitting && styles.disabled]}
                  disabled={submitting}
                  onPress={() => void handleReportWaste()}
                >
                  <Text style={styles.primaryBtnText}>Log Sustainability Flag</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <KeyboardSheetModal
        visible={lfModalOpen}
        eyebrow="VERIFIED VAULT"
        title="Report Lost or Found Item"
        onClose={() => setLfModalOpen(false)}
        closeDisabled={submitting}
      >
        <View style={styles.modalFields}>
          <View style={styles.segmentRow}>
            {(['found', 'lost'] as const).map((k) => (
              <TouchableOpacity
                key={k}
                style={[styles.segment, lfKind === k && styles.segmentActive]}
                onPress={() => setLfKind(k)}
              >
                <Text
                  style={[
                    styles.segmentText,
                    lfKind === k && styles.segmentTextActive,
                  ]}
                >
                  {k === 'found' ? 'I Found Something' : 'I Lost Something'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.chipRow}>
            {LF_CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={[styles.chip, lfCategory === c.value && styles.chipActive]}
                onPress={() => setLfCategory(c.value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    lfCategory === c.value && styles.chipTextActive,
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Item title (e.g. Blue Wallet / Student ID) *"
            placeholderTextColor="#9AA5B4"
            value={lfTitle}
            onChangeText={setLfTitle}
          />
          <TextInput
            style={styles.input}
            placeholder="Building / Location *"
            placeholderTextColor="#9AA5B4"
            value={lfBuilding}
            onChangeText={setLfBuilding}
          />
          <TextInput
            style={styles.input}
            placeholder="Public description (do NOT include ID/card numbers) *"
            placeholderTextColor="#9AA5B4"
            value={lfDesc}
            onChangeText={setLfDesc}
          />
          <TextInput
            style={styles.input}
            placeholder="Private identifier hint (hidden from public feed)"
            placeholderTextColor="#9AA5B4"
            value={lfHint}
            onChangeText={setLfHint}
          />
          <TouchableOpacity
            style={[styles.primaryBtn, submitting && styles.disabled]}
            disabled={submitting}
            onPress={() => void handleLogLostFound()}
          >
            <Text style={styles.primaryBtnText}>Publish Masked Listing</Text>
          </TouchableOpacity>
        </View>
      </KeyboardSheetModal>

      <KeyboardSheetModal
        visible={claimItem !== null}
        eyebrow="OWNERSHIP VERIFICATION"
        title={claimItem ? `Claim: ${claimItem.title}` : 'Claim Item'}
        onClose={() => setClaimItem(null)}
        closeDisabled={submitting}
      >
        <View style={styles.modalFields}>
          <Text style={styles.mutedText}>
            Share a private detail (such as unique mark, last 4 digits, or item
            contents) so campus staff can verify your claim.
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Proof of ownership *"
            placeholderTextColor="#9AA5B4"
            multiline
            textAlignVertical="top"
            value={claimProof}
            onChangeText={setClaimProof}
          />
          <TouchableOpacity
            style={[styles.primaryBtn, submitting && styles.disabled]}
            disabled={submitting}
            onPress={() => void handleSubmitClaim()}
          >
            <Text style={styles.primaryBtnText}>Submit Verification Claim</Text>
          </TouchableOpacity>
        </View>
      </KeyboardSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  flexOne: { flex: 1 },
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
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: '#17253C',
  },
  spacer: { width: 44 },
  content: { padding: 18, gap: 12 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECF5',
    paddingHorizontal: 6,
  },
  segmentActive: { backgroundColor: '#2878E5', borderColor: '#2878E5' },
  segmentText: { fontSize: 11, fontWeight: '800', color: '#475569' },
  segmentTextActive: { color: '#FFFFFF' },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    color: '#B91C1C',
    padding: 12,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '700',
  },
  helplineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 14,
    padding: 13,
  },
  helplineText: { flex: 1, fontSize: 12, fontWeight: '800', color: '#0F766E' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    gap: 10,
  },
  cardEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    color: '#2878E5',
    letterSpacing: 1,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#17253C' },
  mutedText: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  chipActive: { backgroundColor: '#2878E5' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  input: {
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#17253C',
  },
  textArea: { minHeight: 84 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  toggleText: { flex: 1, fontSize: 12, color: '#334155' },
  primaryBtn: {
    backgroundColor: '#2878E5',
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  greenBtn: {
    backgroundColor: '#159B68',
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#EAF2FF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 11,
  },
  secondaryBtnText: { color: '#2878E5', fontSize: 12, fontWeight: '800' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#17253C' },
  smallBtn: {
    backgroundColor: '#2878E5',
    paddingHorizontal: 12,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 9,
  },
  smallBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  stateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  modalFields: { gap: 10 },
  disabled: { opacity: 0.6 },
});