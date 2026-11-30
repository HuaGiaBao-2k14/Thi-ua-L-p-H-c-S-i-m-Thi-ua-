import { useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import { useAuth } from '../../../core/hooks/useAuth';
import { useClassroom } from '../../../core/hooks/useClassroom';
import { getWeekLabel } from '../../../core/utils/dateWeek';
import { buildPersonalStanding } from '../services/studentPortalService';
import { StudentHistoryTables } from './StudentHistoryTables';

export function StudentOverviewPanel() {
  const { currentUser } = useAuth();
  const { dataset, selectedWeekId } = useClassroom();

  const standing = useMemo(() => {
    if (!currentUser?.studentId) return null;
    return buildPersonalStanding(dataset, currentUser.studentId, selectedWeekId);
  }, [currentUser?.studentId, dataset, selectedWeekId]);

  if (!standing) {
    return (
      <Alert severity="info">
        Tài khoản hiện tại không gắn với hồ sơ học sinh. Vui lòng xem bảng xếp hạng toàn lớp.
      </Alert>
    );
  }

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
            Kết quả rèn luyện cá nhân — {standing.student.fullName}
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            {standing.student.studentCode} · Tổ {standing.student.group} ·{' '}
            {standing.student.monitorTitle} · {getWeekLabel(selectedWeekId)}
          </Typography>
        </Box>

        <Button
          component={RouterLink}
          to="/ranking"
          variant="outlined"
          color="inherit"
          startIcon={<EmojiEventsOutlinedIcon fontSize="small" />}
          sx={{ borderColor: '#CBD5E1', color: '#0F172A' }}
        >
          Xem bảng xếp hạng lớp
        </Button>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 2,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Tổng điểm tuần
          </Typography>
          <Typography
            variant="h4"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#1D4ED8' }}
          >
            {standing.totalScore}
          </Typography>
          <Typography variant="caption" sx={{ color: '#475569' }}>
            Xếp loại: <strong>{standing.gradeLabel}</strong>
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Thứ hạng trong lớp
          </Typography>
          <Typography
            variant="h4"
            className="tabular-nums"
            sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#0F172A' }}
          >
            #{standing.classRank}
            <Typography
              component="span"
              variant="body2"
              sx={{ color: '#64748B', fontWeight: 500, ml: 0.5 }}
            >
              / {standing.totalClassStudents}
            </Typography>
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Hạng #{standing.groupRank}/{standing.totalGroupStudents} trong Tổ{' '}
            {standing.student.group}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5 }}>
            Biến động điểm tuần
          </Typography>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: 'baseline' }}
            className="tabular-nums"
          >
            <Typography
              variant="h5"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#15803D' }}
            >
              +{standing.approvedBonus}
            </Typography>
            <Typography variant="body2" sx={{ color: '#94A3B8' }}>
              /
            </Typography>
            <Typography
              variant="h5"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#B91C1C' }}
            >
              -{standing.approvedDeduction}
            </Typography>
          </Stack>
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Điểm gốc đầu tuần: {standing.baseScore}
          </Typography>
        </Paper>
      </Box>

      <StudentHistoryTables
        weekId={selectedWeekId}
        logs={standing.logs}
      />
    </Stack>
  );
}
