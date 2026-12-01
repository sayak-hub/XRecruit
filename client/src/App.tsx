import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import { Spinner } from './components/ui';
import Discover from './pages/student/Discover';
import DriveDetail from './pages/student/DriveDetail';
import MyApplications from './pages/student/MyApplications';
import Schedule from './pages/student/Schedule';
import Profile from './pages/student/Profile';
import TpoDashboard from './pages/tpo/Dashboard';
import CreateDrive from './pages/tpo/CreateDrive';
import Applicants from './pages/tpo/Applicants';
import ShortlistUpload from './pages/tpo/ShortlistUpload';
import Analytics from './pages/tpo/Analytics';
import StudentTrainings from './pages/student/Trainings';
import StaffTrainings from './pages/tpo/Trainings';
import AptitudeUpload from './pages/tpo/AptitudeUpload';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
        {user?.role === 'student' && (<>
          <Route path="/" element={<Discover />} />
          <Route path="/drives/:id" element={<DriveDetail />} />
          <Route path="/applications" element={<MyApplications />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/trainings" element={<StudentTrainings />} />
        </>)}
        {user?.role === 'tpo' && (<>
          <Route path="/" element={<TpoDashboard />} />
          <Route path="/drives/new" element={<CreateDrive />} />
          <Route path="/drives/:id/applicants" element={<Applicants />} />
          <Route path="/drives/:id/shortlist" element={<ShortlistUpload />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/trainings" element={<StaffTrainings />} />
          <Route path="/trainings/upload" element={<AptitudeUpload />} />
        </>)}
        {user?.role === 'coordinator' && (<>
          <Route path="/" element={<Analytics />} />
          <Route path="/drives" element={<TpoDashboard />} />
          <Route path="/trainings" element={<StaffTrainings />} />
          <Route path="/drives/:id/applicants" element={<Applicants />} />
        </>)}
      </Route>
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}
