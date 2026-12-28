import { getOperatorContext } from '@/lib/operations';
import { supabase } from '@/lib/supabase';

export const CURRENT_DPDP_POLICY_VERSION = 'dpdp-2026-v1';
export const CURRENT_CONSENT_PURPOSE = 'campus_service_operations';

export type AnnouncementSeverity = 'info' | 'warning' | 'outage';

export type CampusAnnouncement = {
  id: string;
  universityId: string;
  campusId: string | null;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  affectedArea: string;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
};

export type CampusAsset = {
  id: string;
  universityId: string;
  campusId: string | null;
  defaultServiceId: string | null;
  qrCode: string;
  assetName: string;
  building: string;
  room: string;
  category: string;
};

type RawAnnouncementRow = {
  id: string;
  university_id: string;
  campus_id: string | null;
  title: string;
  body: string;
  severity: string;
  affected_area: string | null;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
};

function mapAnnouncement(row: RawAnnouncementRow): CampusAnnouncement {
  const severity: AnnouncementSeverity =
    row.severity === 'outage' || row.severity === 'warning'
      ? row.severity
      : 'info';

  return {
    id: row.id,
    universityId: row.university_id,
    campusId: row.campus_id,
    title: row.title,
    body: row.body,
    severity,
    affectedArea: row.affected_area ?? '',
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export async function hasCurrentUserConsent(
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('consent_records')
    .select('granted, revoked_at')
    .eq('user_id', userId)
    .eq('policy_version', CURRENT_DPDP_POLICY_VERSION)
    .eq('purpose', CURRENT_CONSENT_PURPOSE)
    .order('granted_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to verify privacy consent: ${error.message}`);
  }

  return Boolean(data && data.granted === true && data.revoked_at === null);
}

export async function recordCurrentUserConsent(
  granted: boolean
): Promise<string> {
  const { data, error } = await supabase.rpc('record_user_consent', {
    p_policy_version: CURRENT_DPDP_POLICY_VERSION,
    p_purpose: CURRENT_CONSENT_PURPOSE,
    p_granted: granted,
  });

  if (error) {
    throw new Error(error.message || 'Could not save consent preference.');
  }

  return String(data ?? '');
}

export async function getActiveAnnouncements(): Promise<CampusAnnouncement[]> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const { data, error } = await supabase
    .from('campus_announcements')
    .select(
      'id, university_id, campus_id, title, body, severity, affected_area, starts_at, ends_at, is_active, created_at'
    )
    .eq('is_active', true)
    .order('starts_at', { ascending: false })
    .limit(10);

  if (error || !data) {
    return [];
  }

  const nowMs = Date.now();
  return (data as RawAnnouncementRow[])
    .filter((row) => !row.ends_at || new Date(row.ends_at).getTime() > nowMs)
    .map(mapAnnouncement);
}

export async function getAdminAnnouncements(): Promise<CampusAnnouncement[]> {
  const context = await getOperatorContext();

  const { data, error } = await supabase
    .from('campus_announcements')
    .select(
      'id, university_id, campus_id, title, body, severity, affected_area, starts_at, ends_at, is_active, created_at'
    )
    .eq('university_id', context.universityId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Unable to load announcements: ${error.message}`);
  }

  return ((data ?? []) as RawAnnouncementRow[]).map(mapAnnouncement);
}

export async function createCampusAnnouncement(input: {
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  affectedArea?: string;
  durationHours?: number;
}): Promise<CampusAnnouncement> {
  const context = await getOperatorContext();
  const title = input.title.trim();
  const body = input.body.trim();

  if (title.length < 3) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (body.length < 5) {
    throw new Error('Announcement details must be at least 5 characters.');
  }

  const endsAt =
    input.durationHours && input.durationHours > 0
      ? new Date(Date.now() + input.durationHours * 3_600_000).toISOString()
      : null;

  const { data, error } = await supabase
    .from('campus_announcements')
    .insert({
      university_id: context.universityId,
      campus_id: context.campusId,
      title,
      body,
      severity: input.severity,
      affected_area: input.affectedArea?.trim() || null,
      ends_at: endsAt,
      is_active: true,
      created_by: context.userId,
    })
    .select(
      'id, university_id, campus_id, title, body, severity, affected_area, starts_at, ends_at, is_active, created_at'
    )
    .single();

  if (error) {
    throw new Error(`Could not publish announcement: ${error.message}`);
  }

  return mapAnnouncement(data as RawAnnouncementRow);
}

export async function setAnnouncementActive(
  announcementId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('campus_announcements')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', announcementId);

  if (error) {
    throw new Error(`Could not update announcement: ${error.message}`);
  }
}

export async function lookupCampusAssetByQr(
  qrCode: string
): Promise<CampusAsset | null> {
  const cleaned = qrCode.trim();
  if (!cleaned) return null;

  const { data, error } = await supabase
    .from('campus_assets')
    .select(
      'id, university_id, campus_id, default_service_id, qr_code, asset_name, building, room, category'
    )
    .eq('qr_code', cleaned)
    .eq('is_active', true)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not look up QR asset: ${error.message}`);
  }

  if (!data) return null;

  const row = data as {
    id: string;
    university_id: string;
    campus_id: string | null;
    default_service_id: string | null;
    qr_code: string;
    asset_name: string;
    building: string;
    room: string | null;
    category: string | null;
  };

  return {
    id: row.id,
    universityId: row.university_id,
    campusId: row.campus_id,
    defaultServiceId: row.default_service_id,
    qrCode: row.qr_code,
    assetName: row.asset_name,
    building: row.building,
    room: row.room ?? '',
    category: row.category ?? '',
  };
}
export type SharedCampusIssue = {
  requestId: string;
  universityId: string;
  campusId: string | null;
  serviceName: string;
  title: string;
  building: string;
  room: string;
  priority: 'Low' | 'Normal' | 'Urgent';
  rawStatus: string;
  createdAt: string;
  upvoteCount: number;
  viewerHasUpvoted: boolean;
};

type SharedIssueRpcRow = {
  request_id: string;
  university_id: string;
  campus_id: string | null;
  service_name: string;
  title: string;
  building: string;
  room: string | null;
  priority: string;
  status: string;
  created_at: string;
  upvote_count: number | string;
  viewer_has_upvoted: boolean | null;
};

export async function getSharedCampusIssues(
  campusId?: string | null
): Promise<SharedCampusIssue[]> {
  const { data, error } = await supabase.rpc('get_campus_shared_issues', {
    p_campus_id: campusId ?? null,
    p_limit: 40,
  });

  if (error) {
    throw new Error(`Unable to load shared campus issues: ${error.message}`);
  }

  return ((data ?? []) as SharedIssueRpcRow[]).map((row) => ({
    requestId: row.request_id,
    universityId: row.university_id,
    campusId: row.campus_id,
    serviceName: row.service_name,
    title: row.title,
    building: row.building,
    room: row.room ?? '',
    priority:
      row.priority === 'urgent'
        ? 'Urgent'
        : row.priority === 'low'
          ? 'Low'
          : 'Normal',
    rawStatus: row.status,
    createdAt: row.created_at,
    upvoteCount: Number(row.upvote_count ?? 0),
    viewerHasUpvoted: Boolean(row.viewer_has_upvoted),
  }));
}

export async function toggleRequestUpvote(params: {
  requestId: string;
  universityId: string;
  currentlyUpvoted: boolean;
}): Promise<boolean> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to upvote campus issues.');
  }

  if (params.currentlyUpvoted) {
    const { error } = await supabase
      .from('request_upvotes')
      .delete()
      .eq('request_id', params.requestId)
      .eq('user_id', user.id);

    if (error) {
      throw new Error(`Could not remove upvote: ${error.message}`);
    }
    return false;
  }

  const { error } = await supabase.from('request_upvotes').insert({
    university_id: params.universityId,
    request_id: params.requestId,
    user_id: user.id,
  });

  if (error) {
    if (error.code === '23505') {
      return true;
    }
    throw new Error(`Could not upvote issue: ${error.message}`);
  }

  return true;
}