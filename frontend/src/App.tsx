import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRouteView } from './views/components/ProtectedRouteView';
import { AppLayoutView } from './views/layouts/AppLayoutView';
import { BacklogView } from './views/pages/BacklogView';
import { BaselineSettingsView } from './views/pages/BaselineSettingsView';
import { DailyView } from './views/pages/DailyView';
import { LoginView } from './views/pages/LoginView';
import { PlanningView } from './views/pages/PlanningView';
import { RetrospectiveView } from './views/pages/RetrospectiveView';
import { ReviewView } from './views/pages/ReviewView';
import { TeamCapacityView } from './views/pages/TeamCapacityView';

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginView />} />
          <Route element={<ProtectedRouteView />}>
            <Route path="/" element={<AppLayoutView />}>
              <Route index element={<Navigate to="/planning" replace />} />
              <Route path="planning" element={<PlanningView />} />
              <Route path="daily" element={<DailyView />} />
              <Route path="review" element={<ReviewView />} />
              <Route path="retrospective" element={<RetrospectiveView />} />
              <Route path="backlog" element={<BacklogView />} />
              <Route path="team" element={<TeamCapacityView />} />
              <Route path="baseline" element={<BaselineSettingsView />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
