import { useMemo, useState } from 'react';
import { Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import { useClassroom } from '../../../core/hooks/useClassroom';
import type {
  CriterionCategory,
  CriterionType,
  ScoringCriterion,
} from '../../../core/types/domain';
import { countCriteriaStats, filterCriteria } from '../services/criteriaService';
import type { CriterionFormValues } from '../types';
import { CriteriaTable } from './CriteriaTable';
import { CriterionFormDialog } from './CriterionFormDialog';

export function CriteriaManager() {
  const {
    dataset,
    saveCriterion,
    toggleCriterionActive,
    deleteCriterion,
    updateBaseWeeklyScore,
  } = useClassroom();

  const [typeFilter, setTypeFilter] = useState<CriterionType | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CriterionCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCriterion, setEditingCriterion] = useState<ScoringCriterion | null>(null);
  const [baseScoreInput, setBaseScoreInput] = useState(String(dataset.settings.baseWeeklyScore));

  const stats = useMemo(() => countCriteriaStats(dataset.criteria), [dataset.criteria]);
  const filtered = useMemo(
    () =>
      filterCriteria(dataset.criteria, {
        type: typeFilter,
        category: categoryFilter,
        search,
      }),
    [categoryFilter, dataset.criteria, search, typeFilter],
  );

  const handleCreate = () => {
    setEditingCriterion(null);
    setDialogOpen(true);
  };

  const handleEdit = (criterion: ScoringCriterion) => {
    setEditingCriterion(criterion);
    setDialogOpen(true);
  };

  const handleSubmit = (values: CriterionFormValues) => {
    saveCriterion(values);
  };

  const handleSaveBaseScore = () => {
    const parsed = Number.parseInt(baseScoreInput, 10);
    if (Number.isFinite(parsed)) {
      updateBaseWeeklyScore(parsed);
    }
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
            Thiết lập tiêu chí chấm điểm thi đua
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Quy định danh mục điểm cộng, điểm trừ và điểm khởi đầu đầu tuần áp dụng thống nhất cho
            toàn lớp.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddOutlinedIcon fontSize="small" />}
          onClick={handleCreate}
        >
          Thêm tiêu chí mới
        </Button>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr) 1.4fr' },
          gap: 2,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tổng tiêu chí
          </Typography>
          <Typography
            variant="h6"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}
          >
            {stats.total} tiêu chí
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            {stats.activeCount} đang áp dụng
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tiêu chí điểm cộng
          </Typography>
          <Typography
            variant="h6"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: '#15803D' }}
          >
            {stats.bonusCount} mục
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Khen thưởng rèn luyện
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tiêu chí điểm trừ
          </Typography>
          <Typography
            variant="h6"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: '#B91C1C' }}
          >
            {stats.deductionCount} mục
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Nhắc nhở vi phạm nề nếp
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 1 }}>
            Điểm khởi đầu đầu tuần (mặc định 100)
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextField
              size="small"
              type="number"
              value={baseScoreInput}
              onChange={(e) => setBaseScoreInput(e.target.value)}
              slotProps={{ htmlInput: { min: 50, max: 200 } }}
              sx={{ width: 100 }}
            />
            <Button size="small" variant="outlined" onClick={handleSaveBaseScore}>
              Cập nhật
            </Button>
          </Stack>
        </Paper>
      </Box>

      <CriteriaTable
        criteria={filtered}
        search={search}
        categoryFilter={categoryFilter}
        typeFilter={typeFilter}
        onSearchChange={setSearch}
        onCategoryFilterChange={setCategoryFilter}
        onTypeFilterChange={setTypeFilter}
        onToggleActive={toggleCriterionActive}
        onEdit={handleEdit}
        onDelete={deleteCriterion}
      />

      <CriterionFormDialog
        open={dialogOpen}
        editingCriterion={editingCriterion}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}
