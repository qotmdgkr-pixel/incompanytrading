import { User } from '../types';

interface Props { user: User; size?: 'sm' | 'md' | 'lg'; }

const sizes = { sm: 'w-8 h-8 text-sm', md: 'w-10 h-10 text-base', lg: 'w-14 h-14 text-xl' };

export default function Avatar({ user, size = 'md' }: Props) {
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  if (user.profileImageUrl) {
    const src = user.profileImageUrl.startsWith('http')
      ? user.profileImageUrl
      : `${API_URL}${user.profileImageUrl}`;
    return (
      <img src={src} alt={user.name}
        className={`${sizes[size]} rounded-full object-cover`} />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-primary-light text-primary flex items-center justify-center font-bold`}>
      {(user.nickname || user.name).charAt(0)}
    </div>
  );
}
