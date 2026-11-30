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
  Typography,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import RestartAltOutlinedIcon from '@mui/icons-material/RestartAltOutlined';
import { useClassroom } from '../../../core/hooks/useClassroom';
import type { GroupNumber, StudentRecord } from '../../../core/types/domain';
import { buildRosterSummary, filterStudents } from '../services/rosterService';
import type { StudentFormValues } from '../types';
import { RosterTable } from './RosterTable';
import { StudentFormDialog } from './StudentFormDialog';

export function ClassRosterManager() {
  const { dataset, saveStudent, deleteStudent, resetDemoData } = useClassroom();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<GroupNumber | 'all'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);

  const summary = useMemo(() => buildRosterSummary(dataset.students), [dataset.students]);
  const filteredStudents = useMemo(
    () => filterStudents(dataset.students, { search, group: groupFilter }),
    [dataset.students, groupFilter, search],
  );

  const handleCreateClick = () => {
    setEditingStudent(null);
    setDialogOpen(true);
  };

  const handleEditClick = (student: StudentRecord) => {
    setEditingStudent(student);
    setDialogOpen(true);
  };

  const handleFormSubmit = (values: StudentFormValues) => {
    saveStudent(values);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteStudent(deleteTarget.id);
    setDeleteTarget(null);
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
            Quản lý danh sách lớp {dataset.settings.className}
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Phân tổ học tập, bổ nhiệm Ban cán sự và đồng bộ tài khoản đăng nhập cho từng học sinh.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<RestartAltOutlinedIcon fontSize="small" />}
            onClick={resetDemoData}
            sx={{ borderColor: '#CBD5E1', color: '#334155' }}
          >
            Khôi phục dữ liệu mẫu
          </Button>
          <Button
            variant="contained"
            startIcon={<AddOutlinedIcon fontSize="small" />}
            onClick={handleCreateClick}
          >
            Thêm học sinh
          </Button>
        </Stack>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
        }}
      >
        {[
          {
            label: 'Sĩ số toàn lớp',
            value: `${summary.totalStudents} học sinh`,
            detail: `${summary.activeStudents} đang học`,
          },
          {
            label: 'Kiểm kê Tổ 1',
            value: `${summary.byGroup[1]} thành viên`,
            detail: 'Số lượng học sinh Tổ 1',
          },
          {
            label: 'Kiểm kê Tổ 2',
            value: `${summary.byGroup[2]} thành viên`,
            detail: 'Số lượng học sinh Tổ 2',
          },
          {
            label: 'Kiểm kê Tổ 3',
            value: `${summary.byGroup[3]} thành viên`,
            detail: 'Số lượng học sinh Tổ 3',
          },
        ].map((metric) => (
          <Paper key={metric.label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
              {metric.label}
            </Typography>
            <Typography
              variant="h6"
              className="tabular-nums"
              sx={{ color: '#0F172A', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}
            >
              {metric.value}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              {metric.detail}
            </Typography>
          </Paper>
        ))}
      </Box>

      <RosterTable
        students={filteredStudents}
        search={search}
        groupFilter={groupFilter}
        onSearchChange={setSearch}
        onGroupFilterChange={setGroupFilter}
        onClearFilters={() => {
          setSearch('');
          setGroupFilter('all');
        }}
        onEdit={handleEditClick}
        onDelete={setDeleteTarget}
      />

      <StudentFormDialog
        open={dialogOpen}
        editingStudent={editingStudent}
        existingStudents={dataset.students}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Xác nhận xóa học sinh</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Bạn có chắc chắn muốn xóa học sinh <strong>{deleteTarget?.fullName}</strong> (
            {deleteTarget?.studentCode})? Toàn bộ lịch sử điểm và chuyên cần của học sinh này cũng
            sẽ bị xóa khỏi dữ liệu lớp.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} color="inherit">
            Hủy
          </Button>
          <Button onClick={handleConfirmDelete} variant="contained" color="error">
            Xóa học sinh
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
