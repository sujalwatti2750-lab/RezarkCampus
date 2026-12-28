import { getOperatorContext } from '@/lib/operations';
import { getCurrentStudentScope } from '@/lib/safety-and-hostel';
import { supabase } from '@/lib/supabase';

export const TELE_MANAS_HELPLINE = '14416';

export type CounselingMode = 'in_person' | 'tele_session' | 'mentor_checkin';
export type AccessibilityCategory =
  | 'physical_ramp_lift'
  | 'accessible_washroom'
  | 'tactile_signage'
  | 'digital_access'
  | 'exam_scribe_extra_time'
  | 'other';

export type LostFoundCategory =
  | 'id_card'
  | 'wallet'
  | 'keys'
  | 'electronics'
  | 'books'
  | 'other';

export type ShiftCrewDomain =
  | 'housekeeping'
  | 'security'
  | 'maintenance'
  | 'hostel_desk';

export type UtilityReadingType =
  | 'electricity_kwh'
  | 'generator_diesel_liters'
  | 'water_kl'
  | 'segregated_waste_kg'
  | 'ewaste_pickup_kg'
  | 'led_fixtures_count';

export type WasteSpottingType =
  | 'overflowing_tank'
  | 'leaking_valve'
  | 'idle_ac_lights'
  | 'unsegregated_waste'
  | 'other';

export async function createCounselingBooking(input: {
  preferredSlotIso: string;
  sessionMode: CounselingMode;
  isUrgentDistress?: boolean;
}): Promise<string> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('counseling_bookings')
    .insert({
      university_id: scope.universityId,
      campus_id: scope.campusId,
      student_id: scope.userId,
      preferred_slot_at: input.preferredSlotIso,
      session_mode: input.sessionMode,
      is_urgent_distress: Boolean(input.isUrgentDistress),
      status: 'requested',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not request counseling session: ${error.message}`);
  }
  return data.id;
}

export async function createAccessibilityRequest(input: {
  category: AccessibilityCategory;
  building: string;
  room?: string;
  title: string;
  description: string;
  priority?: 'normal' | 'urgent';
}): Promise<string> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('accessibility_requests')
    .insert({
      university_id: scope.universityId,
      campus_id: scope.campusId,
      requester_id: scope.userId,
      category: input.category,
      building: input.building.trim(),
      room: input.room?.trim() || null,
      title: input.title.trim(),
      description: input.description.trim(),
      priority: input.priority ?? 'normal',
      status: 'submitted',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not submit accessibility request: ${error.message}`);
  }
  return data.id;
}

export async function submitEquityGrievance(input: {
  grievanceCategory: string;
  summary: string;
}): Promise<string> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('equity_cases')
    .insert({
      university_id: scope.universityId,
      campus_id: scope.campusId,
      reporter_id: scope.userId,
      grievance_category: input.grievanceCategory.trim(),
      summary: input.summary.trim(),
      status: 'filed',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not file grievance: ${error.message}`);
  }
  return data.id;
}

export async function getWelfareComplianceSummary() {
  const context = await getOperatorContext();
  const { data, error } = await supabase.rpc('get_welfare_compliance_summary', {
    p_university_id: context.universityId,
  });

  if (error) {
    throw new Error(`Could not load welfare metrics: ${error.message}`);
  }
  return data as {
    counseling_bookings_total: number;
    active_mentors: number;
    trained_gatekeepers: number;
    open_accessibility_barriers: number;
    open_equity_cases: number;
  };
}

export async function getActiveCampusSpaces() {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('campus_spaces')
    .select('id, space_code, name, space_type, building, capacity, requires_hod_approval')
    .eq('university_id', scope.universityId)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Could not load campus spaces: ${error.message}`);
  }
  return data ?? [];
}

export async function bookCampusSpace(input: {
  spaceId: string;
  title: string;
  purpose?: string;
  startsAtIso: string;
  endsAtIso: string;
}): Promise<string> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase.rpc('book_campus_space', {
    p_university_id: scope.universityId,
    p_campus_id: scope.campusId,
    p_space_id: input.spaceId,
    p_title: input.title.trim(),
    p_purpose: input.purpose?.trim() || null,
    p_starts_at: input.startsAtIso,
    p_ends_at: input.endsAtIso,
  });

  if (error) {
    throw new Error(error.message);
  }
  return String(data ?? '');
}

export async function getCampusLostFoundFeed(kind?: 'lost' | 'found') {
  const { data, error } = await supabase.rpc('get_campus_lost_found_feed', {
    p_campus_id: null,
    p_kind: kind ?? null,
  });

  if (error) {
    throw new Error(`Could not load lost and found feed: ${error.message}`);
  }
  return data ?? [];
}

export async function reportLostFoundItem(input: {
  reportKind: 'lost' | 'found';
  category: LostFoundCategory;
  title: string;
  publicDescription: string;
  privateIdentifierHint?: string;
  building: string;
}): Promise<string> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('lost_found_items')
    .insert({
      university_id: scope.universityId,
      campus_id: scope.campusId,
      reported_by: scope.userId,
      report_kind: input.reportKind,
      category: input.category,
      title: input.title.trim(),
      public_description: input.publicDescription.trim(),
      private_identifier_hint: input.privateIdentifierHint?.trim() || null,
      building: input.building.trim(),
      status: 'open',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not log item: ${error.message}`);
  }
  return data.id;
}

export async function submitLostFoundClaim(input: {
  itemId: string;
  proofNote: string;
}): Promise<void> {
  const scope = await getCurrentStudentScope();
  const { error } = await supabase.from('lost_found_claims').insert({
    item_id: input.itemId,
    university_id: scope.universityId,
    claimant_id: scope.userId,
    proof_note: input.proofNote.trim(),
    status: 'pending',
  });

  if (error) {
    throw new Error(`Could not submit claim: ${error.message}`);
  }
}

export async function createShiftHandover(input: {
  crewDomain: ShiftCrewDomain;
  shiftLabel: 'morning' | 'evening' | 'night';
  building: string;
  openUrgentCount: number;
  keysHandedOverNote?: string;
  incidentSummary: string;
}): Promise<void> {
  const context = await getOperatorContext();
  const { error } = await supabase.from('shift_handovers').insert({
    university_id: context.universityId,
    campus_id: context.campusId,
    crew_domain: input.crewDomain,
    shift_label: input.shiftLabel,
    building: input.building.trim(),
    handed_over_by: context.userId,
    open_urgent_count: Math.max(0, input.openUrgentCount),
    keys_handed_over_note: input.keysHandedOverNote?.trim() || null,
    incident_summary: input.incidentSummary.trim(),
    status: 'submitted',
  });

  if (error) {
    throw new Error(`Could not record shift handover: ${error.message}`);
  }
}

export async function logUtilityReading(input: {
  building: string;
  readingType: UtilityReadingType;
  readingValue: number;
  unit: string;
  notes?: string;
}): Promise<void> {
  const context = await getOperatorContext();
  const { error } = await supabase.from('utility_readings').insert({
    university_id: context.universityId,
    campus_id: context.campusId,
    building: input.building.trim(),
    reading_type: input.readingType,
    reading_value: Math.max(0, input.readingValue),
    unit: input.unit.trim(),
    notes: input.notes?.trim() || null,
    recorded_by: context.userId,
  });

  if (error) {
    throw new Error(`Could not log utility reading: ${error.message}`);
  }
}

export async function reportWasteSpotting(input: {
  wasteType: WasteSpottingType;
  building: string;
  room?: string;
  notes?: string;
}): Promise<void> {
  const scope = await getCurrentStudentScope();
  const { error } = await supabase.from('waste_spotting_logs').insert({
    university_id: scope.universityId,
    campus_id: scope.campusId,
    reported_by: scope.userId,
    waste_type: input.wasteType,
    building: input.building.trim(),
    room: input.room?.trim() || null,
    notes: input.notes?.trim() || null,
    status: 'open',
  });

  if (error) {
    throw new Error(`Could not submit waste report: ${error.message}`);
  }
}

export async function getNaacCriterionViiSummary(
  fromDate?: string,
  toDate?: string
) {
  const context = await getOperatorContext();
  const { data, error } = await supabase.rpc('get_naac_criterion_vii_summary', {
    p_university_id: context.universityId,
    p_from_date: fromDate ?? null,
    p_to_date: toDate ?? null,
  });

  if (error) {
    throw new Error(`Could not load Criterion VII summary: ${error.message}`);
  }
  return data as {
    utility_totals: Record<string, number>;
    open_waste_flags: number;
    resolved_waste_flags: number;
  };
}
export type LostFoundFeedItem = {
  item_id: string;
  university_id: string;
  report_kind: 'lost' | 'found';
  category: LostFoundCategory;
  title: string;
  public_description: string;
  building: string;
  event_date: string;
  status: string;
  created_at: string;
};

export type ShiftHandoverRecord = {
  id: string;
  crew_domain: ShiftCrewDomain;
  shift_label: 'morning' | 'evening' | 'night';
  building: string;
  open_urgent_count: number;
  keys_handed_over_note: string | null;
  incident_summary: string;
  status: string;
  created_at: string;
};

export async function getRecentShiftHandovers(): Promise<ShiftHandoverRecord[]> {
  const context = await getOperatorContext();
  const { data, error } = await supabase
    .from('shift_handovers')
    .select(
      'id, crew_domain, shift_label, building, open_urgent_count, keys_handed_over_note, incident_summary, status, created_at'
    )
    .eq('university_id', context.universityId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    throw new Error(`Could not load shift handovers: ${error.message}`);
  }
  return (data ?? []) as ShiftHandoverRecord[];
}