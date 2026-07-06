import { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { useAuthStore } from './store/auth.store';
import client from './api/client';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import ListingDetail from './pages/ListingDetail';
import CreateListing from './pages/CreateListing';
import EditListing from './pages/EditListing';
import ChatList from './pages/chat/ChatList';
import ChatRoom from './pages/chat/ChatRoom';
import MyPage from './pages/MyPage';
import Notifications from './pages/Notifications';
import Notices from './pages/Notices';
import Admin from './pages/Admin';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { loadFromStorage, updateUser } = useAuthStore();
  useEffect(() => {
    loadFromStorage();
    const token = localStorage.getItem('accessToken');
    if (token) {
      client.get('/me').then((r) => updateUser(r.data)).catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider>
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/listings/:id" element={<ListingDetail />} />
          <Route path="/listings/:id/edit" element={
            <RequireAuth><EditListing /></RequireAuth>
          } />
          <Route path="/create" element={
            <RequireAuth><CreateListing /></RequireAuth>
          } />
          <Route path="/chat" element={
            <RequireAuth><ChatList /></RequireAuth>
          } />
          <Route path="/chat/:id" element={
            <RequireAuth><ChatRoom /></RequireAuth>
          } />
          <Route path="/notifications" element={
            <RequireAuth><Notifications /></RequireAuth>
          } />
          <Route path="/mypage" element={
            <RequireAuth><MyPage /></RequireAuth>
          } />
          <Route path="/notices" element={<Notices />} />
          <Route path="/admin" element={
            <RequireAuth><Admin /></RequireAuth>
          } />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </HashRouter>
    </ThemeProvider>
  );
}
