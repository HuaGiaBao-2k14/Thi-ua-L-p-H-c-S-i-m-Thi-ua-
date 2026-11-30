import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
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
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import StarOutlinedIcon from '@mui/icons-material/StarOutlined';
import StarBorderOutlinedIcon from '@mui/icons-material/StarBorderOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import {
  addApiKeyToFirestore,
  deleteApiKeyFromFirestore,
  setApiKeyTopPriority,
  subscribeApiKeysFromFirestore,
  updateApiKeyPriorityInFirestore,
} from '../services/apiKeyService';
import { maskApiKey } from '../services/aiGeminiService';
import type { ApiKeyItem } from '../types';

interface ApiKeyManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeyManagerModal({ open, onClose }: ApiKeyManagerModalProps) {
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [inputKey, setInputKey] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputPriority, setInputPriority] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeApiKeysFromFirestore(
      (keys) => {
        setApiKeys(keys);
        setLoading(false);
        // Tự động gợi ý priority cho form thêm mới
        if (keys.length === 0) {
          setInputPriority(1);
        } else {
          setInputPriority(keys.length + 1);
        }
      },
      (err) => {
        console.error('Lỗi lắng nghe API keys:', err);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) {
      setMessage({ type: 'error', text: 'Vui lòng nhập API Key' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);
    try {
      await addApiKeyToFirestore({
        key: inputKey.trim(),
        name: inputName.trim() || undefined,
        priority: Number(inputPriority) || 1,
      });

      setInputKey('');
      setInputName('');
      setMessage({ type: 'success', text: 'Đã lưu API Key mới vào Firebase (API-Key-List) thành công!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: `Lỗi khi lưu key: ${err?.message || err}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa "${name}"?`)) return;
    try {
      await deleteApiKeyFromFirestore(id);
      setMessage({ type: 'success', text: `Đã xóa "${name}" thành công.` });
    } catch (err: any) {
      setMessage({ type: 'error', text: `Lỗi xóa key: ${err?.message || err}` });
    }
  };

  const handleSetTopPriority = async (id: string, name: string) => {
    try {
      await setApiKeyTopPriority(id);
      setMessage({
        type: 'success',
        text: `Đã đẩy API Key "${name}" lên độ ưu tiên số 1! Key này sẽ được dùng đầu tiên cho các phân tích AI.`,
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: `Lỗi thay đổi ưu tiên: ${err?.message || err}` });
    }
  };

  const handleChangePriority = async (id: string, newPriority: number) => {
    if (newPriority < 1) return;
    try {
      await updateApiKeyPriorityInFirestore(id, newPriority);
    } catch (err: any) {
      setMessage({ type: 'error', text: `Lỗi cập nhật thứ tự: ${err?.message || err}` });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <KeyOutlinedIcon sx={{ color: '#2563EB', fontSize: 28 }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
              Quản lý API Key (Firebase: API-Key-List)
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              Lưu trữ danh sách API Key Google Gemini và quản lý độ ưu tiên sử dụng cho GVCN
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        {message && (
          <Alert
            severity={message.type}
            onClose={() => setMessage(null)}
            sx={{ mb: 2.5, borderRadius: 2 }}
          >
            {message.text}
          </Alert>
        )}

        {/* Form thêm mới API Key */}
        <Paper
          variant="outlined"
          sx={{
            p: 2.5,
            mb: 3,
            bgcolor: '#F8FAFC',
            borderRadius: 2,
            border: '1px solid #E2E8F0',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1E293B', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AddCircleOutlineOutlinedIcon fontSize="small" sx={{ color: '#2563EB' }} />
            Thêm API Key mới
          </Typography>

          <Box component="form" onSubmit={handleAddKey}>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Tên / Mô tả gợi nhớ"
                  placeholder="Ví dụ: Gemini Key 1 (Cá nhân)"
                  size="small"
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  sx={{ flex: 2 }}
                />
                <TextField
                  label="Độ ưu tiên"
                  type="number"
                  size="small"
                  helperText="1 là ưu tiên cao nhất"
                  value={inputPriority}
                  onChange={(e) => setInputPriority(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  sx={{ flex: 1, minWidth: 120 }}
                  slotProps={{ htmlInput: { min: 1 } }}
                />
              </Stack>

              <TextField
                label="API Key (Google Gemini API Key)"
                placeholder="AIzaSy..."
                size="small"
                fullWidth
                required
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                autoComplete="off"
              />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isSubmitting || !inputKey.trim()}
                  startIcon={<AddCircleOutlineOutlinedIcon />}
                  sx={{ fontWeight: 600 }}
                >
                  {isSubmitting ? 'Đang lưu...' : 'Lưu API Key vào Firebase'}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Paper>

        {/* Danh sách API Key */}
        <Box sx={{ mb: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1E293B', mb: 1 }}>
            Danh sách API Key hiện có ({apiKeys.length})
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mb: 2 }}>
            Hệ thống luôn chọn API Key có <strong>độ ưu tiên số 1</strong> để gửi yêu cầu phân tích AI. Nếu bị lỗi, bạn có thể đẩy key khác lên số 1.
          </Typography>

          {loading ? (
            <Typography variant="body2" sx={{ color: '#64748B', py: 3, textAlign: 'center' }}>
              Đang tải danh sách API Key...
            </Typography>
          ) : apiKeys.length === 0 ? (
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              Chưa có API Key nào trong collection <strong>API-Key-List</strong>. Vui lòng thêm ít nhất 1 API Key ở trên để sử dụng tính năng Phân tích AI.
            </Alert>
          ) : (
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F1F5F9' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, width: 80 }}>Ưu tiên</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Tên / Gợi nhớ</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>API Key</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'center', width: 180 }}>Thao tác</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {apiKeys.map((item, index) => {
                    const isTopPriority = item.priority === 1 || index === 0;
                    return (
                      <TableRow
                        key={item.id}
                        sx={{
                          bgcolor: isTopPriority ? '#EFF6FF' : 'inherit',
                          '&:hover': { bgcolor: isTopPriority ? '#E0EEFE' : '#F8FAFC' },
                        }}
                      >
                        <TableCell>
                          {isTopPriority ? (
                            <Chip
                              label="#1 (Đang dùng)"
                              size="small"
                              color="primary"
                              sx={{ fontWeight: 700 }}
                            />
                          ) : (
                            <Chip
                              label={`#${item.priority}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontWeight: 600 }}
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: isTopPriority ? 700 : 500, color: '#0F172A' }}>
                            {item.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748B' }}>
                            Tạo: {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', color: '#334155' }}>
                            {maskApiKey(item.key)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
                            {!isTopPriority && (
                              <Tooltip title="Đẩy API Key này lên độ ưu tiên số 1">
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="primary"
                                  startIcon={<StarOutlinedIcon />}
                                  onClick={() => handleSetTopPriority(item.id, item.name)}
                                  sx={{ textTransform: 'none', py: 0.25, fontSize: '0.75rem', fontWeight: 600 }}
                                >
                                  Lên số 1
                                </Button>
                              </Tooltip>
                            )}
                            <Tooltip title="Xóa API Key này">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDelete(item.id, item.name)}
                              >
                                <DeleteOutlineOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
}
