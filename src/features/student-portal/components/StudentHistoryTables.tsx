import {
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { ScoreLog } from '../../../core/types/domain';
import { formatDateVN, getWeekLabel } from '../../../core/utils/dateWeek';
import { PERSONAL_LOG_STATUS_LABELS } from '../constants';

interface StudentHistoryTablesProps {
  weekId: string;
  logs: ScoreLog[];
}

export function StudentHistoryTables({
  weekId,
  logs,
}: StudentHistoryTablesProps) {
  return (
    <Stack spacing={3}>
      <Paper variant="outlined">
        <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid #E2E8F0' }}>
          <Typography variant="h6" sx={{ color: '#0F172A' }}>
            Lịch sử cộng / trừ điểm cá nhân
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Chi tiết từng lượt ghi nhận trong {getWeekLabel(weekId)}
          </Typography>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 105 }}>Ngày</TableCell>
                <TableCell>Nội dung tiêu chí</TableCell>
                <TableCell>Ghi chú</TableCell>
                <TableCell>Người ghi nhận</TableCell>
                <TableCell align="right" sx={{ width: 90 }}>
                  Điểm
                </TableCell>
                <TableCell sx={{ width: 140 }}>Trạng thái</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <Typography variant="body2" sx={{ color: '#64748B' }}>
                      Bạn chưa có lượt cộng hoặc trừ điểm nào trong tuần này.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => {
                  const isBonus = log.type === 'bonus';
                  const statusMeta = PERSONAL_LOG_STATUS_LABELS[log.status];
                  return (
                    <TableRow key={log.id} hover>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.8rem',
                          color: '#475569',
                        }}
                      >
                        {formatDateVN(log.date)}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#0F172A' }}>
                        {log.criterionNameSnapshot}
                      </TableCell>
                      <TableCell sx={{ color: '#475569' }}>
                        {log.note || '—'}
                        {log.rejectionReason && (
                          <Typography variant="caption" sx={{ color: '#B91C1C', display: 'block' }}>
                            GVCN phản hồi: {log.rejectionReason}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ color: '#475569' }}>{log.recordedByName}</TableCell>
                      <TableCell
                        align="right"
                        className="tabular-nums"
                        sx={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 700,
                          color: isBonus ? '#15803D' : '#B91C1C',
                        }}
                      >
                        {isBonus ? `+${log.points}` : `-${log.points}`}
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 600, color: statusMeta.color }}
                        >
                          {statusMeta.label}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
