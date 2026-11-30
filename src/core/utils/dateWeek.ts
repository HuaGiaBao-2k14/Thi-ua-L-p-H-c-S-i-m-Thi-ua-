import type { WeekOption } from '../types/domain';

/**
 * Định dạng ngày Date sang chuỗi YYYY-MM-DD theo giờ địa phương (local date).
 */
export function formatToLocalYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Tạo danh sách 35 tuần học cho cả năm học.
 * Tuần hiện tại (isCurrent) được tính toán tự động và chính xác theo thời gian thực (ngày, tháng, năm thực tế).
 */
function generateAcademicWeeks(): WeekOption[] {
  const weeks: WeekOption[] = [];
  const today = new Date();
  const todayYMD = formatToLocalYMD(today);

  // Mốc Tuần 1: Thứ Hai ngày 07/09/2026
  const baseStart = new Date(2026, 8, 7, 0, 0, 0);

  for (let i = 1; i <= 35; i++) {
    const start = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate() + (i - 1) * 7, 0, 0, 0);
    const endSaturday = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate() + (i - 1) * 7 + 5, 23, 59, 59);
    const endSunday = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate() + (i - 1) * 7 + 6, 23, 59, 59);

    const sStr = formatToLocalYMD(start);
    const eStr = formatToLocalYMD(endSunday); // Đảm bảo bao trọn cả ngày Chủ nhật

    const sDisp = `${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`;
    const eDisp = `${String(endSaturday.getDate()).padStart(2, '0')}/${String(endSaturday.getMonth() + 1).padStart(2, '0')}`;

    // Xác định xem ngày hôm nay có nằm trong tuần này không (theo thời gian thực)
    const isCurrent = todayYMD >= sStr && todayYMD <= eStr;

    weeks.push({
      id: `W${i}`,
      label: `Tuần ${i} (${sDisp} – ${eDisp})`,
      startDate: sStr,
      endDate: eStr,
      isCurrent,
    });
  }

  // Nếu ngày thực tế nằm trước tuần 1 -> Đánh dấu tuần 1 là hiện tại
  // Nếu ngày thực tế nằm sau tuần 35 -> Đánh dấu tuần 35 là hiện tại
  if (!weeks.some((w) => w.isCurrent)) {
    if (weeks.length > 0) {
      if (todayYMD < weeks[0].startDate) {
        weeks[0].isCurrent = true;
      } else {
        weeks[weeks.length - 1].isCurrent = true;
      }
    }
  }

  return weeks;
}

export const ACADEMIC_WEEKS: WeekOption[] = generateAcademicWeeks();

/**
 * Trả về mã tuần hiện tại (W1..W35) theo thời gian thực (ngày, tháng, năm thực tế của hệ thống).
 */
export function resolveCurrentRealtimeWeekId(): string {
  const current = ACADEMIC_WEEKS.find((w) => w.isCurrent);
  if (current) return current.id;
  const todayYMD = formatToLocalYMD(new Date());
  return resolveWeekIdFromDate(todayYMD);
}

/**
 * Trả về chỉ số index (0..34) của tuần trong mảng 35 tuần Firestore.
 * Ví dụ: 'W1' -> 0, 'W13' -> 12, 'W35' -> 34.
 */
export function getWeekIndex(weekId: string): number {
  const match = weekId.match(/\d+/);
  if (!match) return 0;
  const num = parseInt(match[0], 10);
  return Math.max(0, Math.min(34, num - 1));
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Quy xét ra mã tuần (W1..W35) từ một ngày cụ thể (YYYY-MM-DD).
 */
export function resolveWeekIdFromDate(isoDate: string): string {
  const matched = ACADEMIC_WEEKS.find(
    (week) => isoDate >= week.startDate && isoDate <= week.endDate,
  );
  if (matched) return matched.id;
  const current = ACADEMIC_WEEKS.find((w) => w.isCurrent);
  return current ? current.id : 'W1';
}

export function getWeekLabel(weekId: string): string {
  return ACADEMIC_WEEKS.find((week) => week.id === weekId)?.label ?? weekId;
}

export function getDefaultDateForWeek(weekId: string): string {
  const week = ACADEMIC_WEEKS.find((item) => item.id === weekId);
  if (!week) return formatToLocalYMD(new Date());
  return week.startDate;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (value: string | number): string => {
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  // UTF-8 BOM so Vietnamese characters render properly in Excel
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
