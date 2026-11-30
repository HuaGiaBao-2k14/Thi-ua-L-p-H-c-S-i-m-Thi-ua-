import { Box, Paper, Typography } from '@mui/material';
import type { GroupWeeklyRankingRow } from '../types';

interface GroupRankingStripProps {
  groupRankings: GroupWeeklyRankingRow[];
}

export function GroupRankingStrip({ groupRankings }: GroupRankingStripProps) {
  return (
    <Paper variant="outlined">
      <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid #E2E8F0' }}>
        <Typography variant="h6" sx={{ color: '#0F172A' }}>
          Xếp hạng thi đua giữa các Tổ
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
        }}
      >
        {groupRankings.map((groupRow, idx) => (
          <Box
            key={groupRow.group}
            sx={{
              p: 2.5,
              borderRight: { sm: idx < 2 ? '1px solid #E2E8F0' : 'none' },
              borderBottom: { xs: idx < 2 ? '1px solid #E2E8F0' : 'none', sm: 'none' },
              bgcolor: groupRow.rank === 1 ? '#F8FAFC' : '#FFFFFF',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                mb: 1,
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                Tổ {groupRow.group}
              </Typography>
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700,
                  color: groupRow.rank === 1 ? '#1D4ED8' : '#64748B',
                }}
              >
                Hạng #{groupRow.rank}
              </Typography>
            </Box>
            <Typography
              variant="h5"
              className="tabular-nums"
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                color: '#0F172A',
                mb: 0.75,
              }}
            >
              {groupRow.averageScore} đ
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
              {groupRow.memberCount} thành viên · Cộng +{groupRow.totalBonus} / Trừ -
              {groupRow.totalDeduction}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
