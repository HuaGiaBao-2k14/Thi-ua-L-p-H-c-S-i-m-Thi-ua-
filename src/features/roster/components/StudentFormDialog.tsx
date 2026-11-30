import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import type { GroupNumber, MonitorTitle, StudentRecord } from '../../../core/types/domain';
import { CLASS_GROUPS, DEFAULT_STUDENT_EMAIL_DOMAIN, MONITOR_TITLES } from '../constants';
import { createNextStudentCode, validateStudentForm } from '../services/rosterService';
import type { StudentFormValues } from '../types';

interface StudentFormDialogProps {
  open: boolean;
  editingStudent: StudentRecord | null;
  existingStudents: StudentRecord[];
  onClose: () => void;
  onSubmit: (values: StudentFormValues) => void;
}

export function StudentFormDialog({
  open,
  editingStudent,
  existingStudents,
  onClose,
  onSubmit,
}: StudentFormDialogProps) {
  const [values, setValues] = useState<StudentFormValues>({
    studentCode: '',
    fullName: '',
    group: 1,
    monitorTitle: 'Thành viên',
    email: '',
    isActive: true,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingStudent) {
      setValues({
        id: editingStudent.id,
        studentCode: editingStudent.studentCode,
        fullName: editingStudent.fullName,
        group: editingStudent.group,
        monitorTitle: editingStudent.monitorTitle,
        email: editingStudent.email,
        isActive: editingStudent.isActive,
      });
    } else {
      const nextCode = createNextStudentCode(existingStudents);
      setValues({
        studentCode: nextCode,
        fullName: '',
        group: 1,
        monitorTitle: 'Thành viên',
        email: `${nextCode.toLowerCase()}@${DEFAULT_STUDENT_EMAIL_DOMAIN}`,
        isActive: true,
      });
    }
  }, [editingStudent, existingStudents, open]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateStudentForm(values, existingStudents);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSubmit(values);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingStudent ? 'Cập nhật thông tin học sinh' : 'Thêm học sinh mới'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {error && <Alert severity="error">{error}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Mã học sinh"
                required
                value={values.studentCode}
                onChange={(e) => setValues((prev) => ({ ...prev, studentCode: e.target.value }))}
                sx={{ width: { xs: '100%', sm: 170 } }}
              />
              <TextField
                label="Họ và tên"
                required
                fullWidth
                value={values.fullName}
                onChange={(e) => setValues((prev) => ({ ...prev, fullName: e.target.value }))}
                placeholder="VD: Nguyễn Văn An"
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth>
                <InputLabel id="student-group-label">Tổ học tập</InputLabel>
                <Select
                  labelId="student-group-label"
                  label="Tổ học tập"
                  value={values.group}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      group: Number(e.target.value) as GroupNumber,
                    }))
                  }
                >
                  {CLASS_GROUPS.map((group) => (
                    <MenuItem key={group} value={group}>
                      Tổ {group}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel id="student-role-label">Chức vụ trong lớp</InputLabel>
                <Select
                  labelId="student-role-label"
                  label="Chức vụ trong lớp"
                  value={values.monitorTitle}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      monitorTitle: e.target.value as MonitorTitle,
                    }))
                  }
                >
                  {MONITOR_TITLES.map((title) => (
                    <MenuItem key={title} value={title}>
                      {title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>

            <TextField
              label="Email tài khoản học sinh"
              type="email"
              required
              fullWidth
              value={values.email}
              onChange={(e) => setValues((prev) => ({ ...prev, email: e.target.value }))}
              helperText="Tài khoản đăng nhập sẽ tự động đồng bộ (mật khẩu mặc định: 123456). Gán chức vụ Ban cán sự sẽ tự động cấp quyền ghi điểm."
            />

            <FormControlLabel
              control={
                <Switch
                  checked={values.isActive}
                  onChange={(e) => setValues((prev) => ({ ...prev, isActive: e.target.checked }))}
                />
              }
              label="Đang theo học tại lớp"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Hủy
          </Button>
          <Button type="submit" variant="contained">
            {editingStudent ? 'Lưu thay đổi' : 'Thêm học sinh'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
