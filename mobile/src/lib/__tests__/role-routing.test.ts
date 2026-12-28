import {
  ADMIN_REDEMPTION_ROUTE,
  mapMembershipRoleToRoute,
  resolveDashboardRoute,
  type MembershipRow,
} from '@/lib/role-routing';

describe('role-routing', () => {
  test('maps supported membership roles and defers teacher role', () => {
    expect(mapMembershipRoleToRoute('admin')).toBe('/admin');
    expect(mapMembershipRoleToRoute('university_operator')).toBe('/admin');
    expect(mapMembershipRoleToRoute('staff')).toBe('/admin');
    expect(mapMembershipRoleToRoute('professional')).toBe('/professional');
    expect(mapMembershipRoleToRoute('student')).toBe('/tabs');
    expect(mapMembershipRoleToRoute('teacher')).toBeNull();
  });

  test('prioritizes platform founder over any university memberships', () => {
    const memberships: MembershipRow[] = [
      { role: 'student', status: 'active', is_default: true },
    ];
    expect(resolveDashboardRoute('founder', 'student', memberships)).toBe(
      '/founder'
    );
  });

  test('respects active is_default membership when supported', () => {
    const memberships: MembershipRow[] = [
      { role: 'admin', status: 'active', is_default: false },
      { role: 'professional', status: 'active', is_default: true },
    ];
    expect(resolveDashboardRoute(null, null, memberships)).toBe(
      '/professional'
    );
  });

  test('falls back to role priority order when no default is set', () => {
    const memberships: MembershipRow[] = [
      { role: 'student', status: 'active', is_default: false },
      { role: 'staff', status: 'active', is_default: false },
    ];
    expect(resolveDashboardRoute(null, null, memberships)).toBe('/admin');
  });

  test('falls back to next active role if default role is deferred teacher', () => {
    const memberships: MembershipRow[] = [
      { role: 'teacher', status: 'active', is_default: true },
      { role: 'student', status: 'active', is_default: false },
    ];
    expect(resolveDashboardRoute(null, null, memberships)).toBe('/tabs');
  });

  test('routes pending admin membership to invitation redemption', () => {
    const memberships: MembershipRow[] = [
      { role: 'admin', status: 'pending', is_default: false },
    ];
    expect(resolveDashboardRoute(null, null, memberships)).toBe(
      ADMIN_REDEMPTION_ROUTE
    );
  });

  test('uses legacy student fallback only when memberships array is empty', () => {
    expect(resolveDashboardRoute(null, 'student', [])).toBe('/tabs');
    expect(
      resolveDashboardRoute(null, 'student', [
        { role: 'student', status: 'suspended', is_default: true },
      ])
    ).toBeNull();
  });

  test('returns null when user has no active or pending supported roles', () => {
    const memberships: MembershipRow[] = [
      { role: 'professional', status: 'revoked', is_default: false },
    ];
    expect(resolveDashboardRoute(null, null, memberships)).toBeNull();
  });
});