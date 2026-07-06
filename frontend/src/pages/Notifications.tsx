import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../api/notifications';
import { Notification } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Bell } from 'lucide-react';

const TYPE_ICON: Record<string, string> = {
  new_message: '💬',
  new_chat: '💬',
  listing_status: '📦',
  default: '🔔',
};

export default function Notifications() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.getAll,
  });

  const readAllMutation = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  useEffect(() => {
    notificationsApi.markAllRead()
      .then(() => {
        qc.invalidateQueries({ queryKey: ['unread-count'] });
        qc.invalidateQueries({ queryKey: ['notifications'] });
      })
      .catch(() => {});
  }, []);

  const handleClick = (n: Notification) => {
    if (n.targetUrl) navigate(n.targetUrl);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">알림</h1>
        {notifications?.some((n: Notification) => !n.readAt) && (
          <button onClick={() => readAllMutation.mutate()}
            className="text-sm text-primary hover:underline">
            전체 읽음
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-4 flex gap-3 animate-pulse">
              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Bell size={40} className="mx-auto mb-3 opacity-30" />
          <p>알림이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {notifications.map((n: Notification) => (
            <div
              key={n.id}
              onClick={() => handleClick(n)}
              className={`card p-4 flex gap-3 items-start cursor-pointer hover:shadow-md transition-shadow ${
                !n.readAt ? 'bg-blue-50 dark:bg-gray-700/50 border border-blue-100 dark:border-gray-600' : ''
              }`}
            >
              <span className="text-2xl mt-0.5">{TYPE_ICON[n.type] || TYPE_ICON.default}</span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${!n.readAt ? 'font-semibold' : 'font-medium'}`}>{n.title}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-2">{n.body}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: ko })}
                </p>
              </div>
              {!n.readAt && (
                <div className="w-2 h-2 bg-primary rounded-full mt-2 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
