import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { AttendanceRecord, StudentRecord } from '../../../core/types/domain';
import { formatDateVN, getWeekLabel } from '../../../core/utils/dateWeek';
import { ATTENDANCE_ALERT_LABELS } from '../constants';

interface WeekAttendanceAlertsTableProps {
  weekId: string;
  alerts: AttendanceRecord[];
  studentMap: Map<string, StudentRecord>;
}

export function WeekAttendanceAlertsTable({
  weekId,
  alerts,
  studentMap,
}: WeekAttendanceAlertsTableProps) {
  return (
    <Paper variant="outlined">
      <Box sx={{ p: 2, borderBottom: '1px solid #E2E8F0' }}>
        <Typography variant="h6" sx={{ color: '#0F172A' }}>
          Ghi nhận chuyên cần cần lưu ý ({getWeekLabel(weekId)})
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748B' }}>
          Tổng hợp học sinh đi muộn hoặc nghỉ học do Ban cán sự điểm danh trong tuần
        </Typography>
      </Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 110 }}>Ngày</TableCell>
              <TableCell>Học sinh</TableCell>
              <TableCell sx={{ width: 150 }}>Tình trạng</TableCell>
              <TableCell>Ghi chú</TableCell>
              <TableCell>Người điểm danh</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {alerts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" sx={{ color: '#15803D' }}>
                    Không có lượt đi muộn hoặc vắng mặt nào trong tuần này.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              alerts.map((rec) => {
                const student = studentMap.get(rec.studentId);
                const meta = ATTENDANCE_ALERT_LABELS[rec.status] ?? {
                  label: rec.status,
                  color: '#475569',
                };
                return (
                  <TableRow key={rec.id} hover>
                    <TableCell
                      className="tabular-nums"
                      sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}
                    >
                      {formatDateVN(rec.date)}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {student?.fullName ?? '—'} {student ? `(Tổ ${student.group})` : ''}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: meta.color }}>
                        {meta.label}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ color: '#475569' }}>{rec.note || '—'}</TableCell>
                    <TableCell sx={{ color: '#475569' }}>{rec.recordedByName}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
