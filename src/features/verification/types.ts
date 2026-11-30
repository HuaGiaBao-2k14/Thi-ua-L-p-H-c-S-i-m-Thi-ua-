import type { LogApprovalStatus } from '../../core/types/domain';

export type VerificationStatusFilter = LogApprovalStatus | 'all';

export interface VerificationCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}
