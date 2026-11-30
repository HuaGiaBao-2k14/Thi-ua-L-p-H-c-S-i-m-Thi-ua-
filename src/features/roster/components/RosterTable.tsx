import {
  Box,
  Button,
  IconButton,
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
  Tooltip,
  Typography,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import type { GroupNumber, StudentRecord } from '../../../core/types/domain';
import { CLASS_GROUPS } from '../constants';

interface RosterTableProps {
  students: StudentRecord[];
  search: string;
  groupFilter: GroupNumber | 'all';
  onSearchChange: (value: string) => void;
  onGroupFilterChange: (value: GroupNumber | 'all') => void;
  onClearFilters: () => void;
  onEdit: (student: StudentRecord) => void;
  onDelete: (student: StudentRecord) => void;
}

export function RosterTable({
  students,
  search,
  groupFilter,
  onSearchChange,
  onGroupFilterChange,
  onClearFilters,
  onEdit,
  onDelete,
}: RosterTableProps) {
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
          placeholder="Tìm theo tên, mã HS, chức vụ hoặc email..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 320 } }}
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
          {CLASS_GROUPS.map((group) => (
            <Button
              key={group}
              size="small"
              onClick={() => onGroupFilterChange(group)}
              sx={{
                minWidth: 0,
                px: 1.5,
                py: 0.5,
                fontSize: '0.8125rem',
                bgcolor: groupFilter === group ? '#FFFFFF' : 'transparent',
                color: groupFilter === group ? '#0F172A' : '#475569',
                border: groupFilter === group ? '1px solid #E2E8F0' : '1px solid transparent',
              }}
            >
              Tổ {group}
            </Button>
          ))}
        </Stack>
      </Box>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 100 }}>Mã HS</TableCell>
              <TableCell>Họ và tên</TableCell>
              <TableCell sx={{ width: 90 }}>Tổ</TableCell>
              <TableCell>Chức vụ</TableCell>
              <TableCell>Email đăng nhập</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell align="right" sx={{ width: 110 }}>
                Thao tác
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" sx={{ color: '#64748B', mb: 1.5 }}>
                    Không tìm thấy học sinh nào phù hợp với bộ lọc hiện tại.
                  </Typography>
                  <Button size="small" variant="outlined" onClick={onClearFilters}>
                    Xóa bộ lọc
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              students.map((student) => {
                const isMonitor = student.monitorTitle !== 'Thành viên';
                return (
                  <TableRow key={student.id} hover>
                    <TableCell
                      className="tabular-nums"
                      sx={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 500,
                        color: '#334155',
                      }}
                    >
                      {student.studentCode}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#0F172A' }}>
                      {student.fullName}
                    </TableCell>
                    <TableCell className="tabular-nums">Tổ {student.group}</TableCell>
                    <TableCell>
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{
                          fontWeight: isMonitor ? 600 : 400,
                          color: isMonitor ? '#1D4ED8' : '#475569',
                        }}
                      >
                        {student.monitorTitle}
                      </Typography>
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '0.8125rem',
                        color: '#475569',
                      }}
                    >
                      {student.email}
                    </TableCell>
                    <TableCell>
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{ color: student.isActive ? '#15803D' : '#64748B', fontWeight: 500 }}
                      >
                        {student.isActive ? 'Đang học' : 'Tạm nghỉ'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Sửa thông tin">
                        <IconButton size="small" onClick={() => onEdit(student)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa học sinh">
                        <IconButton size="small" color="error" onClick={() => onDelete(student)}>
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
