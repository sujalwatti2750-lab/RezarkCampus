import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';

export type RawRequestStatus =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_confirmation'
  | 'completed'
  | 'disputed'
  | 'rejected'
  | 'cancelled';

export type PriorityLevel = 'Low' | 'Normal' | 'Urgent';

export type OperatorContext = {
  userId: string;
  universityId: string;
  campusId: string | null;
  role: 'admin' | 'university_operator' | 'staff';
};

export type ProfessionalContext = {
  userId: string;
  membershipId: string;
  universityId: string;
  campusId: string | null;
};

export type EligibleProfessional = {
  membershipId: string;
  userId: string;
  fullName: string;
  campusId: string | null;
};

export type OperationalRequest = {
  id: string;
  universityId: string;
  campusId: string | null;
  serviceId: string;
  serviceName: string;
  studentId: string;
  studentName: string;
  title: string;
  description: string;
  building: string;
  room: string;
  priority: PriorityLevel;
  rawStatus: RawRequestStatus;
  statusLabel: string;
  createdAt: string;
  assignedProfessionalMembershipId: string | null;
  assignedProfessionalName: string | null;
};

export type RequestAttachmentPhoto = {
  id: string;
  attachmentType: string;
  signedUrl: string;
};

export type AdminRequestsPayload = {
  context: OperatorContext;
  requests: OperationalRequest[];
  professionals: EligibleProfessional[];
};

export type ProfessionalRequestsPayload = {
  context: ProfessionalContext;
  requests: OperationalRequest[];
};

type RawServiceRequestRow = {
  id: string;
  university_id: string;
  campus_id: string | null;
  student_id: string;
  service_id: string;
  title: string;
  description: string;
  building: string;
  room: string | null;
  priority: string;
  status: string;
  created_at: string;
};

const STATUS_LABELS: Record<RawRequestStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  approved: 'Approved',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  awaiting_confirmation: 'Awaiting Confirmation',
  completed: 'Completed',
  disputed: 'Disputed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export function formatRequestStatus(status: string): string {
  return STATUS_LABELS[status as RawRequestStatus] ?? 'Submitted';
}

export function normalizePriority(
  priority: string | null | undefined
): PriorityLevel {
  const value = (priority ?? '').toLowerCase();
  if (value === 'urgent') return 'Urgent';
  if (value === 'low') return 'Low';
  return 'Normal';
}

export function formatShortId(id: string): string {
  return `REQ-${id.slice(0, 8).toUpperCase()}`;
}

export function formatLocation(building: string, room: string): string {
  const cleanBuilding = building.trim();
  const cleanRoom = room.trim();
  if (cleanBuilding && cleanRoom) {
    return `${cleanBuilding} \u00B7 Room ${cleanRoom}`;
  }
  return cleanBuilding || cleanRoom || 'Campus location';
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('Please sign in to continue.');
  }
  return user.id;
}

export async function getOperatorContext(): Promise<OperatorContext> {
  const userId = await getAuthenticatedUserId();

  const { data, error } = await supabase
    .from('university_memberships')
    .select('university_id, campus_id, role, status, is_default')
    .eq('user_id', userId)
    .eq('status', 'active')
    .in('role', ['admin', 'university_operator', 'staff']);

  if (error) {
    throw new Error(`Unable to verify operator access: ${error.message}`);
  }

  const memberships = (data ?? []) as {
    university_id: string;
    campus_id: string | null;
    role: 'admin' | 'university_operator' | 'staff';
    is_default: boolean | null;
  }[];

  if (memberships.length === 0) {
    throw new Error('No active university operator membership found.');
  }

  const priority: Record<OperatorContext['role'], number> = {
    admin: 0,
    university_operator: 1,
    staff: 2,
  };

  const selected =
    memberships.find((item) => item.is_default === true) ??
    [...memberships].sort((a, b) => priority[a.role] - priority[b.role])[0];

  return {
    userId,
    universityId: selected.university_id,
    campusId: selected.campus_id,
    role: selected.role,
  };
}

export async function getProfessionalContext(): Promise<ProfessionalContext> {
  const userId = await getAuthenticatedUserId();

  const { data, error } = await supabase
    .from('university_memberships')
    .select('id, university_id, campus_id, is_default')
    .eq('user_id', userId)
    .eq('role', 'professional')
    .eq('status', 'active');

  if (error) {
    throw new Error(
      `Unable to verify professional membership: ${error.message}`
    );
  }

  const memberships = (data ?? []) as {
    id: string;
    university_id: string;
    campus_id: string | null;
    is_default: boolean | null;
  }[];

  if (memberships.length === 0) {
    throw new Error('No active professional university membership found.');
  }

  const selected =
    memberships.find((item) => item.is_default === true) ?? memberships[0];

  return {
    userId,
    membershipId: selected.id,
    universityId: selected.university_id,
    campusId: selected.campus_id,
  };
}

async function fetchProfileNames(userIds: string[]) {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const names: Record<string, string> = {};
  if (uniqueIds.length === 0) return names;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', uniqueIds);

  if (error || !data) {
    return names;
  }

  for (const row of data as { id: string; full_name: string | null }[]) {
    if (row.full_name?.trim()) {
      names[row.id] = row.full_name.trim();
    }
  }
  return names;
}

export async function getAdminRequestsData(): Promise<AdminRequestsPayload> {
  const context = await getOperatorContext();

  const [requestsRes, servicesRes, assignmentsRes, prosRes] = await Promise.all([
    supabase
      .from('service_requests')
      .select(
        'id, university_id, campus_id, student_id, service_id, title, description, building, room, priority, status, created_at'
      )
      .eq('university_id', context.universityId)
      .order('created_at', { ascending: false }),
    supabase
      .from('services')
      .select('id, name')
      .eq('university_id', context.universityId),
    supabase
      .from('request_assignments')
      .select('request_id, professional_membership_id, assignment_status')
      .eq('university_id', context.universityId)
      .eq('assignment_status', 'active'),
    supabase
      .from('university_memberships')
      .select('id, user_id, campus_id')
      .eq('university_id', context.universityId)
      .eq('role', 'professional')
      .eq('status', 'active'),
  ]);

  if (requestsRes.error) {
    throw new Error(
      `Unable to load service requests: ${requestsRes.error.message}`
    );
  }

  const rawRequests = (requestsRes.data ?? []) as RawServiceRequestRow[];

  const serviceNames: Record<string, string> = {};
  for (const s of (servicesRes.data ?? []) as { id: string; name: string }[]) {
    serviceNames[s.id] = s.name;
  }

  const proMemberships = (prosRes.data ?? []) as {
    id: string;
    user_id: string;
    campus_id: string | null;
  }[];

  const activeAssignments: Record<string, string> = {};
  for (const row of (assignmentsRes.data ?? []) as {
    request_id: string;
    professional_membership_id: string;
  }[]) {
    activeAssignments[row.request_id] = row.professional_membership_id;
  }

  const profileNames = await fetchProfileNames([
    ...rawRequests.map((r) => r.student_id),
    ...proMemberships.map((p) => p.user_id),
  ]);

  const professionals: EligibleProfessional[] = proMemberships.map((pro) => ({
    membershipId: pro.id,
    userId: pro.user_id,
    fullName:
      profileNames[pro.user_id] ??
      `Professional (${pro.user_id.slice(0, 6).toUpperCase()})`,
    campusId: pro.campus_id,
  }));

  const proNameByMembership: Record<string, string> = {};
  for (const pro of professionals) {
    proNameByMembership[pro.membershipId] = pro.fullName;
  }

  const requests: OperationalRequest[] = rawRequests.map((req) => {
    const rawStatus = (req.status as RawRequestStatus) || 'submitted';
    const assignedMembershipId = activeAssignments[req.id] ?? null;

    return {
      id: req.id,
      universityId: req.university_id,
      campusId: req.campus_id,
      serviceId: req.service_id,
      serviceName: serviceNames[req.service_id] ?? 'Campus Service',
      studentId: req.student_id,
      studentName:
        profileNames[req.student_id] ??
        `Student (${req.student_id.slice(0, 6).toUpperCase()})`,
      title: req.title,
      description: req.description,
      building: req.building,
      room: req.room ?? '',
      priority: normalizePriority(req.priority),
      rawStatus,
      statusLabel: formatRequestStatus(rawStatus),
      createdAt: req.created_at,
      assignedProfessionalMembershipId: assignedMembershipId,
      assignedProfessionalName: assignedMembershipId
        ? (proNameByMembership[assignedMembershipId] ?? 'Assigned professional')
        : null,
    };
  });

  return { context, requests, professionals };
}

export async function getProfessionalAssignedRequests(): Promise<ProfessionalRequestsPayload> {
  const context = await getProfessionalContext();

  const { data: assignments, error: assignmentError } = await supabase
    .from('request_assignments')
    .select('request_id')
    .eq('university_id', context.universityId)
    .eq('professional_membership_id', context.membershipId)
    .eq('assignment_status', 'active');

  if (assignmentError) {
    throw new Error(
      `Unable to load your assignments: ${assignmentError.message}`
    );
  }

  const requestIds = ((assignments ?? []) as { request_id: string }[]).map(
    (item) => item.request_id
  );

  if (requestIds.length === 0) {
    return { context, requests: [] };
  }

  const [requestsRes, servicesRes] = await Promise.all([
    supabase
      .from('service_requests')
      .select(
        'id, university_id, campus_id, student_id, service_id, title, description, building, room, priority, status, created_at'
      )
      .eq('university_id', context.universityId)
      .in('id', requestIds)
      .order('created_at', { ascending: false }),
    supabase
      .from('services')
      .select('id, name')
      .eq('university_id', context.universityId),
  ]);

  if (requestsRes.error) {
    throw new Error(
      `Unable to load assigned jobs: ${requestsRes.error.message}`
    );
  }

  const rawRequests = (requestsRes.data ?? []) as RawServiceRequestRow[];

  const serviceNames: Record<string, string> = {};
  for (const s of (servicesRes.data ?? []) as { id: string; name: string }[]) {
    serviceNames[s.id] = s.name;
  }

  const profileNames = await fetchProfileNames(
    rawRequests.map((r) => r.student_id)
  );

  const requests: OperationalRequest[] = rawRequests.map((req) => {
    const rawStatus = (req.status as RawRequestStatus) || 'assigned';
    return {
      id: req.id,
      universityId: req.university_id,
      campusId: req.campus_id,
      serviceId: req.service_id,
      serviceName: serviceNames[req.service_id] ?? 'Campus Service',
      studentId: req.student_id,
      studentName: profileNames[req.student_id] ?? 'Campus student',
      title: req.title,
      description: req.description,
      building: req.building,
      room: req.room ?? '',
      priority: normalizePriority(req.priority),
      rawStatus,
      statusLabel: formatRequestStatus(rawStatus),
      createdAt: req.created_at,
      assignedProfessionalMembershipId: context.membershipId,
      assignedProfessionalName: 'Assigned to you',
    };
  });

  return { context, requests };
}

export async function getRequestEvidencePhotos(
  requestId: string
): Promise<RequestAttachmentPhoto[]> {
  const { data, error } = await supabase
    .from('request_attachments')
    .select('id, attachment_type, storage_path')
    .eq('request_id', requestId);

  if (error || !data || data.length === 0) {
    return [];
  }

  const rows = data as {
    id: string;
    attachment_type: string | null;
    storage_path: string;
  }[];

  const signedResults = await Promise.all(
    rows.map(async (row) => {
      const { data: signed, error: signError } = await supabase.storage
        .from('request-evidence')
        .createSignedUrl(row.storage_path, 300);

      if (signError || !signed?.signedUrl) {
        return null;
      }

      return {
        id: row.id,
        attachmentType: row.attachment_type ?? 'issue',
        signedUrl: signed.signedUrl,
      };
    })
  );

  return signedResults.filter(
    (item): item is RequestAttachmentPhoto => item !== null
  );
}

export async function transitionRequestStatus(
  requestId: string,
  newStatus: RawRequestStatus,
  note?: string
): Promise<void> {
  const cleanNote = note?.trim() ? note.trim().slice(0, 1000) : null;

  const { error } = await supabase.rpc('transition_service_request', {
    p_request_id: requestId,
    p_new_status: newStatus,
    p_note: cleanNote,
  });

  if (error) {
    throw new Error(error.message || 'Status update failed.');
  }
}

export async function assignProfessionalToRequest(
  requestId: string,
  professionalMembershipId: string,
  currentStatus: RawRequestStatus,
  note?: string
): Promise<string> {
  const cleanNote = note?.trim() ? note.trim().slice(0, 1000) : null;

  // Backend RPC assign_request_to_professional requires status in ('approved', 'assigned').
  if (currentStatus === 'submitted' || currentStatus === 'under_review') {
    await transitionRequestStatus(
      requestId,
      'approved',
      'Approved during operator assignment'
    );
  }

  const { data, error } = await supabase.rpc('assign_request_to_professional', {
    p_request_id: requestId,
    p_professional_membership_id: professionalMembershipId,
    p_note: cleanNote,
  });

  if (error) {
    throw new Error(error.message || 'Professional assignment failed.');
  }

  return String(data ?? '');
}
export async function uploadCompletionPhoto(
  requestId: string,
  universityId: string,
  base64: string,
  mimeType: string,
  fileExtension: string
): Promise<string> {
  const userId = await getAuthenticatedUserId();

  if (!base64) {
    throw new Error('Completion photo data is missing.');
  }

  const normalizedMime = mimeType.toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(normalizedMime)) {
    throw new Error('Only JPEG, PNG, and WebP completion photos are allowed.');
  }

  const safeExtension = fileExtension.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(safeExtension)) {
    throw new Error('Unsupported completion photo extension.');
  }

  const imageBuffer = decode(base64);
  if (imageBuffer.byteLength > 15 * 1024 * 1024) {
    throw new Error('Completion photo must be smaller than 15 MB.');
  }

  const storagePath = `${universityId}/${requestId}/${userId}/completion_${Date.now()}.${safeExtension}`;

  const { error: uploadError } = await supabase.storage
    .from('request-evidence')
    .upload(storagePath, imageBuffer, {
      contentType: normalizedMime,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`After-photo upload failed: ${uploadError.message}`);
  }

  const { error: insertError } = await supabase
    .from('request_attachments')
    .insert({
      university_id: universityId,
      request_id: requestId,
      uploaded_by: userId,
      attachment_type: 'completion',
      storage_path: storagePath,
      mime_type: normalizedMime,
      file_size_bytes: imageBuffer.byteLength,
    });

  if (insertError) {
    await supabase.storage.from('request-evidence').remove([storagePath]);
    throw new Error(
      `Could not save completion photo record: ${insertError.message}`
    );
  }

  return storagePath;
}