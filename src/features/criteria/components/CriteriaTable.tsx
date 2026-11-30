import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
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
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import type {
  CriterionCategory,
  CriterionType,
  ScoringCriterion,
} from '../../../core/types/domain';
import {
  CRITERION_CATEGORIES,
  CRITERION_TYPE_FILTER_TABS,
  CRITERION_TYPE_LABELS,
} from '../constants';

interface CriteriaTableProps {
  criteria: ScoringCriterion[];
  search: string;
  categoryFilter: CriterionCategory | 'all';
  typeFilter: CriterionType | 'all';
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: CriterionCategory | 'all') => void;
  onTypeFilterChange: (value: CriterionType | 'all') => void;
  onToggleActive: (criterionId: string) => void;
  onEdit: (criterion: ScoringCriterion) => void;
  onDelete: (criterionId: string) => void;
}

export function CriteriaTable({
  criteria,
  search,
  categoryFilter,
  typeFilter,
  onSearchChange,
  onCategoryFilterChange,
  onTypeFilterChange,
  onToggleActive,
  onEdit,
  onDelete,
}: CriteriaTableProps) {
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
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexGrow: 1 }}>
          <TextField
            size="small"
            placeholder="Tìm tiêu chí theo tên hoặc mô tả..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 280 } }}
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
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <Select
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value as CriterionCategory | 'all')}
            >
              <MenuItem value="all">Tất cả nhóm</MenuItem>
              {CRITERION_CATEGORIES.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {cat}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Stack direction="row" spacing={0.75} sx={{ bgcolor: '#F1F5F9', p: 0.5, borderRadius: 1.5 }}>
          {CRITERION_TYPE_FILTER_TABS.map((tab) => (
            <Button
              key={tab.value}
              size="small"
              onClick={() => onTypeFilterChange(tab.value)}
              sx={{
                minWidth: 0,
                px: 1.5,
                py: 0.5,
                fontSize: '0.8125rem',
                bgcolor: typeFilter === tab.value ? '#FFFFFF' : 'transparent',
                color: typeFilter === tab.value ? '#0F172A' : '#475569',
                border: typeFilter === tab.value ? '1px solid #E2E8F0' : '1px solid transparent',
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
              <TableCell>Tên tiêu chí &amp; mô tả</TableCell>
              <TableCell sx={{ width: 120 }}>Nhóm</TableCell>
              <TableCell sx={{ width: 120 }}>Loại</TableCell>
              <TableCell align="right" sx={{ width: 110 }}>
                Mức điểm
              </TableCell>
              <TableCell align="center" sx={{ width: 120 }}>
                Áp dụng
              </TableCell>
              <TableCell align="right" sx={{ width: 110 }}>
                Thao tác
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {criteria.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Không có tiêu chí nào khớp với điều kiện lọc.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              criteria.map((item) => {
                const isBonus = item.type === 'bonus';
                return (
                  <TableRow key={item.id} hover sx={{ opacity: item.isActive ? 1 : 0.6 }}>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>
                        {item.name}
                      </Typography>
                      {item.description && (
                        <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                          {item.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ color: '#475569' }}>{item.category}</TableCell>
                    <TableCell>
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: isBonus ? '#15803D' : '#B91C1C',
                        }}
                      >
                        {CRITERION_TYPE_LABELS[item.type]}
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
                      {isBonus ? `+${item.points}` : `-${item.points}`}
                    </TableCell>
                    <TableCell align="center">
                      <Switch
                        size="small"
                        checked={item.isActive}
                        onChange={() => onToggleActive(item.id)}
                        slotProps={{ input: { 'aria-label': `Bật tắt ${item.name}` } }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Sửa tiêu chí">
                        <IconButton size="small" onClick={() => onEdit(item)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa tiêu chí">
                        <IconButton size="small" color="error" onClick={() => onDelete(item.id)}>
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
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
