import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import type { ScoreLog, StudentRecord } from '../../../core/types/domain';
import { formatDateVN } from '../../../core/utils/dateWeek';
import { VERIFICATION_STATUS_LABELS } from '../constants';
import type { VerificationCounts, VerificationStatusFilter } from '../types';

interface VerificationLogsTableProps {
  logs: ScoreLog[];
  studentMap: Map<string, StudentRecord>;
  counts: VerificationCounts;
  statusFilter: VerificationStatusFilter;
  search: string;
  onStatusFilterChange: (value: VerificationStatusFilter) => void;
  onSearchChange: (value: string) => void;
  onApprove: (logId: string) => void;
  onReject: (log: ScoreLog) => void;
  onDelete: (logId: string) => void;
}

export function VerificationLogsTable({
  logs,
  studentMap,
  counts,
  statusFilter,
  search,
  onStatusFilterChange,
  onSearchChange,
  onApprove,
  onReject,
  onDelete,
}: VerificationLogsTableProps) {
  const filterTabs: Array<{ value: VerificationStatusFilter; label: string }> = [
    { value: 'all', label: `Tất cả (${counts.all})` },
    { value: 'pending', label: `Chờ duyệt (${counts.pending})` },
    { value: 'approved', label: `Đã duyệt (${counts.approved})` },
    { value: 'rejected', label: `Từ chối (${counts.rejected})` },
  ];

  return (
    <Paper variant="outlined">
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <TextField
          size="small"
          placeholder="Tìm theo tên HS, người ghi nhận hoặc nội dung..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 320 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlinedIcon fontSize="small" sx={{ color: '#64748B' }} />
                </InputAdornment>
              ),
            },
          }}
        />

        <Stack direction="row" spacing={0.75} sx={{ bgcolor: '#F1F5F9', p: 0.5, borderRadius: 1.5 }}>
          {filterTabs.map((tab) => (
            <Button
              key={tab.value}
              size="small"
              onClick={() => onStatusFilterChange(tab.value)}
              sx={{
                minWidth: 0,
                px: 1.25,
                py: 0.5,
                fontSize: '0.8rem',
                bgcolor: statusFilter === tab.value ? '#FFFFFF' : 'transparent',
                color: statusFilter === tab.value ? '#0F172A' : '#475569',
                border: statusFilter === tab.value ? '1px solid #E2E8F0' : '1px solid transparent',
              }}
            >
              {tab.label}
            </Button>
          ))}
        </Stack>
      </Box>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 95 }}>Ngày</TableCell>
              <TableCell>Học sinh</TableCell>
              <TableCell>Tiêu chí &amp; minh chứng</TableCell>
              <TableCell>Người ghi nhận</TableCell>
              <TableCell align="right" sx={{ width: 85 }}>
                Điểm
              </TableCell>
              <TableCell sx={{ width: 135 }}>Trạng thái</TableCell>
              <TableCell align="right" sx={{ width: 150 }}>
                Phê duyệt
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Không có phiếu ghi nhận nào khớp bộ lọc trong tuần này.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => {
                const student = studentMap.get(log.studentId);
                const statusMeta = VERIFICATION_STATUS_LABELS[log.status];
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
                      {log.note && (
                        <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                          Ghi chú: {log.note}
                        </Typography>
                      )}
                      {log.rejectionReason && (
                        <Typography variant="caption" sx={{ color: '#B91C1C', display: 'block' }}>
                          Lý do từ chối: {log.rejectionReason}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ color: '#475569' }}>{log.recordedByName}</TableCell>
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
                      <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                        {log.status !== 'approved' && (
                          <Tooltip title="Xác nhận phiếu điểm">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => onApprove(log.id)}
                            >
                              <CheckCircleOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {log.status !== 'rejected' && (
                          <Tooltip title="Từ chối phiếu điểm">
                            <IconButton size="small" color="warning" onClick={() => onReject(log)}>
                              <CancelOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Xóa vĩnh viễn phiếu này">
                          <IconButton size="small" color="error" onClick={() => onDelete(log.id)}>
                            <DeleteOutlineOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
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
