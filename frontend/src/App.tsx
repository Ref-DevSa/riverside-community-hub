import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RequireRole } from './components/RequireRole';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { FacilityDetailsPage } from './pages/FacilityDetailsPage';
import { DonatePage } from './pages/DonatePage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminLayout, AdminOnly } from './pages/admin/AdminLayout';
import { OverviewPage } from './pages/admin/OverviewPage';
import { BookingsAdminPage } from './pages/admin/BookingsAdminPage';
import { MembersAdminPage } from './pages/admin/MembersAdminPage';
import { ResourcesAdminPage } from './pages/admin/ResourcesAdminPage';
import { DonationsAdminPage } from './pages/admin/DonationsAdminPage';
import { ProgrammesAdminPage } from './pages/admin/ProgrammesAdminPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/facilities/:id" element={<FacilityDetailsPage />} />
        <Route path="/donate" element={<DonatePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route element={<RequireRole roles={['staff', 'admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="bookings" element={<BookingsAdminPage />} />
              <Route path="members" element={<MembersAdminPage />} />
              <Route path="resources" element={<ResourcesAdminPage />} />
              <Route element={<AdminOnly />}>
                <Route path="donations" element={<DonationsAdminPage />} />
                <Route path="programmes" element={<ProgrammesAdminPage />} />
              </Route>
            </Route>
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
