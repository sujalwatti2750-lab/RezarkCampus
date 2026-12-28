export type MembershipRole =
  | 'student'
  | 'professional'
  | 'university_operator'
  | 'teacher'
  | 'staff'
  | 'admin';

export type MembershipRow = {
  role: MembershipRole;
  status: string;
  is_default: boolean | null;
};

export type DashboardRoute =
  | '/founder'
  | '/founder/redeem-admin-invitation'
  | '/admin'
  | '/tabs'
  | '/professional';

export const ADMIN_REDEMPTION_ROUTE: DashboardRoute =
  '/founder/redeem-admin-invitation';

export function mapMembershipRoleToRoute(
  role: MembershipRole
): DashboardRoute | null {
  switch (role) {
    case 'admin':
    case 'university_operator':
    case 'staff':
      return '/admin';
    case 'professional':
      return '/professional';
    case 'student':
      return '/tabs';
    case 'teacher':
      return null;
    default:
      return null;
  }
}

export function resolveDashboardRoute(
  platformRole: string | null,
  legacyProfileRole: string | null,
  memberships: MembershipRow[]
): DashboardRoute | null {
  if (platformRole === 'founder') {
    return '/founder';
  }

  const activeMemberships = memberships.filter(
    (membership) => membership.status === 'active'
  );

  if (activeMemberships.length > 0) {
    const defaultMembership = activeMemberships.find(
      (membership) => membership.is_default === true
    );
    if (defaultMembership) {
      const defaultRoute = mapMembershipRoleToRoute(defaultMembership.role);
      if (defaultRoute) return defaultRoute;
    }

    const priorityOrder: MembershipRole[] = [
      'admin',
      'university_operator',
      'staff',
      'professional',
      'student',
    ];

    for (const role of priorityOrder) {
      if (activeMemberships.some((membership) => membership.role === role)) {
        return mapMembershipRoleToRoute(role);
      }
    }
  }

  if (
    memberships.some(
      (membership) =>
        membership.role === 'admin' && membership.status === 'pending'
    )
  ) {
    return ADMIN_REDEMPTION_ROUTE;
  }

  if (memberships.length === 0 && legacyProfileRole === 'student') {
    return '/tabs';
  }

  return null;
}