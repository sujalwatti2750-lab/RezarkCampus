import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type ProfessionalProfileRow =
  Database['public']['Tables']['professional_profiles']['Row'];
export type ProfessionalCredentialRow =
  Database['public']['Tables']['professional_credentials']['Row'];
export type ProfessionalVerificationRow =
  Database['public']['Tables']['professional_verifications']['Row'];

export type ProfessionalCategory =
  | 'electrician'
  | 'plumber'
  | 'ac_technician'
  | 'mechanic'
  | 'software_developer'
  | 'designer'
  | 'teacher'
  | 'consultant'
  | 'healthcare'
  | 'other';

export type CredentialType =
  | 'licence'
  | 'registration'
  | 'certificate'
  | 'degree'
  | 'experience_letter'
  | 'portfolio'
  | 'reference';

export interface UpsertProfessionalProfileInput {
  profession: string;
  category: ProfessionalCategory;
  experienceYears?: number;
  serviceLocation?: string;
  qualificationSummary?: string;
  bio?: string;
}

export interface AddCredentialInput {
  professionalId: string;
  credentialType: CredentialType;
  issuingAuthority?: string;
  registrationNumber?: string; // Optional: not every profession requires one
  documentPath?: string;
  expiryDate?: string; // YYYY-MM-DD
}

export interface SubmitVerificationInput {
  professionalId: string;
  universityId?: string | null; // Optional: scope for university admin review
}

/**
 * Fetch the signed-in professional's profile, credentials, and verification history.
 */
export async function fetchMyProfessionalProfile(): Promise<{
  profile: ProfessionalProfileRow | null;
  credentials: ProfessionalCredentialRow[];
  verifications: ProfessionalVerificationRow[];
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Authentication required.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('professional_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message || 'Could not load professional profile.');
  }

  if (!profile) {
    return { profile: null, credentials: [], verifications: [] };
  }

  const [credRes, verRes] = await Promise.all([
    supabase
      .from('professional_credentials')
      .select('*')
      .eq('professional_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('professional_verifications')
      .select('*')
      .eq('professional_id', profile.id)
      .order('created_at', { ascending: false }),
  ]);

  if (credRes.error) {
    throw new Error(credRes.error.message || 'Could not load credentials.');
  }
  if (verRes.error) {
    throw new Error(verRes.error.message || 'Could not load verification history.');
  }

  return {
    profile,
    credentials: credRes.data ?? [],
    verifications: verRes.data ?? [],
  };
}

/**
 * Create or update the signed-in user's professional profile.
 * Always keeps verification_status in 'pending' (RLS prevents self-approval).
 */
export async function upsertProfessionalProfile(
  input: UpsertProfessionalProfileInput
): Promise<ProfessionalProfileRow> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Authentication required.');
  }

  const profession = input.profession.trim();
  if (profession.length < 2) {
    throw new Error('Please enter a valid profession (at least 2 characters).');
  }

  const { data, error } = await supabase
    .from('professional_profiles')
    .upsert(
      {
        user_id: user.id,
        profession,
        category: input.category,
        experience_years: Math.max(0, Math.min(80, input.experienceYears ?? 0)),
        service_location: input.serviceLocation?.trim() || null,
        qualification_summary: input.qualificationSummary?.trim() || null,
        bio: input.bio?.trim() || null,
        verification_status: 'pending',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Could not save professional profile.');
  }

  return data;
}

/**
 * Submit a credential (licence, certificate, experience letter, portfolio, etc.)
 * as pending review. Registration/licence number is optional.
 */
export async function submitProfessionalCredential(
  input: AddCredentialInput
): Promise<ProfessionalCredentialRow> {
  const { data, error } = await supabase
    .from('professional_credentials')
    .insert({
      professional_id: input.professionalId,
      credential_type: input.credentialType,
      issuing_authority: input.issuingAuthority?.trim() || null,
      registration_number: input.registrationNumber?.trim() || null,
      document_path: input.documentPath?.trim() || null,
      expiry_date: input.expiryDate?.trim() || null,
      verification_status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Could not submit credential.');
  }

  return data;
}

/**
 * Submit a verification application for admin or founder review.
 */
export async function submitProfessionalVerification(
  input: SubmitVerificationInput
): Promise<ProfessionalVerificationRow> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Authentication required.');
  }

  const { data, error } = await supabase
    .from('professional_verifications')
    .insert({
      professional_id: input.professionalId,
      user_id: user.id,
      university_id: input.universityId ?? null,
      submission_method: 'self_registered',
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(
      error.message || 'Could not submit verification application.'
    );
  }

  return data;
}