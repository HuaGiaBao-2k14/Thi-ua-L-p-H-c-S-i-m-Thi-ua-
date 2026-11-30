import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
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
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import type {
  CriterionType,
  GroupNumber,
  ScoringCriterion,
  StudentRecord,
  UserAccount,
  UserRole,
} from '../../../core/types/domain';
import {
  getDefaultDateForWeek,
  getWeekLabel,
  resolveWeekIdFromDate,
} from '../../../core/utils/dateWeek';
import { CONDUCT_GROUPS } from '../constants';

interface ScoreEntryFormProps {
  currentUser?: UserAccount | null;
  actorRole?: UserRole | undefined;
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
  onSubmitBatchLogs?: (
    payloads: Array<{
      studentId: string;
      criterionId: string;
      date: string;
      weekId: string;
      note: string;
    }>,
  ) => Promise<void> | void;
}

export function ScoreEntryForm({
  currentUser,
  selectedWeekId,
  students,
  criteria,
  onSubmitLog,
  onSubmitBatchLogs,
}: ScoreEntryFormProps) {
  // Xác định quyền hạn và chức vụ của người dùng
  const { isClassLeader, isGroupLeader, userGroup, roleDescription } = useMemo(() => {
    if (!currentUser) {
      return {
        isClassLeader: false,
        isGroupLeader: false,
        userGroup: 1 as GroupNumber,
        roleDescription: 'Chưa đăng nhập',
      };
    }

    const role = (currentUser.role || '').toLowerCase().trim();
    const title = (currentUser.title || '').toLowerCase().trim();
    const email = (currentUser.email || '').toLowerCase().trim();

    // Tìm hồ sơ học sinh liên kết nếu có
    const linkedStudent = currentUser.studentId
      ? students.find((s) => s.id === currentUser.studentId)
      : students.find(
          (s) =>
            s.email?.toLowerCase().trim() === email ||
            s.fullName.toLowerCase().trim() === currentUser.fullName.toLowerCase().trim(),
        );

    const studentTitle = (linkedStudent?.monitorTitle || '').toLowerCase().trim();

    const isTeacher = role === 'teacher' || role === 'gvcn' || role === 'admin' || role === 'giaovien';

    // Lớp trưởng hoặc Lớp phó (hoặc GVCN) -> có quyền toàn lớp
    const isClassLeader =
      isTeacher ||
      title.includes('lớp trưởng') ||
      title.includes('lớp phó') ||
      studentTitle.includes('lớp trưởng') ||
      studentTitle.includes('lớp phó') ||
      email.startsWith('loptruong') ||
      email.startsWith('lp');

    // Tổ trưởng (nếu không phải là Lớp trưởng/Lớp phó)
    const isGroupLeader =
      !isClassLeader &&
      (title.includes('tổ trưởng') ||
        studentTitle.includes('tổ trưởng') ||
        email.includes('totruong') ||
        currentUser.id.includes('tt'));

    // Xác định tổ của Tổ trưởng
    let detectedGroup: GroupNumber = 1;
    if (currentUser.group && [1, 2, 3].includes(currentUser.group)) {
      detectedGroup = currentUser.group as GroupNumber;
    } else if (linkedStudent?.group && [1, 2, 3].includes(linkedStudent.group)) {
      detectedGroup = linkedStudent.group as GroupNumber;
    } else if (title.includes('tổ 1') || email.includes('totruong1') || currentUser.id.includes('tt1')) {
      detectedGroup = 1;
    } else if (title.includes('tổ 2') || email.includes('totruong2') || currentUser.id.includes('tt2')) {
      detectedGroup = 2;
    } else if (title.includes('tổ 3') || email.includes('totruong3') || currentUser.id.includes('tt3')) {
      detectedGroup = 3;
    }

    let desc = 'Thành viên lớp';
    if (isTeacher) desc = 'Giáo viên chủ nhiệm (Cập nhật toàn lớp)';
    else if (isClassLeader) desc = `${currentUser.title || linkedStudent?.monitorTitle || 'Ban cán sự'} (Cập nhật toàn lớp)`;
    else if (isGroupLeader) desc = `Tổ trưởng Tổ ${detectedGroup} (Chỉ cập nhật Tổ ${detectedGroup})`;

    return {
      isClassLeader,
      isGroupLeader,
      userGroup: detectedGroup,
      roleDescription: desc,
    };
  }, [currentUser, students]);

  // Bộ lọc tổ: nếu là Tổ trưởng thì cố định ở tổ của mình
  const [groupFilter, setGroupFilter] = useState<GroupNumber | 'all'>(() => {
    return isGroupLeader ? userGroup : 'all';
  });

  // Khi thông tin người dùng được tải/cập nhật, nếu là Tổ trưởng thì ép filter về tổ đó
  useEffect(() => {
    if (isGroupLeader) {
      setGroupFilter(userGroup);
    }
  }, [isGroupLeader, userGroup]);

  const [entryType, setEntryType] = useState<CriterionType>('bonus');
  // targetSelection có thể là: 'ALL_CLASS', 'ALL_GROUP_1', 'ALL_GROUP_2', 'ALL_GROUP_3', hoặc studentId cụ thể
  const [targetSelection, setTargetSelection] = useState<string>('');
  const [criterionId, setCriterionId] = useState<string>('');
  const [date, setDate] = useState<string>(() => getDefaultDateForWeek(selectedWeekId));
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Danh sách học sinh có thể chọn dựa trên quyền hạn
  const selectableStudents = useMemo(() => {
    if (isGroupLeader) {
      // Tổ trưởng CHỈ thấy học sinh thuộc tổ của mình
      return students
        .filter((s) => s.isActive && s.group === userGroup)
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
    }

    // Lớp trưởng / Lớp phó / GVCN: theo bộ lọc tổ
    return students
      .filter((s) => s.isActive && (groupFilter === 'all' || s.group === groupFilter))
      .sort((a, b) => a.group - b.group || a.fullName.localeCompare(b.fullName));
  }, [groupFilter, isGroupLeader, students, userGroup]);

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

  // Tính số lượng học sinh trong từng tổ
  const groupCounts = useMemo(() => {
    const c1 = students.filter((s) => s.isActive && s.group === 1).length;
    const c2 = students.filter((s) => s.isActive && s.group === 2).length;
    const c3 = students.filter((s) => s.isActive && s.group === 3).length;
    const all = students.filter((s) => s.isActive).length;
    return { 1: c1, 2: c2, 3: c3, all };
  }, [students]);

  // Xác định danh sách học sinh được áp dụng khi submit
  const targetStudents = useMemo(() => {
    if (!targetSelection) return [];

    if (targetSelection === 'ALL_CLASS') {
      return isClassLeader ? students.filter((s) => s.isActive) : [];
    }

    if (targetSelection.startsWith('ALL_GROUP_')) {
      const g = Number(targetSelection.replace('ALL_GROUP_', '')) as GroupNumber;
      if (isGroupLeader && g !== userGroup) return [];
      return students.filter((s) => s.isActive && s.group === g);
    }

    // Học sinh cụ thể
    const single = students.find((s) => s.id === targetSelection && s.isActive);
    if (!single) return [];
    if (isGroupLeader && single.group !== userGroup) return []; // Không cho phép chọn tổ khác
    return [single];
  }, [isClassLeader, isGroupLeader, students, targetSelection, userGroup]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!targetSelection) {
      setFormError('Vui lòng chọn đối tượng ghi nhận (học sinh hoặc toàn bộ tổ/lớp).');
      return;
    }

    if (!criterionId) {
      setFormError('Vui lòng chọn tiêu chí cộng/trừ điểm.');
      return;
    }

    if (targetStudents.length === 0) {
      setFormError('Không tìm thấy học sinh hợp lệ hoặc bạn không có quyền ghi điểm cho đối tượng này.');
      return;
    }

    // Kiểm tra bảo mật bổ sung cho Tổ trưởng
    if (isGroupLeader) {
      const hasOtherGroup = targetStudents.some((s) => s.group !== userGroup);
      if (hasOtherGroup) {
        setFormError(`Bạn là Tổ trưởng Tổ ${userGroup}, không được phép cập nhật thông tin cộng/trừ điểm ở tổ khác.`);
        return;
      }
    }

    const weekId = resolveWeekIdFromDate(date);

    // Ghi nhận hàng loạt (Toàn bộ tổ hoặc Toàn bộ lớp)
    if (targetStudents.length > 1) {
      const payloads = targetStudents.map((st) => ({
        studentId: st.id,
        criterionId,
        date,
        weekId,
        note: note.trim()
          ? `${note.trim()} (Áp dụng hàng loạt)`
          : targetSelection === 'ALL_CLASS'
          ? 'Áp dụng toàn bộ lớp'
          : `Áp dụng toàn bộ Tổ ${targetStudents[0].group}`,
      }));

      if (onSubmitBatchLogs) {
        await onSubmitBatchLogs(payloads);
      } else {
        // Fallback gọi từng log nếu không có batch handler
        for (const p of payloads) {
          onSubmitLog(p);
        }
      }
    } else {
      // Ghi nhận cho 1 học sinh cụ thể
      onSubmitLog({
        studentId: targetStudents[0].id,
        criterionId,
        date,
        weekId,
        note: note.trim(),
      });
    }

    setNote('');
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="h6" sx={{ color: '#0F172A', fontWeight: 700 }}>
          Lập phiếu ghi nhận điểm
        </Typography>
        <Chip
          icon={<SecurityOutlinedIcon fontSize="small" />}
          label={isClassLeader ? 'Cả lớp' : `Tổ ${userGroup}`}
          color={isClassLeader ? 'primary' : 'secondary'}
          size="small"
          sx={{ fontWeight: 600 }}
        />
      </Box>

      {/* Hiển thị vai trò và phạm vi cập nhật */}
      <Box
        sx={{
          mb: 2.5,
          p: 1.25,
          borderRadius: 1.5,
          bgcolor: isGroupLeader ? '#FEF3C7' : '#EFF6FF',
          border: `1px solid ${isGroupLeader ? '#FDE68A' : '#BFDBFE'}`,
        }}
      >
        <Typography variant="caption" sx={{ color: isGroupLeader ? '#92400E' : '#1E40AF', display: 'block', fontWeight: 600 }}>
          Vai trò của bạn: {roleDescription}
        </Typography>
        <Typography variant="caption" sx={{ color: '#475569', display: 'block', mt: 0.25 }}>
          {isGroupLeader
            ? `* Bạn chỉ được ghi nhận điểm cho học sinh thuộc Tổ ${userGroup}. Bạn có thể chọn từng bạn hoặc chọn "Toàn bộ tổ".`
            : '* Bạn có quyền cập nhật cho từng bạn ở bất kỳ tổ nào, hoặc chọn "Toàn bộ tổ" / "Toàn bộ lớp".'}
        </Typography>
      </Box>

      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {/* Chọn Loại ghi nhận (Cộng / Trừ) */}
          <Box>
            <Typography variant="caption" sx={{ color: '#475569', display: 'block', mb: 0.75, fontWeight: 600 }}>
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
                  fontWeight: entryType === 'bonus' ? 700 : 500,
                  boxShadow: entryType === 'bonus' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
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
                  fontWeight: entryType === 'deduction' ? 700 : 500,
                  boxShadow: entryType === 'deduction' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                  border:
                    entryType === 'deduction' ? '1px solid #FECACA' : '1px solid transparent',
                }}
              >
                Điểm trừ (-)
              </Button>
            </Stack>
          </Box>

          {/* Lọc nhanh theo tổ (Nếu là Lớp trưởng/phó/GVCN thì được chọn; Tổ trưởng thì bị khóa cố định ở tổ của mình) */}
          <FormControl size="small" fullWidth disabled={isGroupLeader}>
            <InputLabel id="conduct-group-label">Phạm vi tổ</InputLabel>
            <Select
              labelId="conduct-group-label"
              label="Phạm vi tổ"
              value={isGroupLeader ? userGroup : groupFilter}
              onChange={(e) => {
                if (!isGroupLeader) {
                  const val = e.target.value;
                  setGroupFilter(val === 'all' ? 'all' : (Number(val) as GroupNumber));
                  setTargetSelection('');
                }
              }}
            >
              {!isGroupLeader && <MenuItem value="all">Toàn lớp (3 tổ)</MenuItem>}
              {CONDUCT_GROUPS.map((g) => (
                <MenuItem
                  key={g}
                  value={g}
                  disabled={isGroupLeader && g !== userGroup}
                >
                  Tổ {g} {isGroupLeader && g === userGroup ? ' (Tổ của bạn)' : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Đối tượng áp dụng (Học sinh hoặc Toàn bộ tổ / Toàn bộ lớp) */}
          <FormControl size="small" fullWidth required>
            <InputLabel id="conduct-target-label">Đối tượng ghi nhận</InputLabel>
            <Select
              labelId="conduct-target-label"
              label="Đối tượng ghi nhận"
              value={targetSelection}
              onChange={(e) => setTargetSelection(e.target.value)}
            >
              {/* === CÁC LỰA CHỌN TẬP THỂ (TOÀN TỔ / TOÀN LỚP) === */}
              {isGroupLeader ? (
                // Dành riêng cho Tổ trưởng: Chỉ có lựa chọn "Toàn bộ tổ {userGroup}"
                <MenuItem
                  value={`ALL_GROUP_${userGroup}`}
                  sx={{
                    fontWeight: 700,
                    color: '#1D4ED8',
                    bgcolor: '#EFF6FF !important',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <GroupsOutlinedIcon fontSize="small" />
                  🌟 Toàn bộ Tổ {userGroup} ({groupCounts[userGroup]} học sinh)
                </MenuItem>
              ) : (
                // Dành cho Lớp trưởng / Lớp phó / GVCN: Toàn bộ lớp và Toàn bộ từng tổ
                <>
                  {groupFilter === 'all' && (
                    <MenuItem
                      value="ALL_CLASS"
                      sx={{
                        fontWeight: 700,
                        color: '#1D4ED8',
                        bgcolor: '#EFF6FF !important',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <GroupsOutlinedIcon fontSize="small" />
                      🌟 Toàn bộ lớp ({groupCounts.all} học sinh)
                    </MenuItem>
                  )}

                  {groupFilter === 'all' ? (
                    CONDUCT_GROUPS.map((g) => (
                      <MenuItem
                        key={`all_g_${g}`}
                        value={`ALL_GROUP_${g}`}
                        sx={{ fontWeight: 600, color: '#2563EB', pl: 3 }}
                      >
                        ⭐ Toàn bộ Tổ {g} ({groupCounts[g]} học sinh)
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem
                      value={`ALL_GROUP_${groupFilter}`}
                      sx={{
                        fontWeight: 700,
                        color: '#1D4ED8',
                        bgcolor: '#EFF6FF !important',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <GroupsOutlinedIcon fontSize="small" />
                      ⭐ Toàn bộ Tổ {groupFilter} ({groupCounts[groupFilter]} học sinh)
                    </MenuItem>
                  )}
                </>
              )}

              <Divider sx={{ my: 0.5 }} />

              {/* === DANH SÁCH TỪNG HỌC SINH CỤ THỂ === */}
              {selectableStudents.length === 0 ? (
                <MenuItem value="" disabled>
                  Không có học sinh trong danh sách
                </MenuItem>
              ) : (
                selectableStudents.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    <PersonOutlineOutlinedIcon fontSize="small" sx={{ mr: 1, color: '#64748B' }} />
                    {s.fullName} — {s.studentCode} (Tổ {s.group})
                    {s.monitorTitle && s.monitorTitle !== 'Thành viên' && (
                      <Chip label={s.monitorTitle} size="small" sx={{ ml: 1, height: 18, fontSize: '0.65rem' }} />
                    )}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          {/* Hộp thông báo xem trước đối tượng áp dụng */}
          {targetStudents.length > 0 && (
            <Box
              sx={{
                p: 1.25,
                borderRadius: 1.5,
                bgcolor: targetStudents.length > 1 ? '#EFF6FF' : '#F8FAFC',
                border: `1px dashed ${targetStudents.length > 1 ? '#3B82F6' : '#CBD5E1'}`,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#1E293B', display: 'block' }}>
                {targetStudents.length > 1 ? (
                  <>
                    👥 Áp dụng hàng loạt cho: <strong>{targetStudents.length} học sinh</strong>{' '}
                    {targetSelection === 'ALL_CLASS' ? '(Cả lớp)' : `(Tổ ${targetStudents[0].group})`}
                  </>
                ) : (
                  <>
                    👤 Áp dụng cho: <strong>{targetStudents[0].fullName}</strong> (Tổ {targetStudents[0].group})
                  </>
                )}
              </Typography>
            </Box>
          )}

          {/* Tiêu chí áp dụng */}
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
                  fontWeight: 700,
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
            placeholder="VD: Phát biểu giải bài tập môn Toán, đồng phục chỉnh tề..."
          />

          <Button
            type="submit"
            variant="contained"
            color={entryType === 'bonus' ? 'primary' : 'error'}
            startIcon={<AddTaskOutlinedIcon fontSize="small" />}
            sx={{ fontWeight: 700, py: 1 }}
          >
            {targetStudents.length > 1
              ? `Lưu phiếu ${entryType === 'bonus' ? 'cộng điểm' : 'trừ điểm'} (${targetStudents.length} bạn)`
              : `Lưu phiếu ${entryType === 'bonus' ? 'cộng điểm' : 'trừ điểm'}`}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
