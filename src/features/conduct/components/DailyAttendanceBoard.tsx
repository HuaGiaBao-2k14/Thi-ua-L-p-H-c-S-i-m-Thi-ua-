import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import { useClassroom } from '../../../core/hooks/useClassroom';
import type { AttendanceStatus, GroupNumber } from '../../../core/types/domain';
import {
  getDefaultDateForWeek,
  getWeekLabel,
  resolveWeekIdFromDate,
} from '../../../core/utils/dateWeek';
import {
  ATTENDANCE_STATUS_META,
  ATTENDANCE_STATUS_OPTIONS,
  CONDUCT_GROUPS,
} from '../constants';
import {
  buildAttendanceDraftRows,
  summarizeAttendanceDraft,
} from '../services/conductService';
import type { AttendanceDraftRow } from '../types';

export function DailyAttendanceBoard() {
  const { dataset, selectedWeekId, saveDailyAttendance } = useClassroom();
  const [date, setDate] = useState<string>(() => getDefaultDateForWeek(selectedWeekId));
  const [groupFilter, setGroupFilter] = useState<GroupNumber | 'all'>('all');
  const [autoDeduct, setAutoDeduct] = useState<boolean>(true);
  const [draftRows, setDraftRows] = useState<AttendanceDraftRow[]>([]);

  useEffect(() => {
    setDate(getDefaultDateForWeek(selectedWeekId));
  }, [selectedWeekId]);

  useEffect(() => {
    setDraftRows(
      buildAttendanceDraftRows(dataset.students, dataset.attendance, date, groupFilter),
    );
  }, [dataset.attendance, dataset.students, date, groupFilter]);

  const summary = useMemo(() => summarizeAttendanceDraft(draftRows), [draftRows]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status } : row)),
    );
  };

  const handleNoteChange = (studentId: string, note: string) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, note } : row)),
    );
  };

  const handleMarkAllPresent = () => {
    setDraftRows((prev) => prev.map((row) => ({ ...row, status: 'present' })));
  };

  const handleSave = () => {
    const weekId = resolveWeekIdFromDate(date);
    saveDailyAttendance(
      date,
      weekId,
      draftRows.map((row) => ({
        studentId: row.studentId,
        status: row.status,
        note: row.note,
      })),
      autoDeduct,
    );
  };

  return (
    <Stack spacing={2.5}>
      {/* Controls & Summary */}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            mb: 2,
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <TextField
              size="small"
              label="Ngày điểm danh"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Typography variant="body2" sx={{ color: '#475569' }}>
              Thuộc <strong>{getWeekLabel(resolveWeekIdFromDate(date))}</strong>
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<DoneAllOutlinedIcon fontSize="small" />}
              onClick={handleMarkAllPresent}
              sx={{ borderColor: '#CBD5E1', color: '#334155' }}
            >
              Đánh dấu tất cả có mặt
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<SaveOutlinedIcon fontSize="small" />}
              onClick={handleSave}
            >
              Lưu chuyên cần ngày
            </Button>
          </Stack>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            pt: 2,
            borderTop: '1px solid #F1F5F9',
          }}
        >
          <Stack direction="row" spacing={2.5} sx={{ flexWrap: 'wrap' }} className="tabular-nums">
            <Typography variant="body2" sx={{ color: '#15803D', fontWeight: 600 }}>
              Có mặt: {summary.present}/{summary.total}
            </Typography>
            <Typography variant="body2" sx={{ color: '#B45309', fontWeight: 600 }}>
              Đi muộn: {summary.late}
            </Typography>
            <Typography variant="body2" sx={{ color: '#1D4ED8', fontWeight: 600 }}>
              Có phép: {summary.excused}
            </Typography>
            <Typography variant="body2" sx={{ color: '#B91C1C', fontWeight: 600 }}>
              Không phép: {summary.unexcused}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ bgcolor: '#F1F5F9', p: 0.5, borderRadius: 1.5 }}>
            <Button
              size="small"
              onClick={() => setGroupFilter('all')}
              sx={{
                minWidth: 0,
                px: 1.25,
                py: 0.4,
                fontSize: '0.8rem',
                bgcolor: groupFilter === 'all' ? '#FFFFFF' : 'transparent',
                color: groupFilter === 'all' ? '#0F172A' : '#475569',
                border: groupFilter === 'all' ? '1px solid #E2E8F0' : '1px solid transparent',
              }}
            >
              Tất cả
            </Button>
            {CONDUCT_GROUPS.map((g) => (
              <Button
                key={g}
                size="small"
                onClick={() => setGroupFilter(g)}
                sx={{
                  minWidth: 0,
                  px: 1.25,
                  py: 0.4,
                  fontSize: '0.8rem',
                  bgcolor: groupFilter === g ? '#FFFFFF' : 'transparent',
                  color: groupFilter === g ? '#0F172A' : '#475569',
                  border: groupFilter === g ? '1px solid #E2E8F0' : '1px solid transparent',
                }}
              >
                Tổ {g}
              </Button>
            ))}
          </Stack>
        </Box>

        <FormControlLabel
          sx={{ mt: 1 }}
          control={
            <Checkbox
              size="small"
              checked={autoDeduct}
              onChange={(e) => setAutoDeduct(e.target.checked)}
            />
          }
          label={
            <Typography variant="caption" sx={{ color: '#475569' }}>
              Tự động lập phiếu trừ điểm chuyên cần cho học sinh Đi muộn hoặc Nghỉ không phép khi lưu
            </Typography>
          }
        />
      </Paper>

      {/* Attendance Table */}
      <Paper variant="outlined">
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Họ và tên</TableCell>
                <TableCell sx={{ width: 70 }}>Tổ</TableCell>
                <TableCell>Trạng thái chuyên cần</TableCell>
                <TableCell sx={{ width: 260 }}>Ghi chú (lý do / giờ đến)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {draftRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: '#64748B' }}>
                      Chưa có học sinh nào trong danh sách. Vui lòng thêm học sinh ở mục Danh sách lớp trước khi điểm danh.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                draftRows.map((row) => (
                  <TableRow key={row.studentId} hover>
                  <TableCell sx={{ fontWeight: 600, color: '#0F172A' }}>{row.fullName}</TableCell>
                  <TableCell className="tabular-nums">Tổ {row.group}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }} useFlexGap>
                      {ATTENDANCE_STATUS_OPTIONS.map((status) => {
                        const meta = ATTENDANCE_STATUS_META[status];
                        const isSelected = row.status === status;
                        return (
                          <Button
                            key={status}
                            size="small"
                            onClick={() => handleStatusChange(row.studentId, status)}
                            sx={{
                              minWidth: 0,
                              px: 1.25,
                              py: 0.35,
                              fontSize: '0.775rem',
                              fontWeight: isSelected ? 600 : 500,
                              color: isSelected ? meta.color : '#475569',
                              bgcolor: isSelected ? meta.bg : '#F8FAFC',
                              border: `1px solid ${isSelected ? meta.color : '#E2E8F0'}`,
                              '&:hover': {
                                bgcolor: meta.bg,
                              },
                            }}
                          >
                            {meta.shortLabel}
                          </Button>
                        );
                      })}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Ghi chú nếu muộn / nghỉ..."
                      value={row.note}
                      onChange={(e) => handleNoteChange(row.studentId, e.target.value)}
                      slotProps={{
                        htmlInput: { style: { fontSize: '0.8125rem', paddingBlock: 6 } },
                      }}
                    />
                  </TableCell>
                </TableRow>
              )))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
