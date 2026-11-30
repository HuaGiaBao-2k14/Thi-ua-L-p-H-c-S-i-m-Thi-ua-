import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import { useClassroom } from '../../../core/hooks/useClassroom';
import { useAuth } from '../../../core/hooks/useAuth';
import { ACADEMIC_WEEKS, resolveCurrentRealtimeWeekId } from '../../../core/utils/dateWeek';
import {
  executeWeeklyAiAnalysis,
  maskApiKey,
  prepareWeeklyDataPayload,
  subscribeWeeklyAnalysisFromFirestore,
} from '../services/aiGeminiService';
import { subscribeApiKeysFromFirestore } from '../services/apiKeyService';
import { ApiKeyManagerModal } from './ApiKeyManagerModal';
import type { AiAnalysisRecord, AiRequestError, ApiKeyItem } from '../types';

export function AiAnalysisView() {
  const { dataset, selectedWeekId, setSelectedWeekId } = useClassroom();
  const { currentUser } = useAuth();

  const [currentWeekId, setCurrentWeekId] = useState<string>(
    () => selectedWeekId || resolveCurrentRealtimeWeekId(),
  );

  useEffect(() => {
    if (selectedWeekId) {
      setCurrentWeekId(selectedWeekId);
    }
  }, [selectedWeekId]);
  const [analysisRecord, setAnalysisRecord] = useState<AiAnalysisRecord | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<AiRequestError | null>(null);
  const [copied, setCopied] = useState(false);

  // Danh sách API keys
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [openKeyModal, setOpenKeyModal] = useState(false);

  // Preview JSON
  const [jsonPreview, setJsonPreview] = useState<string>('');

  // Lắng nghe API Keys từ Firestore
  useEffect(() => {
    const unsubKeys = subscribeApiKeysFromFirestore((keys) => {
      setApiKeys(keys);
    });
    return () => unsubKeys();
  }, []);

  // Lắng nghe kết quả phân tích theo tuần được chọn
  useEffect(() => {
    setLoadingInitial(true);
    setApiError(null);

    // Chuẩn bị trước JSON preview
    prepareWeeklyDataPayload(currentWeekId, dataset)
      .then((p) => setJsonPreview(JSON.stringify(p, null, 2)))
      .catch((err) => {
        console.warn('Lỗi chuẩn bị JSON preview:', err);
        setJsonPreview('');
      });

    const unsubscribe = subscribeWeeklyAnalysisFromFirestore(currentWeekId, (record) => {
      setAnalysisRecord(record);
      setLoadingInitial(false);
    });

    return () => unsubscribe();
  }, [currentWeekId, dataset]);

  const activeTopKey = useMemo(() => {
    return apiKeys.length > 0 ? apiKeys[0] : null;
  }, [apiKeys]);

  const currentWeekOption = useMemo(() => {
    return ACADEMIC_WEEKS.find((w) => w.id === currentWeekId) || ACADEMIC_WEEKS[0];
  }, [currentWeekId]);

  const weekShortName = useMemo(() => {
    if (!currentWeekOption?.label) return `Tuần ${currentWeekId}`;
    return currentWeekOption.label.split(' (')[0];
  }, [currentWeekOption, currentWeekId]);

  // Thực hiện phân tích AI
  const handleRunAnalysis = async () => {
    setApiError(null);
    setIsAnalyzing(true);

    try {
      const record = await executeWeeklyAiAnalysis(
        currentWeekId,
        dataset,
        currentUser?.fullName || 'Giáo viên chủ nhiệm',
      );
      setAnalysisRecord(record);
    } catch (err: any) {
      console.error('Lỗi khi phân tích AI:', err);
      // Giữ đúng cấu trúc lỗi và lời nhắc theo yêu cầu
      if (err?.advice) {
        setApiError(err);
      } else {
        setApiError({
          statusText: 'Lỗi thực thi',
          message: err?.message || 'Có lỗi xảy ra trong quá trình kết nối với AI.',
          advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
        });
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopy = () => {
    if (!analysisRecord?.content) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(analysisRecord.content).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const isAlreadyAnalyzed = Boolean(analysisRecord && analysisRecord.isSuccess);

  const isTeacher =
    currentUser?.role === 'teacher' ||
    (currentUser?.role as string) === 'gvcn' ||
    (currentUser?.role as string) === 'admin' ||
    (currentUser?.role as string) === 'giaovien';

  if (!isTeacher) {
    return (
      <Box sx={{ maxWidth: 800, mx: 'auto', p: 4 }}>
        <Alert severity="warning" sx={{ borderRadius: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
            Quyền truy cập bị giới hạn
          </Typography>
          <Typography variant="body2">
            Chỉ có Giáo viên chủ nhiệm (role: "teacher") mới được phép truy cập và sử dụng tính năng Phân tích AI.
          </Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box
              sx={{
                p: 1,
                bgcolor: '#EFF6FF',
                color: '#2563EB',
                borderRadius: 2,
                display: 'inline-flex',
              }}
            >
              <AutoAwesomeOutlinedIcon fontSize="medium" />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0F172A' }}>
              Phân tích Thi đua AI cho GVCN
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: '#64748B' }}>
            Trí tuệ nhân tạo phân tích kết quả thi đua, nề nếp hàng tuần, chỉ ra học sinh cần tuyên dương, nhắc nhở và các vi phạm cần lưu ý.
          </Typography>
        </Box>

        {/* Nút quản lý API Key */}
        <Button
          variant="outlined"
          color="primary"
          startIcon={<KeyOutlinedIcon />}
          onClick={() => setOpenKeyModal(true)}
          sx={{ fontWeight: 600, textTransform: 'none', borderRadius: 2 }}
        >
          Quản lý API Key ({apiKeys.length})
        </Button>
      </Box>

      {/* Thông tin API Key đang dùng */}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          mb: 3,
          bgcolor: activeTopKey ? '#F0FDF4' : '#FFFBEB',
          borderColor: activeTopKey ? '#BBF7D0' : '#FDE68A',
          borderRadius: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <KeyOutlinedIcon sx={{ color: activeTopKey ? '#16A34A' : '#D97706' }} />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1E293B' }}>
              {activeTopKey ? (
                <>
                  API Key ưu tiên #1: <strong>{activeTopKey.name}</strong> ({maskApiKey(activeTopKey.key)})
                </>
              ) : (
                'Chưa có API Key nào được cài đặt trong hệ thống'
              )}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              {activeTopKey
                ? 'Đang sẵn sàng sử dụng cho các yêu cầu phân tích hàng tuần.'
                : 'Vui lòng nhấn "Quản lý API Key" để thêm key và đặt độ ưu tiên lên số 1.'}
            </Typography>
          </Box>
        </Box>

        <Button
          size="small"
          variant="text"
          onClick={() => setOpenKeyModal(true)}
          sx={{ fontWeight: 600, textTransform: 'none' }}
        >
          {activeTopKey ? 'Thay đổi hoặc đổi ưu tiên key →' : 'Thêm API Key ngay →'}
        </Button>
      </Paper>

      {/* Bảng điều khiển tuần & Nút phân tích */}
      <Card variant="outlined" sx={{ mb: 3, borderRadius: 2.5, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '5fr 3fr 4fr' },
              gap: 2.5,
              alignItems: 'center',
            }}
          >
            <Box>
              <FormControl fullWidth size="small">
                <InputLabel id="week-select-label">Chọn tuần học cần phân tích</InputLabel>
                <Select
                  labelId="week-select-label"
                  value={currentWeekId}
                  label="Chọn tuần học cần phân tích"
                  onChange={(e) => {
                    const newWeek = e.target.value;
                    setCurrentWeekId(newWeek);
                    setSelectedWeekId(newWeek);
                  }}
                  disabled={isAnalyzing}
                >
                  {ACADEMIC_WEEKS.map((w) => (
                    <MenuItem key={w.id} value={w.id}>
                      {w.label} {w.isCurrent ? ' (Tuần hiện tại)' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>
                  Trạng thái:
                </Typography>
                {isAlreadyAnalyzed ? (
                  <Chip
                    icon={<CheckCircleOutlinedIcon />}
                    label="Đã phân tích (Tối đa 1 lần)"
                    color="success"
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                ) : (
                  <Chip
                    icon={<InfoOutlinedIcon />}
                    label="Chưa phân tích"
                    color="default"
                    variant="outlined"
                    size="small"
                  />
                )}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
              <Tooltip
                title={
                  isAlreadyAnalyzed
                    ? 'Mỗi tuần tối đa chỉ được 1 lần phân tích thành công. Tuần này đã có kết quả bên dưới.'
                    : !activeTopKey
                    ? 'Bạn cần thêm API Key vào hệ thống trước khi phân tích.'
                    : ''
                }
              >
                <span>
                  <Button
                    variant="contained"
                    color="primary"
                    size="large"
                    disabled={isAnalyzing || isAlreadyAnalyzed || !activeTopKey}
                    onClick={handleRunAnalysis}
                    startIcon={<AutoAwesomeOutlinedIcon />}
                    sx={{
                      fontWeight: 700,
                      px: 3,
                      py: 1.25,
                      borderRadius: 2,
                      textTransform: 'none',
                    }}
                  >
                    {isAlreadyAnalyzed
                      ? `Đã phân tích ${weekShortName}`
                      : `Phân tích ${weekShortName}`}
                  </Button>
                </span>
              </Tooltip>
            </Box>
          </Box>

          {/* Dòng ghi chú giới hạn */}
          <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px dashed #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              * Quy tắc hệ thống: <strong>Mỗi tuần tối đa chỉ được 1 lần phân tích</strong> thành công. Nếu phân tích gặp lỗi (429, 503, 404), hệ thống sẽ không tính lần đó và cho phép GVCN thử lại.
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* KHỐI HIỂN THỊ KHI ĐANG XỬ LÝ (Loading Gear Animation) */}
      {isAnalyzing && (
        <Paper
          variant="outlined"
          sx={{
            p: 6,
            my: 4,
            textAlign: 'center',
            bgcolor: '#F8FAFC',
            borderColor: '#CBD5E1',
            borderRadius: 3,
            boxShadow: '0 4px 12px rgba(37,99,235,0.06)',
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              animation: 'spin 2.2s linear infinite',
              color: '#2563EB',
              mb: 2.5,
              '@keyframes spin': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' },
              },
            }}
          >
            <SettingsOutlinedIcon sx={{ fontSize: 68 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0F172A', mb: 1 }}>
            Đang xử lý, vui lòng chờ giây lát
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', maxWidth: 600, mx: 'auto' }}>
            Hệ thống đang gửi dữ liệu điểm thi đua, các việc tốt và lỗi vi phạm tuần dưới dạng JSON đến AI Gemini để lập báo cáo nhận xét chi tiết...
          </Typography>
        </Paper>
      )}

      {/* KHỐI HIỂN THỊ KHI BỊ LỖI (429, 503, 404...) */}
      {apiError && !isAnalyzing && (
        <Alert
          severity="error"
          icon={<ErrorOutlinedIcon fontSize="inherit" />}
          sx={{
            mb: 3,
            p: 2.5,
            borderRadius: 2.5,
            bgcolor: '#FEF2F2',
            border: '1px solid #FECACA',
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#991B1B', mb: 0.5 }}>
            {apiError.statusText || 'Phân tích AI thất bại'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#7F1D1D', mb: 1.5 }}>
            {apiError.message}
          </Typography>

          {/* Dòng lưu ý bắt buộc theo yêu cầu */}
          <Box
            sx={{
              p: 1.5,
              bgcolor: '#FEE2E2',
              borderRadius: 1.5,
              borderLeft: '4px solid #DC2626',
              mb: 2,
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#991B1B' }}>
              Lưu ý: {apiError.advice || 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#B91C1C', display: 'block', mt: 0.5 }}>
              * Lần lỗi này không được tính là 1 lần phân tích thành công. Bạn có thể thêm hoặc đổi API Key rồi bấm phân tích lại bất cứ lúc nào.
            </Typography>
          </Box>

          <Button
            variant="contained"
            color="error"
            size="small"
            startIcon={<KeyOutlinedIcon />}
            onClick={() => setOpenKeyModal(true)}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            Mở Quản lý API Key & Đổi ưu tiên số 1
          </Button>
        </Alert>
      )}

      {/* KHỐI IN KẾT QUẢ PHÂN TÍCH (Rendered Result) */}
      {isAlreadyAnalyzed && analysisRecord && !isAnalyzing && (
        <Paper
          id="printable-ai-result"
          variant="outlined"
          sx={{
            p: { xs: 2.5, md: 4 },
            bgcolor: '#FFFFFF',
            borderRadius: 3,
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            border: '1px solid #E2E8F0',
          }}
        >
          {/* Action bar trên đầu kết quả */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1.5,
              pb: 2.5,
              mb: 3,
              borderBottom: '2px solid #F1F5F9',
            }}
          >
            <Box>
              <Typography variant="overline" sx={{ color: '#2563EB', fontWeight: 800, letterSpacing: 1 }}>
                BÁO CÁO NHẬN XÉT THI ĐUA CHÍNH THỨC
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0F172A' }}>
                {analysisRecord.weekLabel || weekShortName}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                Thời gian phân tích: {analysisRecord.analyzedAt ? new Date(analysisRecord.analyzedAt).toLocaleString('vi-VN') : '—'} · Người thực hiện: {analysisRecord.analyzedBy || 'GVCN'}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<ContentCopyOutlinedIcon />}
                onClick={handleCopy}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {copied ? 'Đã sao chép!' : 'Sao chép kết quả'}
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={<PrintOutlinedIcon />}
                onClick={handlePrint}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                In kết quả
              </Button>
            </Stack>
          </Box>

          {/* Nội dung kết quả phân tích AI */}
          <Box
            sx={{
              lineHeight: 1.8,
              color: '#1E293B',
              fontSize: '1rem',
              '& h2': {
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#0F172A',
                mt: 3,
                mb: 1.5,
                pb: 0.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              },
              '& h3': {
                fontSize: '1.1rem',
                fontWeight: 700,
                color: '#1E293B',
                mt: 2,
                mb: 1,
              },
              '& ul': {
                pl: 2.5,
                mb: 2,
              },
              '& li': {
                mb: 0.75,
              },
              '& strong': {
                color: '#0F172A',
                fontWeight: 700,
              },
              '& p': {
                mb: 1.5,
              },
            }}
          >
            {/* Render toàn bộ nội dung kết quả phân tích AI - Không giới hạn kí tự */}
            {(analysisRecord.content || '').split('\n').map((line, idx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <Box key={idx} sx={{ height: 10 }} />;
              }

              // Header h2 check (## ...)
              if (trimmed.startsWith('## ')) {
                const title = trimmed.replace(/^##\s+/, '');
                return (
                  <Typography
                    key={idx}
                    variant="h6"
                    component="h2"
                    sx={{
                      fontWeight: 800,
                      color: title.includes('TUYÊN DƯƠNG')
                        ? '#15803D'
                        : title.includes('NHẮC NHỞ')
                        ? '#B45309'
                        : title.includes('VI PHẠM')
                        ? '#B91C1C'
                        : '#1D4ED8',
                      mt: 3.5,
                      mb: 1.5,
                      pb: 0.75,
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    {title}
                  </Typography>
                );
              }

              // Header h3 check (### ...)
              if (trimmed.startsWith('### ')) {
                return (
                  <Typography
                    key={idx}
                    variant="subtitle1"
                    component="h3"
                    sx={{
                      fontWeight: 700,
                      color: '#1E293B',
                      mt: 2,
                      mb: 1,
                    }}
                  >
                    {trimmed.replace(/^###\s+/, '')}
                  </Typography>
                );
              }

              // Bullet item (- or *)
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                const bulletText = trimmed.replace(/^[-*]\s+/, '');
                return (
                  <Box
                    key={idx}
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 1.25,
                      mb: 0.75,
                      pl: 1,
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        bgcolor: '#3B82F6',
                        mt: 1.1,
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      variant="body1"
                      sx={{ color: '#334155', lineHeight: 1.75, wordBreak: 'break-word', flexGrow: 1 }}
                    >
                      <span dangerouslySetInnerHTML={{ __html: formatMarkdownBold(bulletText) }} />
                    </Typography>
                  </Box>
                );
              }

              // Numbered list (1., 2., etc.)
              if (/^\d+\.\s+/.test(trimmed)) {
                return (
                  <Typography
                    key={idx}
                    variant="body1"
                    sx={{ mb: 1, pl: 1, color: '#334155', lineHeight: 1.75, wordBreak: 'break-word' }}
                  >
                    <span dangerouslySetInnerHTML={{ __html: formatMarkdownBold(trimmed) }} />
                  </Typography>
                );
              }

              // Normal paragraph
              return (
                <Typography
                  key={idx}
                  variant="body1"
                  sx={{ mb: 1, color: '#334155', lineHeight: 1.75, wordBreak: 'break-word' }}
                  dangerouslySetInnerHTML={{ __html: formatMarkdownBold(trimmed) }}
                />
              );
            })}
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* Dữ liệu JSON đã gửi cho AI (Collapsible) */}
          <Accordion variant="outlined" sx={{ borderRadius: 2, '&:before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#475569' }}>
                Xem dữ liệu JSON nề nếp đã gửi cho AI đọc
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ bgcolor: '#F8FAFC', p: 2 }}>
              <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 1 }}>
                Dữ liệu JSON chi tiết gồm điểm thi đua, các việc tốt (positive_actions) và lỗi vi phạm (violations) của từng bạn học sinh:
              </Typography>
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  bgcolor: '#0F172A',
                  color: '#38BDF8',
                  borderRadius: 1.5,
                  fontSize: '0.8rem',
                  overflowX: 'auto',
                  maxHeight: 350,
                  fontFamily: 'monospace',
                }}
              >
                {analysisRecord.inputJson}
              </Box>
            </AccordionDetails>
          </Accordion>
        </Paper>
      )}

      {/* Trạng thái chưa có phân tích và không đang load */}
      {!isAlreadyAnalyzed && !isAnalyzing && (
        <Paper
          variant="outlined"
          sx={{
            p: 4,
            textAlign: 'center',
            bgcolor: '#FFFFFF',
            borderRadius: 3,
            border: '1px dashed #CBD5E1',
          }}
        >
          <AutoAwesomeOutlinedIcon sx={{ fontSize: 52, color: '#94A3B8', mb: 1.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#334155', mb: 1 }}>
            Chưa có kết quả phân tích cho {weekShortName}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', maxWidth: 540, mx: 'auto', mb: 3 }}>
            Nhấn nút <strong>"Phân tích {weekShortName}"</strong> ở trên để AI tự động đánh giá và lập báo cáo thi đua tuần.
          </Typography>

          {/* Dữ liệu JSON dự kiến gửi */}
          {jsonPreview && (
            <Accordion variant="outlined" sx={{ maxWidth: 800, mx: 'auto', textAlign: 'left', borderRadius: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B' }}>
                  Xem trước dữ liệu JSON sẽ gửi cho AI
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ bgcolor: '#F8FAFC' }}>
                <Box
                  component="pre"
                  sx={{
                    m: 0,
                    p: 2,
                    bgcolor: '#0F172A',
                    color: '#38BDF8',
                    borderRadius: 1.5,
                    fontSize: '0.75rem',
                    overflowX: 'auto',
                    maxHeight: 250,
                    fontFamily: 'monospace',
                  }}
                >
                  {jsonPreview}
                </Box>
              </AccordionDetails>
            </Accordion>
          )}
        </Paper>
      )}

      {/* Dialog quản lý API Key */}
      <ApiKeyManagerModal open={openKeyModal} onClose={() => setOpenKeyModal(false)} />
    </Box>
  );
}

/**
 * Helper format Markdown bold `**text**` thành `<strong>text</strong>`.
 */
function formatMarkdownBold(text: string): string {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');
}
