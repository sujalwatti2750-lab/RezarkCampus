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