import { useMemo, useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddTaskOutlinedIcon from '@mui/icons-material/AddTaskOutlined';
import type {
  CriterionType,
  GroupNumber,
  ScoringCriterion,
  StudentRecord,
  UserRole,
} from '../../../core/types/domain';
import {
  getDefaultDateForWeek,
  getWeekLabel,
  resolveWeekIdFromDate,
} from '../../../core/utils/dateWeek';
import { CONDUCT_GROUPS } from '../constants';

interface ScoreEntryFormProps {
  actorRole: UserRole | undefined;
  selectedWeekId: string;
  students: StudentRecord[];
  criteria: ScoringCriterion[];
  onSubmitLog: (payload: {
    studentId: string;
    criterionId: string;
    date: string;
    weekId: string;
    note: string;
  }) => void;
}

export function ScoreEntryForm({
  actorRole,
  selectedWeekId,
  students,
  criteria,
  onSubmitLog,
}: ScoreEntryFormProps) {
  const [groupFilter, setGroupFilter] = useState<GroupNumber | 'all'>('all');
  const [entryType, setEntryType] = useState<CriterionType>('bonus');
  const [studentId, setStudentId] = useState<string>('');
  const [criterionId, setCriterionId] = useState<string>('');
  const [date, setDate] = useState<string>(() => getDefaultDateForWeek(selectedWeekId));
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectableStudents = useMemo(
    () =>
      students
        .filter((s) => s.isActive && (groupFilter === 'all' || s.group === groupFilter))
        .sort((a, b) => a.group - b.group || a.fullName.localeCompare(b.fullName)),
    [groupFilter, students],
  );

  const selectableCriteria = useMemo(
    () => criteria.filter((c) => c.isActive && c.type === entryType),
    [criteria, entryType],
  );

  const selectedCriterion = useMemo(
    () => selectableCriteria.find((c) => c.id === criterionId) ?? null,
    [criterionId, selectableCriteria],
  );

  const handleTypeSwitch = (nextType: CriterionType) => {
    setEntryType(nextType);
    setCriterionId('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!studentId) {
      setFormError('Vui lòng chọn học sinh cần ghi nhận.');
      return;
    }
    if (!criterionId) {
      setFormError('Vui lòng chọn tiêu chí cộng/trừ điểm.');
      return;
    }

    onSubmitLog({
      studentId,
      criterionId,
      date,
      weekId: resolveWeekIdFromDate(date),
      note,
    });
    setNote('');
  };

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ color: '#0F172A', mb: 0.5 }}>
        Lập phiếu ghi nhận điểm
      </Typography>
      <Typography variant="body2" sx={{ color: '#475569', mb: 2.5 }}>
        Phiếu ghi nhận điểm sẽ tự động được cộng/trừ trực tiếp vào bảng xếp hạng thi đua ngay khi lưu.
      </Typography>

      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" sx={{ color: '#475569', display: 'block', mb: 0.75 }}>
              Loại ghi nhận
            </Typography>
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ bgcolor: '#F1F5F9', p: 0.5, borderRadius: 1.5 }}
            >
              <Button
                fullWidth
                size="small"
                onClick={() => handleTypeSwitch('bonus')}
                sx={{
                  bgcolor: entryType === 'bonus' ? '#FFFFFF' : 'transparent',
                  color: entryType === 'bonus' ? '#15803D' : '#475569',
                  border: entryType === 'bonus' ? '1px solid #BBF7D0' : '1px solid transparent',
                }}
              >
                Điểm cộng (+)
              </Button>
              <Button
                fullWidth
                size="small"
                onClick={() => handleTypeSwitch('deduction')}
                sx={{
                  bgcolor: entryType === 'deduction' ? '#FFFFFF' : 'transparent',
                  color: entryType === 'deduction' ? '#B91C1C' : '#475569',
                  border:
                    entryType === 'deduction' ? '1px solid #FECACA' : '1px solid transparent',
                }}
              >
                Điểm trừ (-)
              </Button>
            </Stack>
          </Box>

          <FormControl size="small" fullWidth>
            <InputLabel id="conduct-group-label">Lọc nhanh theo tổ</InputLabel>
            <Select
              labelId="conduct-group-label"
              label="Lọc nhanh theo tổ"
              value={groupFilter}
              onChange={(e) => {
                const val = e.target.value;
                setGroupFilter(val === 'all' ? 'all' : (Number(val) as GroupNumber));
                setStudentId('');
              }}
            >
              <MenuItem value="all">Toàn lớp (3 tổ)</MenuItem>
              {CONDUCT_GROUPS.map((g) => (
                <MenuItem key={g} value={g}>
                  Tổ {g}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth required>
            <InputLabel id="conduct-student-label">Học sinh</InputLabel>
            <Select
              labelId="conduct-student-label"
              label="Học sinh"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={selectableStudents.length === 0}
            >
              {selectableStudents.length === 0 ? (
                <MenuItem value="" disabled>
                  Chưa có học sinh nào trong danh sách
                </MenuItem>
              ) : (
                selectableStudents.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.fullName} — {s.studentCode} (Tổ {s.group})
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth required>
            <InputLabel id="conduct-criterion-label">Tiêu chí áp dụng</InputLabel>
            <Select
              labelId="conduct-criterion-label"
              label="Tiêu chí áp dụng"
              value={criterionId}
              onChange={(e) => setCriterionId(e.target.value)}
            >
              {selectableCriteria.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.type === 'bonus' ? `+${c.points}` : `-${c.points}`}đ · {c.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedCriterion && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: entryType === 'bonus' ? '#F0FDF4' : '#FEF2F2',
                border: `1px solid ${entryType === 'bonus' ? '#BBF7D0' : '#FECACA'}`,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  color: entryType === 'bonus' ? '#15803D' : '#B91C1C',
                  display: 'block',
                }}
              >
                {selectedCriterion.category} ·{' '}
                {entryType === 'bonus'
                  ? `Cộng ${selectedCriterion.points} điểm`
                  : `Trừ ${selectedCriterion.points} điểm`}
              </Typography>
              <Typography variant="caption" sx={{ color: '#334155' }}>
                {selectedCriterion.description}
              </Typography>
            </Box>
          )}

          <TextField
            size="small"
            label="Ngày ghi nhận"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            helperText={`Tự động xếp vào ${getWeekLabel(resolveWeekIdFromDate(date))}`}
          />

          <TextField
            size="small"
            label="Ghi chú cụ thể (tiết học, minh chứng)"
            multiline
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Phát biểu giải bài tập tiết 2 môn Toán..."
          />

          <Button
            type="submit"
            variant="contained"
            color={entryType === 'bonus' ? 'primary' : 'error'}
            startIcon={<AddTaskOutlinedIcon fontSize="small" />}
          >
            {entryType === 'bonus' ? 'Lưu phiếu điểm cộng' : 'Lưu phiếu điểm trừ'}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
