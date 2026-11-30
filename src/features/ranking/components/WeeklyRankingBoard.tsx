import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { useAuth } from '../../../core/hooks/useAuth';
import { useClassroom } from '../../../core/hooks/useClassroom';
import type { GroupNumber } from '../../../core/types/domain';
import { getWeekLabel } from '../../../core/utils/dateWeek';
import {
  calculateWeeklyRankings,
  exportWeeklyRankingCsv,
} from '../services/rankingService';
import { GroupRankingStrip } from './GroupRankingStrip';
import { IndividualRankingTable } from './IndividualRankingTable';

export function WeeklyRankingBoard() {
  const { currentUser } = useAuth();
  const { dataset, selectedWeekId } = useClassroom();
  const navigate = useNavigate();

  const [groupFilter, setGroupFilter] = useState<GroupNumber | 'all'>('all');
  const [search, setSearch] = useState('');

  const { studentRankings, groupRankings, classStats } = useMemo(
    () => calculateWeeklyRankings(dataset, selectedWeekId),
    [dataset, selectedWeekId],
  );

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return studentRankings.filter((row) => {
      if (groupFilter !== 'all' && row.group !== groupFilter) return false;
      if (!query) return true;
      return (
        row.fullName.toLowerCase().includes(query) ||
        row.studentCode.toLowerCase().includes(query)
      );
    });
  }, [groupFilter, search, studentRankings]);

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
          <Typography variant="h5" sx={{ color: '#0F172A' }}>
            Bảng xếp hạng thi đua — {getWeekLabel(selectedWeekId)}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {currentUser?.role === 'teacher' && (
            <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<AutoAwesomeOutlinedIcon fontSize="small" />}
              onClick={() => navigate('/ai-analysis')}
              sx={{ fontWeight: 600, textTransform: 'none' }}
            >
              Phân tích AI tuần này
            </Button>
          )}
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<DownloadOutlinedIcon fontSize="small" />}
            onClick={() => exportWeeklyRankingCsv(selectedWeekId, studentRankings)}
            sx={{ borderColor: '#CBD5E1', color: '#0F172A' }}
          >
            Xuất CSV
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
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Điểm trung bình lớp
          </Typography>
          <Typography
            variant="h5"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#0F172A' }}
          >
            {classStats.averageScore}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Thang gốc {dataset.settings.baseWeeklyScore} điểm
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Dẫn đầu cá nhân
          </Typography>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, color: '#1D4ED8' }}>
            {classStats.topStudentName}
          </Typography>
          <Typography
            variant="caption"
            className="tabular-nums"
            sx={{ color: '#15803D', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}
          >
            {classStats.topStudentScore} điểm
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tổ dẫn đầu tuần
          </Typography>
          <Typography
            variant="h5"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#0F172A' }}
          >
            {classStats.topGroup ? `Tổ ${classStats.topGroup}` : '—'}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Theo điểm trung bình tổ
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tổng cộng / trừ toàn lớp
          </Typography>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: 'baseline' }}
            className="tabular-nums"
          >
            <Typography
              variant="h6"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#15803D' }}
            >
              +{classStats.totalBonusPoints}
            </Typography>
            <Typography variant="body2" sx={{ color: '#94A3B8' }}>
              /
            </Typography>
            <Typography
              variant="h6"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#B91C1C' }}
            >
              -{classStats.totalDeductionPoints}
            </Typography>
          </Stack>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Tự động cập nhật tức thì
          </Typography>
        </Paper>
      </Box>

      <GroupRankingStrip groupRankings={groupRankings} />

      <IndividualRankingTable
        rows={visibleStudents}
        currentStudentId={currentUser?.studentId}
        search={search}
        groupFilter={groupFilter}
        onSearchChange={setSearch}
        onGroupFilterChange={setGroupFilter}
      />
    </Stack>
  );
}
