import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';

const MAX_IMAGE_SIZE = 15 * 1024 * 1024;

export type RequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Awaiting Confirmation'
  | 'Completed'
  | 'Disputed'
  | 'Rejected'
  | 'Cancelled';

export type ServiceRequest = {
  id: string;
  title: string;
  service: string;
  description: string;
  building: string;
  room: string;
  priority: 'Low' | 'Normal' | 'Urgent';
  status: RequestStatus;
  photoAttached: boolean;
  createdAt: string;
};

type DatabaseRequest = {
  id: string;
  student_id: string;
  university_id: string;
  service_id: string;
  title: string;
  description: string;
  building: string;
  room: string | null;
  priority: string;
  status: string;
  created_at: string;
};

const statusMap: Record<string, RequestStatus> = {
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

function mapRequest(
  request: DatabaseRequest,
  serviceName: string
): ServiceRequest {
  return {
    id: request.id,
    title: request.title,
    service: serviceName,
    description: request.description,
    building: request.building,
    room: request.room ?? '',
    priority:
      request.priority === 'urgent'
        ? 'Urgent'
        : request.priority === 'low'
          ? 'Low'
          : 'Normal',
    status: statusMap[request.status] ?? 'Submitted',
    photoAttached: false,
    createdAt: request.created_at,
  };
}

async function getCurrentStudentContext() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to access service requests.');
  }

  const { data: membership, error: membershipError } = await supabase
    .from('university_memberships')
    .select('university_id, role, status')
    .eq('user_id', user.id)
    .eq('role', 'student')
    .eq('status', 'active')
    .eq('is_default', true)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw new Error(membershipError.message);
  }

  if (!membership) {
    throw new Error('No active student university membership found.');
  }

  return {
    userId: user.id,
    universityId: membership.university_id,
  };
}

export async function getServices() {
  const { universityId } = await getCurrentStudentContext();

  const { data, error } = await supabase
    .from('services')
    .select('id, name, category, description')
    .eq('university_id', universityId)
    .eq('is_active', true)
    .order('name');

  if (error) {
    throw new Error(`Unable to load services: ${error.message}`);
  }

  return data ?? [];
}

export async function saveRequest(
  request: Omit<ServiceRequest, 'id' | 'status' | 'createdAt'>
): Promise<ServiceRequest> {
  const { userId, universityId } = await getCurrentStudentContext();

  const { data: services, error: serviceError } = await supabase
    .from('services')
    .select('id, name, category')
    .eq('university_id', universityId)
    .eq('is_active', true);

  if (serviceError) {
    throw new Error(`Unable to load services: ${serviceError.message}`);
  }

  const normalizedService = request.service.trim().toLowerCase();

  const selectedService = (services ?? []).find(
    (item) =>
      item.name.trim().toLowerCase() === normalizedService ||
      (item.category ?? '').trim().toLowerCase() === normalizedService
  );

  if (!selectedService) {
    throw new Error(
      `The service "${request.service}" is not available. Please select a service from the current university catalogue.`
    );
  }

  // Diagnostic: compare the authenticated user and the exact values
  // against the service_requests INSERT policy before submitting.
  const {
    data: { user: authenticatedUser },
    error: currentUserError,
  } = await supabase.auth.getUser();

  if (currentUserError || !authenticatedUser) {
    throw new Error('Your session expired. Please sign in again.');
  }

  const insertPayload = {
    university_id: universityId,
    student_id: userId,
    service_id: selectedService.id,
    title: request.title.trim(),
    description: request.description.trim(),
    building: request.building.trim(),
    room: request.room.trim() || null,
    priority: request.priority.toLowerCase(),
    status: 'submitted',
  };

  console.log('REQUEST SUBMISSION DIAGNOSTIC:', {
    authenticated_user_id: authenticatedUser.id,
    payload_student_id: insertPayload.student_id,
    student_id_matches_auth: insertPayload.student_id === authenticatedUser.id,
    university_id: insertPayload.university_id,
    service_id: insertPayload.service_id,
    selected_service_name: selectedService.name,
    selected_service_category: selectedService.category,
    status: insertPayload.status,
    priority: insertPayload.priority,
  });

  const { data, error } = await supabase
    .from('service_requests')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error) {
    console.error('REQUEST INSERT FAILED:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });

    throw new Error(
      `Request submission failed: ${error.message}` +
        (error.details ? ` Details: ${error.details}` : '') +
        (error.hint ? ` Hint: ${error.hint}` : '')
    );
  }

  return mapRequest(data as DatabaseRequest, selectedService.name);
}

export async function uploadIssuePhoto(
  requestId: string,
  base64: string,
  mimeType: string,
  fileExtension: string
): Promise<string> {
  const { userId, universityId } = await getCurrentStudentContext();

  if (!base64) {
    throw new Error('Image data is missing.');
  }

  const normalizedMime = mimeType.toLowerCase();

  const allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ];

  if (!allowedMimeTypes.includes(normalizedMime)) {
    throw new Error('Only JPEG, PNG and WebP images are supported.');
  }

  const imageBuffer = decode(base64);

  if (imageBuffer.byteLength > MAX_IMAGE_SIZE) {
    throw new Error('Image must be smaller than 15 MB.');
  }

  const safeExtension = fileExtension
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  if (!['jpg', 'jpeg', 'png', 'webp'].includes(safeExtension)) {
    throw new Error('Unsupported image file extension.');
  }

  const storagePath =
    `${universityId}/${requestId}/${userId}/issue_${Date.now()}.${safeExtension}`;

  const { error: uploadError } = await supabase.storage
    .from('request-evidence')
    .upload(storagePath, imageBuffer, {
      contentType: normalizedMime,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { error: attachmentError } = await supabase
    .from('request_attachments')
    .insert({
      university_id: universityId,
      request_id: requestId,
      uploaded_by: userId,
      attachment_type: 'issue',
      storage_path: storagePath,
    });

  if (attachmentError) {
    await supabase.storage
      .from('request-evidence')
      .remove([storagePath]);

    throw new Error(
      `Image record could not be saved: ${attachmentError.message}`
    );
  }

  return storagePath;
}

export async function getRequests(): Promise<ServiceRequest[]> {
  const { userId, universityId } = await getCurrentStudentContext();

  const { data: requests, error } = await supabase
    .from('service_requests')
    .select('*')
    .eq('university_id', universityId)
    .eq('student_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Unable to load requests: ${error.message}`);
  }

  if (!requests?.length) {
    return [];
  }

  const { data: services, error: serviceError } = await supabase
    .from('services')
    .select('id, name')
    .eq('university_id', universityId);

  if (serviceError) {
    throw new Error(`Unable to load service names: ${serviceError.message}`);
  }

  const serviceNames = new Map(
    (services ?? []).map((service) => [service.id, service.name])
  );

  return (requests as DatabaseRequest[]).map((request) =>
    mapRequest(
      request,
      serviceNames.get(request.service_id) ?? 'Campus service'
    )
  );
}

export async function getRequestById(
  id: string
): Promise<ServiceRequest | undefined> {
  const requests = await getRequests();
  return requests.find((request) => request.id === id);
}
