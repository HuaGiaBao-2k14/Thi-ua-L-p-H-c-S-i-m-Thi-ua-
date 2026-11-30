import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import { useClassroom } from '../../../core/hooks/useClassroom';
import type { ScoreLog } from '../../../core/types/domain';
import { getWeekLabel } from '../../../core/utils/dateWeek';
import {
  countVerificationStatuses,
  filterVerificationLogs,
} from '../services/verificationService';
import type { VerificationStatusFilter } from '../types';
import { VerificationLogsTable } from './VerificationLogsTable';

export function VerificationBoard() {
  const {
    dataset,
    selectedWeekId,
    reviewScoreLog,
    approveAllPendingInWeek,
    deleteScoreLog,
  } = useClassroom();

  const [statusFilter, setStatusFilter] = useState<VerificationStatusFilter>('all');
  const [search, setSearch] = useState('');
  const [rejectingLog, setRejectingLog] = useState<ScoreLog | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const studentMap = useMemo(
    () => new Map(dataset.students.map((s) => [s.id, s])),
    [dataset.students],
  );

  const counts = useMemo(
    () => countVerificationStatuses(dataset.scoreLogs, selectedWeekId),
    [dataset.scoreLogs, selectedWeekId],
  );

  const filteredLogs = useMemo(
    () =>
      filterVerificationLogs(
        dataset.scoreLogs,
        dataset.students,
        selectedWeekId,
        statusFilter,
        search,
      ),
    [dataset.scoreLogs, dataset.students, search, selectedWeekId, statusFilter],
  );

  const handleOpenReject = (log: ScoreLog) => {
    setRejectingLog(log);
    setRejectReason('');
  };

  const handleConfirmReject = () => {
    if (!rejectingLog) return;
    reviewScoreLog(rejectingLog.id, 'rejected', rejectReason);
    setRejectingLog(null);
    setRejectReason('');
  };

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ color: '#0F172A', mb: 0.5 }}>
            Kiểm tra &amp; xác nhận dữ liệu thi đua
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Đối chiếu các phiếu điểm do Ban cán sự ghi nhận trong {getWeekLabel(selectedWeekId)}.
            Chỉ phiếu Đã xác nhận mới được tính vào tổng điểm chính thức.
          </Typography>
        </Box>

        <Button
          variant="contained"
          disabled={counts.pending === 0}
          startIcon={<DoneAllOutlinedIcon fontSize="small" />}
          onClick={() => approveAllPendingInWeek(selectedWeekId)}
        >
          Xác nhận tất cả ({counts.pending} chờ duyệt)
        </Button>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
        }}
      >
        {[
          { label: 'Tổng phiếu trong tuần', value: counts.all, color: '#0F172A' },
          { label: 'Đang chờ xác nhận', value: counts.pending, color: '#B45309' },
          { label: 'Đã xác nhận', value: counts.approved, color: '#15803D' },
          { label: 'Đã từ chối', value: counts.rejected, color: '#B91C1C' },
        ].map((item) => (
          <Paper key={item.label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
              {item.label}
            </Typography>
            <Typography
              variant="h5"
              className="tabular-nums"
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
                color: item.color,
              }}
            >
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <VerificationLogsTable
        logs={filteredLogs}
        studentMap={studentMap}
        counts={counts}
        statusFilter={statusFilter}
        search={search}
        onStatusFilterChange={setStatusFilter}
        onSearchChange={setSearch}
        onApprove={(logId) => reviewScoreLog(logId, 'approved')}
        onReject={handleOpenReject}
        onDelete={deleteScoreLog}
      />

      <Dialog
        open={Boolean(rejectingLog)}
        onClose={() => setRejectingLog(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Từ chối phiếu ghi nhận điểm</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
            Tiêu chí: <strong>{rejectingLog?.criterionNameSnapshot}</strong>
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            rows={2}
            label="Lý do từ chối (hiển thị cho Ban cán sự)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="VD: Ghi trùng phiếu hoặc chưa đủ minh chứng..."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setRejectingLog(null)} color="inherit">
            Hủy
          </Button>
          <Button onClick={handleConfirmReject} variant="contained" color="warning">
            Xác nhận từ chối
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
