import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '../../../core/hooks/useAuth';
import { useClassroom } from '../../../core/hooks/useClassroom';
import { getDefaultRouteForRole } from '../services/authFeatureService';

export function LoginPanel() {
  const { loginWithCredentials } = useAuth();
  const { dataset } = useClassroom();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const result = await loginWithCredentials(username, password);
      if (!result.success || !result.user) {
        setErrorMessage(result.error ?? 'Sai tài khoản hoặc mật khẩu');
        return;
      }

      navigate(getDefaultRouteForRole(result.user.role), { replace: true });
    } catch {
      setErrorMessage('Sai tài khoản hoặc mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#F8FAFC',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, md: 4 },
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 460,
          mx: 'auto',
        }}
      >
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 3, sm: 4.5 },
            bgcolor: '#FFFFFF',
            borderRadius: 2.5,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, mb: 3 }}>
            <Box
              component="img"
              src="/tqt_1_logo.png"
              alt="Logo THCS Trần Quốc Toản"
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                objectFit: 'contain',
                flexShrink: 0,
              }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ color: '#0F172A', fontWeight: 700, lineHeight: 1.2 }}>
                Sổ Thi Đua Lớp Học
              </Typography>
              <Typography variant="caption" noWrap sx={{ color: '#64748B', display: 'block' }}>
                {dataset.settings.className}
              </Typography>
            </Box>
          </Box>

          <Typography variant="h5" sx={{ color: '#0F172A', mb: 1, fontWeight: 700 }}>
            Đăng nhập hệ thống
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569', mb: 3 }}>
            Sử dụng tài khoản được cấp cho Giáo viên chủ nhiệm, Ban cán sự hoặc Học sinh.
          </Typography>

          {errorMessage && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {errorMessage}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2.5}>
              <TextField
                label="Tên đăng nhập hoặc Email"
                fullWidth
                required
                disabled={loading}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
              />
              <TextField
                label="Mật khẩu"
                type="password"
                fullWidth
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                sx={{ py: 1.25, fontWeight: 600 }}
              >
                {loading ? 'Đang xác thực...' : 'Đăng nhập'}
              </Button>
            </Stack>
          </Box>

          <Box sx={{ mt: 3.5, pt: 2.5, borderTop: '1px solid #E2E8F0' }}>
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', textAlign: 'center' }}>
              GVCN: {dataset.settings.homeroomTeacherName} · Năm học {dataset.settings.schoolYear}
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
