import { createTheme } from '@mui/material/styles';

export const muiTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1D4ED8',
      dark: '#1E40AF',
      light: '#EFF6FF',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#0F172A',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#15803D',
      light: '#F0FDF4',
    },
    warning: {
      main: '#B45309',
      light: '#FFFBEB',
    },
    error: {
      main: '#B91C1C',
      light: '#FEF2F2',
    },
    background: {
      default: '#F8FAFC',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0F172A',
      secondary: '#475569',
    },
    divider: '#E2E8F0',
  },
  typography: {
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      fontSize: '1.625rem',
      lineHeight: 1.25,
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.015em',
      fontSize: '1.25rem',
      lineHeight: 1.3,
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      fontSize: '1.05rem',
      lineHeight: 1.35,
    },
    subtitle2: {
      fontWeight: 600,
      fontSize: '0.875rem',
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.55,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        outlined: {
          borderColor: '#E2E8F0',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingInline: 16,
          paddingBlock: 8,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: '#F8FAFC',
          color: '#475569',
          fontWeight: 600,
          fontSize: '0.8125rem',
          borderBottom: '1px solid #E2E8F0',
          paddingTop: 10,
          paddingBottom: 10,
        },
        body: {
          fontSize: '0.875rem',
          borderBottom: '1px solid #F1F5F9',
          paddingTop: 10,
          paddingBottom: 10,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          border: '1px solid #E2E8F0',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
        },
      },
    },
  },
});
