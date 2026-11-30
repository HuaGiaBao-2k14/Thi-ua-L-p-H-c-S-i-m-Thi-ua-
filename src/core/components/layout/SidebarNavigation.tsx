import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { ROLE_LABELS } from '../../constants/navigation';
import type { UserAccount, UserRole } from '../../types/domain';

export interface SidebarNavItem {
  label: string;
  path: string;
  icon: ReactNode;
  roles: UserRole[];
  badgeCount?: number;
}

interface SidebarNavigationProps {
  classNameLabel: string;
  items: SidebarNavItem[];
  currentPath: string;
  currentUser: UserAccount | null;
  onItemClick: () => void;
  onLogout: () => void;
}

export function SidebarNavigation({
  classNameLabel,
  items,
  currentPath,
  currentUser,
  onItemClick,
  onLogout,
}: SidebarNavigationProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        bgcolor: '#FFFFFF',
      }}
    >
      <Box sx={{ px: 2.5, py: 2.25, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          component="img"
          src="/tqt_1_logo.png"
          alt="Logo THCS Trần Quốc Toản"
          sx={{
            width: 38,
            height: 38,
            borderRadius: 1.5,
            objectFit: 'contain',
            flexShrink: 0,
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            noWrap
            sx={{ color: '#0F172A', fontWeight: 700, lineHeight: 1.2 }}
          >
            Sổ Thi Đua
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: '#64748B', display: 'block' }}>
            {classNameLabel}
          </Typography>
        </Box>
      </Box>

      <Divider />

      <List sx={{ px: 1.5, py: 1.5, flexGrow: 1 }}>
        {items.map((item) => {
          const isSelected = currentPath === item.path;
          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={isSelected}
              onClick={onItemClick}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                py: 1,
                px: 1.5,
                color: isSelected ? '#1D4ED8' : '#334155',
                bgcolor: isSelected ? '#EFF6FF !important' : 'transparent',
                '&:hover': {
                  bgcolor: isSelected ? '#EFF6FF' : '#F8FAFC',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 34,
                  color: isSelected ? '#1D4ED8' : '#64748B',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{
                  primary: {
                    noWrap: true,
                    sx: {
                      fontSize: '0.875rem',
                      fontWeight: isSelected ? 600 : 500,
                    },
                  },
                }}
              />
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <Typography
                  component="span"
                  className="tabular-nums"
                  sx={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#B45309',
                    bgcolor: '#FEF3C7',
                    px: 0.9,
                    py: 0.15,
                    borderRadius: 1,
                  }}
                >
                  {item.badgeCount}
                </Typography>
              )}
            </ListItemButton>
          );
        })}
      </List>

      <Divider />

      {currentUser && (
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2" noWrap sx={{ color: '#0F172A' }}>
            {currentUser.role === 'teacher' ? 'GVCN lớp 7/7' : currentUser.fullName}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 1.5 }}>
            {currentUser.role === 'teacher'
              ? 'GVCN lớp 7/7'
              : `${currentUser.title} · ${ROLE_LABELS[currentUser.role]}`}
          </Typography>
          <Button
            fullWidth
            size="small"
            variant="outlined"
            color="inherit"
            startIcon={<LogoutOutlinedIcon fontSize="small" />}
            onClick={onLogout}
            sx={{
              borderColor: '#E2E8F0',
              color: '#334155',
              justifyContent: 'flex-start',
              '&:hover': {
                borderColor: '#CBD5E1',
                bgcolor: '#F8FAFC',
              },
            }}
          >
            Đăng xuất
          </Button>
        </Box>
      )}
    </Box>
  );
}
