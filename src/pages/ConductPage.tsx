import { Box, Stack, Typography } from '@mui/material';
import { ScoreEntryPanel } from '../features/conduct';

export function ConductPage() {
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ color: '#0F172A', mb: 0.5 }}>
          Ghi nhận nề nếp thi đua
        </Typography>
        <Typography variant="body2" sx={{ color: '#475569' }}>
          Ban cán sự và Giáo viên chủ nhiệm ghi nhận điểm cộng/trừ các hành vi nề nếp của học sinh.
        </Typography>
      </Box>

      <ScoreEntryPanel />
    </Stack>
  );
}
