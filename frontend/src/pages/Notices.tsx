import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';
import { noticesApi } from '../api/notices';
import { Notice } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

export default function Notices() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: notices = [], isLoading } = useQuery<Notice[]>({
    queryKey: ['notices'],
    queryFn: noticesApi.getAll,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (notices.length === 0) {
    return (
      <div className="text-center py-20 text-gray-400">
        <Megaphone size={40} className="mx-auto mb-3 opacity-30" />
        <p>공지사항이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h1 className="font-bold text-lg mb-4">공지사항</h1>
      {notices.map((notice) => (
        <div key={notice.id} className="card overflow-hidden">
          <button
            onClick={() => setExpanded(expanded === notice.id ? null : notice.id)}
            className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {notice.isBanner && (
              <span className="shrink-0 text-xs bg-primary text-white px-2 py-0.5 rounded-full">공지</span>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{notice.title}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {formatDistanceToNow(new Date(notice.createdAt), { addSuffix: true, locale: ko })}
              </p>
            </div>
            {expanded === notice.id ? <ChevronUp size={16} className="text-gray-400 shrink-0" /> : <ChevronDown size={16} className="text-gray-400 shrink-0" />}
          </button>
          {expanded === notice.id && (
            <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700 pt-3">
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{notice.content}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
