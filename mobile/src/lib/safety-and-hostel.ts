import { getOperatorContext } from '@/lib/operations';
import { supabase } from '@/lib/supabase';

export const ANTI_RAGGING_HELPLINE = '1800-180-5522';

export type AntiRaggingChannel =
  | 'in_app'
  | 'online_harassment'
  | 'whatsapp_screenshot'
  | 'hostel_patrol';

export type OutpassType = 'day_outpass' | 'overnight_leave' | 'class_hour_leave';

export async function submitAntiRaggingReport(input: {
  universityId: string;
  campusId?: string | null;
  channel: AntiRaggingChannel;
  incidentType: string;
  isPenalOffence: boolean;
  accusedDepartment?: string;
  locationSummary?: string;
  summary: string;
  evidenceStoragePaths?: string[];
  exifStripped?: boolean;
}): Promise<string> {
  const { data, error } = await supabase.rpc('report_anti_ragging_case', {
    p_university_id: input.universityId,
    p_campus_id: input.campusId ?? null,
    p_channel: input.channel,
    p_incident_type: input.incidentType.trim() || 'harassment',
    p_is_penal_offence: input.isPenalOffence,
    p_accused_department: input.accusedDepartment?.trim() || null,
    p_location_summary: input.locationSummary?.trim() || null,
    p_summary: input.summary.trim(),
    p_evidence_storage_paths: input.evidenceStoragePaths ?? [],
    p_exif_stripped: input.exifStripped ?? false,
  });

  if (error) {
    throw new Error(`Could not file safety report: ${error.message}`);
  }

  return String(data ?? '');
}

export async function upsertAntiRaggingUndertaking(input: {
  universityId: string;
  campusId?: string | null;
  academicYear: string;
  hostelBlock?: string;
  externalReferenceCode?: string;
  studentSigned: boolean;
}): Promise<void> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to record your undertaking.');
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('anti_ragging_undertakings').upsert(
    {
      university_id: input.universityId,
      campus_id: input.campusId ?? null,
      user_id: user.id,
      academic_year: input.academicYear.trim(),
      hostel_block: input.hostelBlock?.trim() || null,
      external_reference_code: input.externalReferenceCode?.trim() || null,
      student_signed_at: input.studentSigned ? nowIso : null,
      status: input.studentSigned ? 'student_signed' : 'pending',
      updated_at: nowIso,
    },
    { onConflict: 'university_id,user_id,academic_year' }
  );

  if (error) {
    throw new Error(`Could not save undertaking: ${error.message}`);
  }
}

export async function getComplianceVaultItems() {
  const context = await getOperatorContext();
  const { data, error } = await supabase
    .from('compliance_vault_items')
    .select(
      'id, framework, doc_type, title, reference_number, issued_on, expires_on, status'
    )
    .eq('university_id', context.universityId)
    .order('expires_on', { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(`Unable to load compliance vault: ${error.message}`);
  }
  return data ?? [];
}

export async function createHostelOutpass(input: {
  universityId: string;
  campusId?: string | null;
  hostelBlock: string;
  room: string;
  passType: OutpassType;
  reason: string;
  departAtIso: string;
  expectedReturnAtIso: string;
}): Promise<string> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to request an outpass.');
  }

  const { data, error } = await supabase
    .from('hostel_outpasses')
    .insert({
      university_id: input.universityId,
      campus_id: input.campusId ?? null,
      student_id: user.id,
      hostel_block: input.hostelBlock.trim(),
      room: input.room.trim(),
      pass_type: input.passType,
      reason: input.reason.trim(),
      depart_at: input.departAtIso,
      expected_return_at: input.expectedReturnAtIso,
      requires_academic_hod_approval: input.passType === 'class_hour_leave',
      status: 'pending',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not submit outpass: ${error.message}`);
  }

  return data.id;
}

export async function createRoomChangeRequest(input: {
  universityId: string;
  campusId?: string | null;
  currentBlock: string;
  currentRoom: string;
  requestedBlock: string;
  requestedRoom?: string;
  roommateImpactNote?: string;
  reason: string;
}): Promise<string> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to request a room change.');
  }

  const { data, error } = await supabase
    .from('room_change_requests')
    .insert({
      university_id: input.universityId,
      campus_id: input.campusId ?? null,
      student_id: user.id,
      current_block: input.currentBlock.trim(),
      current_room: input.currentRoom.trim(),
      requested_block: input.requestedBlock.trim(),
      requested_room: input.requestedRoom?.trim() || null,
      roommate_impact_note: input.roommateImpactNote?.trim() || null,
      reason: input.reason.trim(),
      status: 'pending',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Could not submit room change request: ${error.message}`);
  }

  return data.id;
}
export type ComplianceFramework =
  | 'AICTE_EOA'
  | 'EVC_INSPECTION'
  | 'FIRE_SAFETY_NOC'
  | 'UGC_SAFETY'
  | 'ELECTRICAL_AUDIT';

export type ComplianceVaultItem = {
  id: string;
  framework: ComplianceFramework;
  doc_type: string;
  title: string;
  reference_number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  status: string;
};

export type ComplianceDrillLog = {
  id: string;
  drill_type: string;
  building: string;
  conducted_at: string;
  participants_count: number | null;
  notes: string | null;
};

export type HostelOutpassRecord = {
  id: string;
  student_id: string;
  hostel_block: string;
  room: string;
  pass_type: OutpassType;
  reason: string;
  depart_at: string;
  expected_return_at: string;
  actual_return_at: string | null;
  requires_academic_hod_approval: boolean;
  status: string;
  created_at: string;
};

export type NightRollExceptionRecord = {
  id: string;
  student_id: string;
  hostel_block: string;
  room: string;
  roll_date: string;
  reason: string;
  escalated_to_warden: boolean;
  resolved_at: string | null;
  notes: string | null;
  created_at: string;
};

export async function createComplianceVaultItem(input: {
  framework: ComplianceFramework;
  docType: string;
  title: string;
  referenceNumber?: string;
  issuedOn?: string;
  expiresOn?: string;
}): Promise<void> {
  const context = await getOperatorContext();
  const title = input.title.trim();
  const docType = input.docType.trim();

  if (title.length < 3 || docType.length < 2) {
    throw new Error('Provide both a document type and title.');
  }

  const { error } = await supabase.from('compliance_vault_items').insert({
    university_id: context.universityId,
    campus_id: context.campusId,
    framework: input.framework,
    doc_type: docType,
    title,
    reference_number: input.referenceNumber?.trim() || null,
    issued_on: input.issuedOn?.trim() || null,
    expires_on: input.expiresOn?.trim() || null,
    status: 'active',
    created_by: context.userId,
  });

  if (error) {
    throw new Error(`Could not add compliance record: ${error.message}`);
  }
}

export async function getComplianceDrillLogs(): Promise<ComplianceDrillLog[]> {
  const context = await getOperatorContext();
  const { data, error } = await supabase
    .from('compliance_drill_logs')
    .select('id, drill_type, building, conducted_at, participants_count, notes')
    .eq('university_id', context.universityId)
    .order('conducted_at', { ascending: false })
    .limit(25);

  if (error) {
    throw new Error(`Unable to load drill logs: ${error.message}`);
  }

  return (data ?? []) as ComplianceDrillLog[];
}

export async function createComplianceDrillLog(input: {
  drillType: string;
  building: string;
  participantsCount?: number | null;
  notes?: string;
}): Promise<void> {
  const context = await getOperatorContext();
  const building = input.building.trim();

  if (building.length < 2) {
    throw new Error('Building / block is required for drill logs.');
  }

  const { error } = await supabase.from('compliance_drill_logs').insert({
    university_id: context.universityId,
    campus_id: context.campusId,
    drill_type: input.drillType.trim() || 'fire_evacuation',
    building,
    participants_count:
      typeof input.participantsCount === 'number' && input.participantsCount >= 0
        ? input.participantsCount
        : null,
    notes: input.notes?.trim() || null,
    recorded_by: context.userId,
  });

  if (error) {
    throw new Error(`Could not save drill log: ${error.message}`);
  }
}

export async function getHostelOutpassesForReview(): Promise<
  HostelOutpassRecord[]
> {
  const context = await getOperatorContext();
  const { data, error } = await supabase
    .from('hostel_outpasses')
    .select(
      'id, student_id, hostel_block, room, pass_type, reason, depart_at, expected_return_at, actual_return_at, requires_academic_hod_approval, status, created_at'
    )
    .eq('university_id', context.universityId)
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) {
    throw new Error(`Unable to load hostel outpasses: ${error.message}`);
  }

  return (data ?? []) as HostelOutpassRecord[];
}

export async function transitionHostelOutpass(
  outpassId: string,
  newStatus: 'approved' | 'rejected' | 'checked_out' | 'returned'
): Promise<void> {
  const context = await getOperatorContext();
  const nowIso = new Date().toISOString();

  const patch: Record<string, unknown> = {
    status: newStatus,
    reviewed_by: context.userId,
    reviewed_at: nowIso,
  };

  if (newStatus === 'returned') {
    patch.actual_return_at = nowIso;
  }

  const { error } = await supabase
    .from('hostel_outpasses')
    .update(patch)
    .eq('id', outpassId)
    .eq('university_id', context.universityId);

  if (error) {
    throw new Error(`Could not update outpass: ${error.message}`);
  }
}

export async function getNightRollExceptions(): Promise<
  NightRollExceptionRecord[]
> {
  const context = await getOperatorContext();
  const { data, error } = await supabase
    .from('night_roll_exceptions')
    .select(
      'id, student_id, hostel_block, room, roll_date, reason, escalated_to_warden, resolved_at, notes, created_at'
    )
    .eq('university_id', context.universityId)
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) {
    throw new Error(`Unable to load night-roll exceptions: ${error.message}`);
  }

  return (data ?? []) as NightRollExceptionRecord[];
}

export async function logNightRollException(input: {
  studentId: string;
  hostelBlock: string;
  room: string;
  reason: 'missing_return' | 'unlogged_absence' | 'late_check_in';
  escalateToWarden: boolean;
  notes?: string;
}): Promise<void> {
  const context = await getOperatorContext();
  const studentId = input.studentId.trim();

  if (!studentId) {
    throw new Error('Student user ID is required.');
  }

  const { error } = await supabase.from('night_roll_exceptions').insert({
    university_id: context.universityId,
    campus_id: context.campusId,
    student_id: studentId,
    hostel_block: input.hostelBlock.trim(),
    room: input.room.trim(),
    reason: input.reason,
    escalated_to_warden: input.escalateToWarden,
    notes: input.notes?.trim() || null,
    logged_by: context.userId,
  });

  if (error) {
    throw new Error(`Could not log night-roll exception: ${error.message}`);
  }
}

export async function resolveNightRollException(
  exceptionId: string
): Promise<void> {
  const context = await getOperatorContext();
  const { error } = await supabase
    .from('night_roll_exceptions')
    .update({ resolved_at: new Date().toISOString() })
    .eq('id', exceptionId)
    .eq('university_id', context.universityId);

  if (error) {
    throw new Error(`Could not resolve exception: ${error.message}`);
  }
}
export type CampusStudentOption = {
  userId: string;
  fullName: string;
};

export async function getActiveCampusStudents(): Promise<CampusStudentOption[]> {
  const context = await getOperatorContext();

  const { data: memberships, error: memError } = await supabase
    .from('university_memberships')
    .select('user_id')
    .eq('university_id', context.universityId)
    .eq('role', 'student')
    .eq('status', 'active')
    .limit(60);

  if (memError || !memberships?.length) {
    return [];
  }

  const userIds = Array.from(
    new Set(memberships.map((row) => row.user_id).filter(Boolean))
  );

  if (userIds.length === 0) {
    return [];
  }

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', userIds);

  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id, p.full_name?.trim() || 'Campus Student'])
  );

  return userIds.map((userId) => ({
    userId,
    fullName: nameById.get(userId) ?? 'Campus Student',
  }));
}
export type StudentScope = {
  userId: string;
  universityId: string;
  campusId: string | null;
};

export type MyHostelOutpass = {
  id: string;
  hostel_block: string;
  room: string;
  pass_type: OutpassType;
  reason: string;
  depart_at: string;
  expected_return_at: string;
  requires_academic_hod_approval: boolean;
  status: string;
  created_at: string;
};

export type MyRoomChangeRequest = {
  id: string;
  current_block: string;
  current_room: string;
  requested_block: string;
  requested_room: string | null;
  roommate_impact_note: string | null;
  reason: string;
  status: string;
  created_at: string;
};

export async function getCurrentStudentScope(): Promise<StudentScope> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to continue.');
  }

  const { data: memberships, error: membershipError } = await supabase
    .from('university_memberships')
    .select('university_id, campus_id, is_default')
    .eq('user_id', user.id)
    .eq('status', 'active');

  if (membershipError) {
    throw new Error(membershipError.message);
  }

  const rows = (memberships ?? []) as {
    university_id: string;
    campus_id: string | null;
    is_default: boolean | null;
  }[];

  const active = rows.find((m) => m.is_default === true) ?? rows[0];
  if (!active) {
    throw new Error('No active campus membership found.');
  }

  return {
    userId: user.id,
    universityId: active.university_id,
    campusId: active.campus_id,
  };
}

export async function getMyHostelOutpasses(): Promise<MyHostelOutpass[]> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('hostel_outpasses')
    .select(
      'id, hostel_block, room, pass_type, reason, depart_at, expected_return_at, requires_academic_hod_approval, status, created_at'
    )
    .eq('university_id', scope.universityId)
    .eq('student_id', scope.userId)
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    throw new Error(`Unable to load your outpasses: ${error.message}`);
  }
  return (data ?? []) as MyHostelOutpass[];
}

export async function getMyRoomChangeRequests(): Promise<MyRoomChangeRequest[]> {
  const scope = await getCurrentStudentScope();
  const { data, error } = await supabase
    .from('room_change_requests')
    .select(
      'id, current_block, current_room, requested_block, requested_room, roommate_impact_note, reason, status, created_at'
    )
    .eq('university_id', scope.universityId)
    .eq('student_id', scope.userId)
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    throw new Error(`Unable to load room change requests: ${error.message}`);
  }
  return (data ?? []) as MyRoomChangeRequest[];
}