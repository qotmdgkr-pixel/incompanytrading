import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ShoppingBag } from 'lucide-react';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/auth.store';

export default function Register() {
  const { register, handleSubmit } = useForm<any>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const onSubmit = async (data: any) => {
    if (data.password !== data.passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const { passwordConfirm, ...payload } = data;
      const res = await authApi.register(payload);
      setAuth(res.user, res.accessToken, res.refreshToken);
      navigate('/');
    } catch (e: any) {
      setError(e.response?.data?.message || '회원가입에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-2">
            <ShoppingBag size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-bold dark:text-white">회원가입</h1>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">이름 *</label>
              <input {...register('name', { required: true })} className="input" placeholder="실명" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">이메일 *</label>
              <input {...register('email', { required: true })} type="email" className="input" placeholder="사내 이메일" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">닉네임</label>
              <input {...register('nickname')} className="input" placeholder="미입력 시 이름으로 표시" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">소속본부</label>
              <input {...register('divisionName')} className="input" placeholder="예: 개발본부, 경영본부" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">팀</label>
              <input {...register('teamName')} className="input" placeholder="예: 플랫폼팀, 기획팀" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">담당(직책)</label>
              <input {...register('roleName')} className="input" placeholder="예: 과장, 선임연구원" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">비밀번호 *</label>
              <input {...register('password', { required: true, minLength: 6 })}
                type="password" className="input" placeholder="6자 이상" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">비밀번호 확인 *</label>
              <input {...register('passwordConfirm', { required: true })}
                type="password" className="input" placeholder="비밀번호 재입력" />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? '가입 중...' : '가입하기'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="text-primary font-medium">로그인</Link>
        </p>
      </div>
    </div>
  );
}
