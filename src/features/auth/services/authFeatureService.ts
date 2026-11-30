import type { UserAccount, UserRole } from '../../../core/types/domain';
import { ROLE_GROUP_META, ROLE_ORDER } from '../constants';
import type { RoleGroupDisplay } from '../types';

export function groupAccountsByRole(accounts: UserAccount[]): RoleGroupDisplay[] {
  return ROLE_ORDER.map((role) => ({
    role,
    heading: ROLE_GROUP_META[role].heading,
    subtitle: ROLE_GROUP_META[role].subtitle,
    accounts: accounts.filter((acc) => acc.role === role),
  })).filter((group) => group.accounts.length > 0);
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'teacher':
      return '/ranking';
    case 'monitor':
      return '/conduct';
    case 'student':
      return '/my-result';
  }
}
