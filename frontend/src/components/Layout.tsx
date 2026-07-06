import { useEffect, useRef } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Newspaper, Bell, UserCircle, Plus, ShoppingBag } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import { authApi } from '../api/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../api/notifications';
import { chatApi } from '../api/chat';
import { io, Socket } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Layout() {
  const { isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  // Global socket: stays connected while authenticated, updates chat badge in real-time
  useEffect(() => {
    if (!isAuthenticated) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }
    const token = localStorage.getItem('accessToken');
    const socket = io(`${WS_URL}/chat`, { auth: { token }, transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('chatUpdate', () => {
      qc.invalidateQueries({ queryKey: ['chat-rooms'] });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated]);

  const { data: unreadNotifCount } = useQuery({
    queryKey: ['unread-count'],
    queryFn: notificationsApi.getUnreadCount,
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });

  const { data: chatRooms } = useQuery({
    queryKey: ['chat-rooms'],
    queryFn: chatApi.getRooms,
    enabled: isAuthenticated,
    refetchInterval: 15_000,
  });

  const unreadChatCount = chatRooms
    ? (chatRooms as any[]).reduce((sum: number, r: any) => sum + (r.unreadCount ?? 0), 0)
    : 0;

  const handleLogout = async () => {
    if (isAuthenticated) await authApi.logout().catch(() => {});
    logout();
    navigate('/login');
  };

  const isActive = (path: string) =>
    location.pathname === path ? 'text-primary' : 'text-gray-400 dark:text-gray-500';

  const showFab = isAuthenticated && ['/', '/home'].includes(location.pathname);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 sticky top-0 z-40 safe-top"
        style={{ boxShadow: '0 1px 0 rgba(0,0,0,0.06)' }}>
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)' }}>
              <ShoppingBag size={16} className="text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-red-500 to-red-400 bg-clip-text text-transparent">
              사내마켓
            </span>
          </Link>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/create"
                  className="flex items-center gap-1.5 text-sm font-semibold text-white px-4 py-1.5 rounded-full transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)' }}
                >
                  <Plus size={14} />
                  글쓰기
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-xs text-gray-400 hover:text-red-500 transition-colors px-1"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="text-sm font-semibold text-white px-4 py-1.5 rounded-full transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)' }}
              >
                로그인
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-4">
        <Outlet />
      </main>

      {/* Floating Action Button — home only */}
      {showFab && (
        <Link
          to="/create"
          className="fixed z-50 right-4 bottom-[72px] w-14 h-14 rounded-full text-white flex items-center justify-center active:scale-95 transition-transform"
          style={{
            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
            boxShadow: '0 8px 24px rgba(239,68,68,0.40)',
          }}
        >
          <Plus size={26} strokeWidth={2.5} />
        </Link>
      )}

      {/* Bottom Nav */}
      {isAuthenticated && (
        <nav className="bg-white dark:bg-gray-900 sticky bottom-0 z-40 safe-bottom"
          style={{ boxShadow: '0 -1px 0 rgba(0,0,0,0.06)' }}>
          <div className="max-w-2xl mx-auto flex">
            {[
              { to: '/',              icon: Home,        label: '홈',  badge: 0 },
              { to: '/chat',          icon: MessageSquare, label: '채팅', badge: unreadChatCount },
              { to: '/notices',       icon: Newspaper,   label: '공지', badge: 0 },
              { to: '/notifications', icon: Bell,        label: '알림', badge: unreadNotifCount ?? 0 },
              { to: '/mypage',        icon: UserCircle,  label: '마이', badge: 0 },
            ].map(({ to, icon: Icon, label, badge }) => (
              <Link
                key={to}
                to={to}
                className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-[11px] font-medium transition-colors ${isActive(to)}`}
              >
                <div className="relative">
                  <Icon size={22} strokeWidth={location.pathname === to ? 2.5 : 1.8} />
                  {badge > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
