import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Send, Image as ImageIcon, MoreVertical, LogOut } from 'lucide-react';
import { chatApi } from '../../api/chat';
import { listingsApi } from '../../api/listings';
import { useAuthStore } from '../../store/auth.store';
import { useSocket } from '../../hooks/useSocket';
import { Message } from '../../types';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import { formatChatTimeKST } from '../../utils/dateUtils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function MessageBubble({ msg, isMe }: { msg: Message; isMe: boolean }) {
  const time = formatChatTimeKST(msg.createdAt);

  if (msg.type === 'system') {
    return (
      <div className="text-center text-xs text-gray-400 py-1">
        <span className="bg-gray-100 dark:bg-gray-700 dark:text-gray-300 px-3 py-1 rounded-full">{msg.content}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
      {!isMe && msg.sender && <Avatar user={msg.sender} size="sm" />}
      <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        {msg.type === 'image' ? (
          <img src={msg.content.startsWith('http') ? msg.content : `${API_URL}${msg.content}`}
            className="max-w-full rounded-xl" />
        ) : (
          <div className={`px-3 py-2 rounded-2xl text-sm ${
            isMe ? 'bg-primary text-white rounded-br-sm' : 'bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-bl-sm'
          }`}>
            {msg.content}
          </div>
        )}
        <span className="text-[10px] text-gray-400">{time}</span>
      </div>
    </div>
  );
}

export default function ChatRoom() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: rooms } = useQuery({ queryKey: ['chat-rooms'], queryFn: chatApi.getRooms });
  const room = rooms?.find((r: any) => r.id === id);

  const { data: initialMessages } = useQuery({
    queryKey: ['messages', id],
    queryFn: () => chatApi.getMessages(id!),
    enabled: !!id,
  });

  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages);
      qc.invalidateQueries({ queryKey: ['chat-rooms'] });
    }
  }, [initialMessages]);

  const { sendMessage } = useSocket(id!, (msg: Message) => {
    setMessages((prev) => {
      if (prev.find((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
    qc.invalidateQueries({ queryKey: ['chat-rooms'] });
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setInput('');
    sendMessage(text, 'text');
    setSending(false);
  };

  const handleImageUpload = async (file: File) => {
    const msg = await chatApi.uploadImage(id!, file);
    setMessages((prev) => [...prev, msg]);
  };

  const handleLeaveRoom = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await chatApi.leaveRoom(id!);
      qc.invalidateQueries({ queryKey: ['chat-rooms'] });
      navigate('/chat');
    } catch {
      setLeaving(false);
      setShowLeaveModal(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!room?.listing?.id) return;
    await listingsApi.changeStatus(room.listing.id, status);
    qc.invalidateQueries({ queryKey: ['chat-rooms'] });
    sendMessage(`거래 상태가 "${status === 'reserved' ? '예약중' : status === 'completed' ? '거래완료' : status}"으로 변경되었습니다.`, 'system');
  };

  const partner = room ? (room.sellerId === user?.id ? room.buyer : room.seller) : null;
  const isOwner = room?.sellerId === user?.id;
  const listing = room?.listing;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => navigate('/chat')} className="text-gray-500">
          <ChevronLeft size={24} />
        </button>
        <div className="flex-1 min-w-0">
          {listing && (
            <Link to={`/listings/${listing.id}`} className="flex items-center gap-2">
              {listing.images?.[0] && (
                <img
                  src={listing.images[0].url.startsWith('http') ? listing.images[0].url : `${API_URL}${listing.images[0].url}`}
                  className="w-10 h-10 rounded-lg object-cover"
                />
              )}
              <div>
                <p className="font-medium text-sm truncate">{listing.title}</p>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-primary font-bold">
                    {listing.price != null ? `${listing.price.toLocaleString()}원` : ''}
                    {listing.negotiatePrice && <span className="ml-1 text-orange-400 font-normal">협의가능</span>}
                  </p>
                  <StatusBadge status={listing.status} />
                </div>
              </div>
            </Link>
          )}
        </div>
        {partner && <Avatar user={partner} size="sm" />}

        {/* More menu */}
        <div className="relative">
          <button onClick={() => setShowMenu((v) => !v)}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg">
            <MoreVertical size={20} />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 z-20 overflow-hidden">
                <button
                  onClick={() => { setShowMenu(false); setShowLeaveModal(true); }}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <LogOut size={15} />
                  채팅방 나가기
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Leave Room Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-xs shadow-xl p-6">
            <div className="text-center mb-5">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <LogOut size={22} className="text-red-500" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">채팅방 나가기</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                채팅방을 나가면 대화 내용이<br />삭제되며 복구할 수 없습니다.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowLeaveModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300"
              >
                취소
              </button>
              <button
                onClick={handleLeaveRoom}
                disabled={leaving}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                {leaving ? '나가는 중...' : '나가기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner Status Actions */}
      {isOwner && listing && listing.status !== 'completed' && (
        <div className="flex gap-2 py-2 border-b border-gray-100 dark:border-gray-700">
          {listing.status === 'sale' && (
            <button onClick={() => handleStatusChange('reserved')}
              className="text-xs px-3 py-1.5 border border-yellow-400 text-yellow-600 rounded-full hover:bg-yellow-50">
              예약중으로 변경
            </button>
          )}
          {listing.status === 'reserved' && (
            <>
              <button onClick={() => handleStatusChange('sale')}
                className="text-xs px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-50 dark:hover:bg-gray-700">
                판매중으로 변경
              </button>
              <button onClick={() => handleStatusChange('completed')}
                className="text-xs px-3 py-1.5 border border-primary text-primary rounded-full hover:bg-primary-light">
                거래완료
              </button>
            </>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 py-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} isMe={msg.senderId === user?.id} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
        <button onClick={() => fileRef.current?.click()} className="text-gray-400 hover:text-primary">
          <ImageIcon size={22} />
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          className="input flex-1"
          placeholder="메시지를 입력하세요"
        />
        <button onClick={handleSend} disabled={!input.trim() || sending}
          className="btn-primary p-2.5 rounded-lg disabled:opacity-50">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
