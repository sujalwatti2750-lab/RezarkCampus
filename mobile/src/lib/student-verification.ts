import { supabase } from '@/lib/supabase';
import type { ClaimStudentGrResult } from '@/types/database';

export async function claimStudentGr(
  universityId: string,
  grNumber: string
): Promise<ClaimStudentGrResult> {
  const trimmedGr = grNumber.trim();
  if (!universityId || !trimmedGr) {
    return {
      status: 'invalid_input',
      message: 'Please select your university and enter your GR number.',
    };
  }

  const { data, error } = await supabase.rpc('claim_student_gr', {
    p_university_id: universityId,
    p_gr_number: trimmedGr,
  });

  if (error) {
    throw new Error(error.message || 'Could not verify GR number right now.');
  }

  return data as ClaimStudentGrResult;
}
export interface PendingStudentVerification {
  id: string;
  user_id: string;
  university_id: string;
  gr_number: string;
  normalized_gr_number: string;
  verification_method: string;
  status: string;
  created_at: string;
  profiles?: {
    full_name: string | null;
  } | null;
}

export async function fetchPendingVerifications(
  universityId: string
): Promise<PendingStudentVerification[]> {
  const { data, error } = await supabase
    .from('student_verifications')
    .select(
      'id, user_id, university_id, gr_number, normalized_gr_number, verification_method, status, created_at, profiles:user_id(full_name)'
    )
    .eq('university_id', universityId)
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Could not load pending verifications.');
  }

  return (data ?? []) as unknown as PendingStudentVerification[];
}

export async function reviewStudentVerification(params: {
  verificationId: string;
  userId: string;
  universityId: string;
  decision: 'verified' | 'rejected';
  reviewerId: string;
  rejectionReason?: string;
}) {
  const {
    verificationId,
    userId,
    universityId,
    decision,
    reviewerId,
    rejectionReason,
  } = params;

  // 1. Update verification decision
  const { error: verError } = await supabase
    .from('student_verifications')
    .update({
      status: decision,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: decision === 'rejected' ? rejectionReason?.trim() || null : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', verificationId)
    .eq('university_id', universityId);

  if (verError) {
    throw new Error(verError.message || 'Failed to update verification status.');
  }

  // 2. If approved, activate the student's membership for this university
  if (decision === 'verified') {
    const { error: memError } = await supabase
      .from('university_memberships')
      .upsert(
        {
          university_id: universityId,
          user_id: userId,
          role: 'student',
          status: 'active',
        },
        { onConflict: 'university_id,user_id,role' }
      );

    if (memError) {
      throw new Error(memError.message || 'Verified, but failed to activate membership.');
    }
  }
}