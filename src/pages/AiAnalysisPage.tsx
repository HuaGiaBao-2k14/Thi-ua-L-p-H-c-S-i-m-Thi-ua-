import { Component, type ReactNode } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { AiAnalysisView } from '../features/ai-analysis';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AiAnalysisErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Có lỗi xảy ra khi hiển thị giao diện.' };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Lỗi giao diện Phân tích AI:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ p: 4, maxWidth: 700, mx: 'auto', textAlign: 'center' }}>
          <Paper
            variant="outlined"
            sx={{
              p: 4,
              borderRadius: 3,
              bgcolor: '#FEF2F2',
              borderColor: '#FECACA',
            }}
          >
            <AutoAwesomeOutlinedIcon sx={{ fontSize: 48, color: '#DC2626', mb: 1.5 }} />
            <Typography variant="h6" sx={{ color: '#991B1B', fontWeight: 800, mb: 1 }}>
              Tạm thời chưa thể tải giao diện Phân tích AI
            </Typography>
            <Typography variant="body2" sx={{ color: '#7F1D1D', mb: 2.5 }}>
              Chi tiết lỗi: {this.state.errorMessage}
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              sx={{ fontWeight: 600 }}
            >
              Tải lại trang
            </Button>
          </Paper>
        </Box>
      );
    }

    return this.props.children;
  }
}

export function AiAnalysisPage() {
  return (
    <AiAnalysisErrorBoundary>
      <AiAnalysisView />
    </AiAnalysisErrorBoundary>
  );
}
