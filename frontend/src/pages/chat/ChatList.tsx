import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { chatApi } from '../../api/chat';
import { useAuthStore } from '../../store/auth.store';
import { ChatRoom } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { ShoppingBag, MessageCircle } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

type Tab = 'selling' | 'buying';

function RoomItem({ room, userId }: { room: ChatRoom; userId?: string }) {
  const isSeller = room.sellerId === userId;
  const partner = isSeller ? room.buyer : room.seller;
  const repImg = room.listing?.images?.find((i) => i.isRepresentative) || room.listing?.images?.[0];
  const imgUrl = repImg?.url?.startsWith('http') ? repImg.url : `${API_URL}${repImg?.url}`;

  return (
    <Link to={`/chat/${room.id}`}
      className="flex gap-3 items-center px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors">
      <div className="relative shrink-0">
        {repImg ? (
          <img src={imgUrl} className="w-12 h-12 rounded-xl object-cover" />
        ) : (
          <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center text-xl">📦</div>
        )}
        {room.unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-primary text-white text-[9px] rounded-full min-w-[16px] h-4 px-0.5 flex items-center justify-center font-bold">
            {room.unreadCount > 9 ? '9+' : room.unreadCount}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <p className="font-semibold text-sm text-gray-900 dark:text-white truncate pr-2">
            {partner?.nickname || partner?.name || '알 수 없음'}
          </p>
          <span className="text-xs text-gray-400 shrink-0">
            {room.lastMessage
              ? formatDistanceToNow(new Date(room.lastMessage.createdAt), { addSuffix: true, locale: ko })
              : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{room.listing?.title}</p>
          {room.listing?.status && <StatusBadge status={room.listing.status} />}
        </div>
        <p className={`text-sm truncate ${room.unreadCount > 0 ? 'font-semibold text-gray-800 dark:text-gray-200' : 'text-gray-400 dark:text-gray-500'}`}>
          {room.lastMessage?.type === 'image' ? '📷 사진' : (room.lastMessage?.content || '채팅을 시작하세요')}
        </p>
      </div>
    </Link>
  );
}

function EmptyState({ tab }: { tab: Tab }) {
  return (
    <div className="text-center py-16 text-gray-400">
      {tab === 'selling' ? (
        <>
          <ShoppingBag size={40} className="mx-auto mb-3 opacity-25" />
          <p className="font-medium text-gray-500 dark:text-gray-400">판매 채팅이 없습니다</p>
          <p className="text-sm mt-1">내 게시글에 채팅이 오면 여기에 표시됩니다</p>
        </>
      ) : (
        <>
          <MessageCircle size={40} className="mx-auto mb-3 opacity-25" />
          <p className="font-medium text-gray-500 dark:text-gray-400">구매 채팅이 없습니다</p>
          <p className="text-sm mt-1">관심 있는 상품에 채팅을 시작해보세요</p>
        </>
      )}
    </div>
  );
}

export default function ChatList() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>('selling');

  const { data: rooms, isLoading } = useQuery({
    queryKey: ['chat-rooms'],
    queryFn: chatApi.getRooms,
    refetchInterval: 15_000,
  });

  const sellingRooms = (rooms as ChatRoom[] | undefined)?.filter((r) => r.sellerId === user?.id) ?? [];
  const buyingRooms = (rooms as ChatRoom[] | undefined)?.filter((r) => r.buyerId === user?.id) ?? [];
  const sellingUnread = sellingRooms.reduce((s, r) => s + (r.unreadCount ?? 0), 0);
  const buyingUnread = buyingRooms.reduce((s, r) => s + (r.unreadCount ?? 0), 0);

  const currentRooms = tab === 'selling' ? sellingRooms : buyingRooms;

  return (
    <div className="flex flex-col -mx-4">
      {/* Header */}
      <div className="px-4 pt-2 pb-0">
        <h1 className="text-lg font-bold text-gray-900 dark:text-white mb-3">채팅</h1>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          {([
            { key: 'selling', label: '판매 채팅', unread: sellingUnread },
            { key: 'buying',  label: '구매 채팅', unread: buyingUnread },
          ] as const).map(({ key, label, unread }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === key
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {label}
              {unread > 0 && (
                <span className="bg-primary text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 px-0.5 flex items-center justify-center">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Room list */}
      <div className="mt-2">
        {isLoading ? (
          <div className="space-y-0 px-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3 py-3.5 animate-pulse">
                <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3.5 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : currentRooms.length === 0 ? (
          <EmptyState tab={tab} />
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {currentRooms.map((room: ChatRoom) => (
              <RoomItem key={room.id} room={room} userId={user?.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
