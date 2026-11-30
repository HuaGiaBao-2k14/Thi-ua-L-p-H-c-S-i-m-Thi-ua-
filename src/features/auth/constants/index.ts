import type { UserRole } from '../../../core/types/domain';
import type { LoginFormValues } from '../types';

export const DEFAULT_DEMO_LOGIN: LoginFormValues = {
  email: '',
  password: '',
};

export const ROLE_GROUP_META: Record<UserRole, { heading: string; subtitle: string }> = {
  teacher: {
    heading: 'Giáo viên chủ nhiệm',
    subtitle: 'Quản lý danh sách lớp, thiết lập tiêu chí và xác nhận dữ liệu thi đua',
  },
  monitor: {
    heading: 'Ban cán sự lớp',
    subtitle: 'Ghi nhận điểm cộng/trừ và theo dõi nề nếp thi đua hằng ngày',
  },
  student: {
    heading: 'Học sinh',
    subtitle: 'Xem kết quả rèn luyện cá nhân, lịch sử cộng/trừ điểm và bảng xếp hạng tuần',
  },
};

export const ROLE_ORDER: UserRole[] = ['teacher', 'monitor', 'student'];
