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
import type {
  CriterionCategory,
  CriterionType,
  ScoringCriterion,
} from '../../../core/types/domain';
import { CRITERION_CATEGORIES } from '../constants';
import { validateCriterionForm } from '../services/criteriaService';
import type { CriterionFormValues } from '../types';

interface CriterionFormDialogProps {
  open: boolean;
  editingCriterion: ScoringCriterion | null;
  onClose: () => void;
  onSubmit: (values: CriterionFormValues) => void;
}

export function CriterionFormDialog({
  open,
  editingCriterion,
  onClose,
  onSubmit,
}: CriterionFormDialogProps) {
  const [values, setValues] = useState<CriterionFormValues>({
    name: '',
    type: 'bonus',
    category: 'Học tập',
    points: 2,
    description: '',
    isActive: true,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingCriterion) {
      setValues({
        id: editingCriterion.id,
        name: editingCriterion.name,
        type: editingCriterion.type,
        category: editingCriterion.category,
        points: editingCriterion.points,
        description: editingCriterion.description,
        isActive: editingCriterion.isActive,
      });
    } else {
      setValues({
        name: '',
        type: 'bonus',
        category: 'Học tập',
        points: 3,
        description: '',
        isActive: true,
      });
    }
  }, [editingCriterion, open]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateCriterionForm(values);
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
          {editingCriterion ? 'Chỉnh sửa tiêu chí chấm điểm' : 'Thêm tiêu chí chấm điểm mới'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Tên tiêu chí"
              required
              fullWidth
              value={values.name}
              onChange={(e) => setValues((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="VD: Đạt điểm 9-10 bài kiểm tra 15 phút"
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth>
                <InputLabel id="criterion-type-label">Loại điểm</InputLabel>
                <Select
                  labelId="criterion-type-label"
                  label="Loại điểm"
                  value={values.type}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, type: e.target.value as CriterionType }))
                  }
                >
                  <MenuItem value="bonus">Điểm cộng (+)</MenuItem>
                  <MenuItem value="deduction">Điểm trừ (-)</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel id="criterion-category-label">Nhóm tiêu chí</InputLabel>
                <Select
                  labelId="criterion-category-label"
                  label="Nhóm tiêu chí"
                  value={values.category}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      category: e.target.value as CriterionCategory,
                    }))
                  }
                >
                  {CRITERION_CATEGORIES.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Mức điểm"
                type="number"
                required
                slotProps={{ htmlInput: { min: 1, max: 50 } }}
                value={values.points}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, points: Number(e.target.value) }))
                }
                sx={{ width: { xs: '100%', sm: 130 } }}
              />
            </Stack>

            <TextField
              label="Mô tả quy định áp dụng"
              multiline
              rows={3}
              fullWidth
              value={values.description}
              onChange={(e) => setValues((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Ghi rõ điều kiện cộng hoặc trừ điểm để Ban cán sự và học sinh thống nhất áp dụng..."
            />

            <FormControlLabel
              control={
                <Switch
                  checked={values.isActive}
                  onChange={(e) => setValues((prev) => ({ ...prev, isActive: e.target.checked }))}
                />
              }
              label="Đang áp dụng tiêu chí này cho lớp"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Hủy
          </Button>
          <Button type="submit" variant="contained">
            {editingCriterion ? 'Lưu tiêu chí' : 'Tạo tiêu chí'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
