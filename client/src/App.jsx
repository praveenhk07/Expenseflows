import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedApp from './components/ProtectedApp.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Overview from './pages/Overview.jsx';
import Khata from './pages/Khata.jsx';
import Passbook from './pages/Passbook.jsx';
import Analytics from './pages/Analytics.jsx';
import Accounts from './pages/Accounts.jsx';

export default function App() {
  return <Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route element={<ProtectedApp />}>
      <Route index element={<Overview />} />
      <Route path="khata" element={<Khata />} />
      <Route path="passbook" element={<Passbook />} />
      <Route path="analytics" element={<Analytics />} />
      <Route path="accounts" element={<Accounts />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
