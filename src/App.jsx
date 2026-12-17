import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { ROLES } from './utils/constants';

import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import ChangePassword from './pages/auth/ChangePassword';
import AdminDashboard from './pages/AdminDashboard';
import DeptDashboard from './pages/DeptDashboard';
import Complaints from './pages/Complaints';
import ComplaintDetail from './pages/ComplaintDetail';
import Users from './pages/Users';
import Categories from './pages/Categories';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Team from './pages/Team';
import NotFound from './pages/NotFound';

// "/" shows a different dashboard for each role
function Home() {
	const { isAdmin } = useAuth();
	return isAdmin ? <AdminDashboard /> : <DeptDashboard />;
}

export default function App() {
	return (
		<BrowserRouter>
			<AuthProvider>
				<ToastProvider>
					<Routes>
						{/* Public */}
						<Route path="/login" element={<Login />} />
						<Route path="/forgot-password" element={<ForgotPassword />} />
						<Route path="/reset-password/:token" element={<ResetPassword />} />

						{/* Signed in */}
						<Route element={<ProtectedRoute />}>
							<Route path="/change-password" element={<ChangePassword />} />
							<Route element={<Layout />}>
								<Route index element={<Home />} />
								<Route path="complaints" element={<Complaints />} />
								<Route path="complaints/:id" element={<ComplaintDetail />} />
								<Route path="notifications" element={<Notifications />} />
								<Route path="profile" element={<Profile />} />
								{/* Department person in charge (the page checks this itself) */}
								<Route path="team" element={<Team />} />
								{/* Admin: all departments. Department: its own department only */}
								<Route path="reports" element={<Reports />} />

								{/* Admin only */}
								<Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
									<Route path="users" element={<Users />} />
									<Route path="categories" element={<Categories />} />
								</Route>
								<Route path="*" element={<NotFound />} />
							</Route>
						</Route>
					</Routes>
				</ToastProvider>
			</AuthProvider>
		</BrowserRouter>
	);
}
