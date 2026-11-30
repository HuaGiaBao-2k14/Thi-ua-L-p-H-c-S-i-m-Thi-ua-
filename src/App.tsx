import { CssBaseline, ThemeProvider } from '@mui/material';
import { AuthProvider } from './core/contexts/AuthContext';
import { ClassroomProvider } from './core/contexts/ClassroomContext';
import { muiTheme } from './core/theme/muiTheme';
import { AppRouter } from './pages/AppRouter';

export default function App() {
  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />
      <AuthProvider>
        <ClassroomProvider>
          <AppRouter />
        </ClassroomProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
