import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../core/components/guards/ProtectedRoute';
import { AppShell } from '../core/components/layout/AppShell';
import { AiAnalysisPage } from './AiAnalysisPage';
import { ConductPage } from './ConductPage';
import { CriteriaPage } from './CriteriaPage';
import { DashboardPage } from './DashboardPage';
import { LoginPage } from './LoginPage';
import { RankingPage } from './RankingPage';
import { RosterPage } from './RosterPage';
import { StudentResultPage } from './StudentResultPage';
import { VerificationPage } from './VerificationPage';

function ProtectedAppLayout() {
  return (
    <ProtectedRoute>
      <AppShell>
        <Outlet />
      </AppShell>
    </ProtectedRoute>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedAppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/ranking" element={<RankingPage />} />
          <Route
            path="/my-result"
            element={
              <ProtectedRoute allowedRoles={['student', 'monitor']}>
                <StudentResultPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conduct"
            element={
              <ProtectedRoute allowedRoles={['teacher', 'monitor']}>
                <ConductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/verification"
            element={<Navigate to="/ranking" replace />}
          />
          <Route
            path="/roster"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <RosterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/criteria"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <CriteriaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-analysis"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <AiAnalysisPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
