import type { UserAccount, UserRole } from '../../core/types/domain';

export interface RoleGroupDisplay {
  role: UserRole;
  heading: string;
  subtitle: string;
  accounts: UserAccount[];
}

export interface LoginFormValues {
  email: string;
  password: string;
}
