import { supabase } from '@/lib/supabase';

export type AccessTarget =
  | '/role-selection'
  | '/tabs'
  | '/professional'
  | '/admin'
  | '/verify/pending'
  | '/verify/choose-role';

export async function resolvePostAuthRoute(): Promise<AccessTarget> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return '/role-selection';
  }

  // 1. Check for an active university membership
  const { data: membership, error: memError } = await supabase
    .from('university_memberships')
    .select('role, status')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('is_default', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (memError) {
    throw memError;
  }

  if (membership) {
    if (
      membership.role === 'admin' ||
      membership.role === 'university_operator' ||
      membership.role === 'university_admin' ||
      membership.role === 'super_admin'
    ) {
      return '/admin';
    }
    if (
      membership.role === 'professional' ||
      membership.role === 'technician'
    ) {
      return '/professional';
    }
    return '/tabs';
  }

  // 2. No active membership — check if a student GR verification is pending
  const { data: pendingStudent } = await supabase
    .from('student_verifications')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .limit(1)
    .maybeSingle();

  if (pendingStudent) {
    return '/verify/pending';
  }

  // 3. No active membership — check if a professional verification is pending
  const { data: pendingPro } = await supabase
    .from('professional_verifications')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .limit(1)
    .maybeSingle();

  if (pendingPro) {
    return '/verify/pending';
  }

  // 4. Brand-new user with neither membership nor pending submission
  return '/verify/choose-role';
}