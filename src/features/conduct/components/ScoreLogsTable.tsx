import {
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import type { ScoreLog, StudentRecord, UserAccount } from '../../../core/types/domain';
import { formatDateVN, getWeekLabel } from '../../../core/utils/dateWeek';
import { APPROVAL_STATUS_META } from '../constants';

interface ScoreLogsTableProps {
  weekId: string;
  logs: ScoreLog[];
  studentMap: Map<string, StudentRecord>;
  currentUser: UserAccount | null;
  onDeleteLog: (logId: string) => void;
}

export function ScoreLogsTable({
  weekId,
  logs,
  studentMap,
  currentUser,
  onDeleteLog,
}: ScoreLogsTableProps) {
  const canDeleteLog = (recordedById: string) => {
    if (!currentUser) return false;
    if (currentUser.role === 'teacher') return true;
    return recordedById === currentUser.id;
  };

  return (
    <Paper variant="outlined">
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ color: '#0F172A' }}>
            Nhật ký ghi điểm {getWeekLabel(weekId)}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            {logs.length} lượt ghi nhận trong tuần này
          </Typography>
        </Box>
      </Box>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 96 }}>Ngày</TableCell>
              <TableCell>Học sinh</TableCell>
              <TableCell>Nội dung &amp; ghi chú</TableCell>
              <TableCell align="right" sx={{ width: 80 }}>
                Điểm
              </TableCell>
              <TableCell sx={{ width: 135 }}>Trạng thái</TableCell>
              <TableCell align="right" sx={{ width: 64 }}>
                Xóa
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Chưa có phiếu ghi nhận điểm nào trong tuần này.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => {
                const student = studentMap.get(log.studentId);
                const statusMeta = APPROVAL_STATUS_META[log.status];
                const isBonus = log.type === 'bonus';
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
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>
                        {student?.fullName ?? 'Học sinh đã xóa'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748B' }}>
                        {student ? `${student.studentCode} · Tổ ${student.group}` : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#0F172A' }}>
                        {log.criterionNameSnapshot}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                        {log.note ? `${log.note} · ` : ''}Ghi bởi {log.recordedByName}
                      </Typography>
                    </TableCell>
                    <TableCell
                      align="right"
                      className="tabular-nums"
                      sx={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        color: isBonus ? '#15803D' : '#B91C1C',
                      }}
                    >
                      {isBonus ? `+${log.points}` : `-${log.points}`}
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: statusMeta.color }}>
                        {statusMeta.label}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      {canDeleteLog(log.recordedById) ? (
                        <Tooltip title="Xóa phiếu này">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => onDeleteLog(log.id)}
                          >
                            <DeleteOutlineOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Typography variant="caption" sx={{ color: '#CBD5E1' }}>
                          —
                        </Typography>
                      )}
                    </TableCell>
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
