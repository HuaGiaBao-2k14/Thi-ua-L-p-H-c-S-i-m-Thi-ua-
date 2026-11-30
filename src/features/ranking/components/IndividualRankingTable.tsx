import {
  Box,
  Button,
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
  Typography,
} from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import type { GroupNumber } from '../../../core/types/domain';
import { GRADE_STYLE_MAP, RANKING_GROUPS } from '../constants';
import type { StudentWeeklyRankingRow } from '../types';

interface IndividualRankingTableProps {
  rows: StudentWeeklyRankingRow[];
  currentStudentId: string | undefined;
  search: string;
  groupFilter: GroupNumber | 'all';
  onSearchChange: (value: string) => void;
  onGroupFilterChange: (value: GroupNumber | 'all') => void;
}

export function IndividualRankingTable({
  rows,
  currentStudentId,
  search,
  groupFilter,
  onSearchChange,
  onGroupFilterChange,
}: IndividualRankingTableProps) {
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
          placeholder="Tìm học sinh theo tên..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 290 } }}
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
          <Button
            size="small"
            onClick={() => onGroupFilterChange('all')}
            sx={{
              minWidth: 0,
              px: 1.5,
              py: 0.5,
              fontSize: '0.8125rem',
              bgcolor: groupFilter === 'all' ? '#FFFFFF' : 'transparent',
              color: groupFilter === 'all' ? '#0F172A' : '#475569',
              border: groupFilter === 'all' ? '1px solid #E2E8F0' : '1px solid transparent',
            }}
          >
            Tất cả
          </Button>
          {RANKING_GROUPS.map((g) => (
            <Button
              key={g}
              size="small"
              onClick={() => onGroupFilterChange(g)}
              sx={{
                minWidth: 0,
                px: 1.5,
                py: 0.5,
                fontSize: '0.8125rem',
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

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell align="center" sx={{ width: 72 }}>
                Hạng
              </TableCell>
              <TableCell>Học sinh</TableCell>
              <TableCell sx={{ width: 76 }}>Tổ</TableCell>
              <TableCell align="right" sx={{ width: 96 }}>
                Điểm cộng
              </TableCell>
              <TableCell align="right" sx={{ width: 96 }}>
                Điểm trừ
              </TableCell>
              <TableCell align="right" sx={{ width: 112 }}>
                Tổng điểm
              </TableCell>
              <TableCell sx={{ width: 130 }}>Xếp loại</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" sx={{ color: '#64748B' }}>
                    Chưa có học sinh nào trong danh sách lớp.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => {
              const isSelf = currentStudentId === row.studentId;
              const gradeStyle = GRADE_STYLE_MAP[row.gradeLabel];
              return (
                <TableRow key={row.studentId} hover sx={{ bgcolor: isSelf ? '#EFF6FF' : 'inherit' }}>
                  <TableCell
                    align="center"
                    className="tabular-nums"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 700,
                      color: row.rank <= 3 ? '#1D4ED8' : '#475569',
                    }}
                  >
                    #{row.rank}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>
                      {row.fullName}
                      {isSelf ? ' (Bạn)' : ''}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748B' }}>
                      {row.monitorTitle}
                    </Typography>
                  </TableCell>
                  <TableCell className="tabular-nums">Tổ {row.group}</TableCell>
                  <TableCell
                    align="right"
                    className="tabular-nums"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: row.bonusPoints > 0 ? '#15803D' : '#94A3B8',
                    }}
                  >
                    {row.bonusPoints > 0 ? `+${row.bonusPoints}` : '0'}
                  </TableCell>
                  <TableCell
                    align="right"
                    className="tabular-nums"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: row.deductionPoints > 0 ? '#B91C1C' : '#94A3B8',
                    }}
                  >
                    {row.deductionPoints > 0 ? `-${row.deductionPoints}` : '0'}
                  </TableCell>
                  <TableCell
                    align="right"
                    className="tabular-nums"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: '#0F172A',
                    }}
                  >
                    {row.totalScore}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: gradeStyle.color }}>
                      {row.gradeLabel}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            }))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
