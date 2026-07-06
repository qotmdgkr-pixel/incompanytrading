import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function useSocket(roomId: string, onMessage: (msg: any) => void) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const socket = io(`${WS_URL}/chat`, {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('joinRoom', roomId);
    });

    socket.on('newMessage', onMessage);

    socket.on('messagesRead', () => {});

    return () => {
      socket.emit('leaveRoom', roomId);
      socket.disconnect();
    };
  }, [roomId]);

  const sendMessage = (content: string, type: 'text' | 'image' | 'system' = 'text') => {
    socketRef.current?.emit('sendMessage', { roomId, content, type });
  };

  return { sendMessage };
}
