import { useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Drawer,
  FormControl,
  IconButton,
  MenuItem,
  Select,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { DRAWER_WIDTH } from '../../constants/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useClassroom } from '../../hooks/useClassroom';
import { ACADEMIC_WEEKS } from '../../utils/dateWeek';
import { SidebarNavigation, type SidebarNavItem } from './SidebarNavigation';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { currentUser, logout } = useAuth();
  const { dataset, selectedWeekId, setSelectedWeekId } = useClassroom();
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: SidebarNavItem[] = useMemo(
    () => [
      {
        label: 'Bảng xếp hạng tuần',
        path: '/ranking',
        icon: <EmojiEventsOutlinedIcon fontSize="small" />,
        roles: ['teacher', 'monitor', 'student'],
      },
      {
        label: 'Kết quả cá nhân',
        path: '/my-result',
        icon: <PersonOutlineOutlinedIcon fontSize="small" />,
        roles: ['student', 'monitor'],
      },
      {
        label: 'Ghi điểm thi đua',
        path: '/conduct',
        icon: <EditNoteOutlinedIcon fontSize="small" />,
        roles: ['teacher', 'monitor'],
      },
      {
        label: 'Danh sách lớp',
        path: '/roster',
        icon: <GroupsOutlinedIcon fontSize="small" />,
        roles: ['teacher'],
      },
      {
        label: 'Tiêu chí chấm điểm',
        path: '/criteria',
        icon: <RuleOutlinedIcon fontSize="small" />,
        roles: ['teacher'],
      },
      {
        label: 'Phân tích AI',
        path: '/ai-analysis',
        icon: <AutoAwesomeOutlinedIcon fontSize="small" />,
        roles: ['teacher'],
      },
    ],
    [],
  );

  const visibleNavItems = useMemo(() => {
    if (!currentUser) return [];
    return navItems.filter((item) => item.roles.includes(currentUser.role));
  }, [currentUser, navItems]);

  const activeNavTitle = useMemo(() => {
    const matched = visibleNavItems.find((item) => location.pathname.startsWith(item.path));
    return matched?.label ?? 'Tổng quan lớp học';
  }, [location.pathname, visibleNavItems]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebar = (
    <SidebarNavigation
      classNameLabel={dataset.settings.className}
      items={visibleNavItems}
      currentPath={location.pathname}
      currentUser={currentUser}
      onItemClick={() => setMobileOpen(false)}
      onLogout={handleLogout}
    />
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F8FAFC' }}>
      <Box component="nav" sx={{ width: { lg: DRAWER_WIDTH }, flexShrink: { lg: 0 } }}>
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
                borderRight: '1px solid #E2E8F0',
              },
            }}
          >
            {sidebar}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
              },
            }}
          >
            {sidebar}
          </Drawer>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            bgcolor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
          }}
        >
          <Toolbar
            sx={{
              minHeight: { xs: 60, sm: 64 },
              px: { xs: 2, sm: 3 },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              {!isDesktop && (
                <IconButton
                  edge="start"
                  aria-label="Mở menu điều hướng"
                  onClick={() => setMobileOpen(true)}
                  sx={{ color: '#0F172A' }}
                >
                  <MenuIcon />
                </IconButton>
              )}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" noWrap sx={{ color: '#0F172A' }}>
                  {activeNavTitle}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
              <FormControl size="small" sx={{ minWidth: { xs: 165, sm: 220 } }}>
                <Select
                  value={selectedWeekId}
                  onChange={(event) => setSelectedWeekId(event.target.value)}
                  aria-label="Chọn tuần thi đua"
                  sx={{
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    bgcolor: '#F8FAFC',
                  }}
                >
                  {ACADEMIC_WEEKS.map((week) => (
                    <MenuItem key={week.id} value={week.id}>
                      {week.label} {week.isCurrent ? ' • Hiện tại' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, sm: 3 },
            maxWidth: 1360,
            width: '100%',
            mx: 'auto',
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
