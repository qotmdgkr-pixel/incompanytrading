import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ShoppingBag, ScanFace, Fingerprint } from 'lucide-react';
import { authApi } from '../api/auth';
import { webAuthnApi } from '../api/webauthn';
import { useAuthStore } from '../store/auth.store';

export default function Login() {
  const { register, handleSubmit, watch } = useForm<{ email: string; password: string }>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const email = watch('email');

  useEffect(() => {
    webAuthnApi.isPlatformAvailable().then(setBiometricAvailable).catch(() => {});
  }, []);

  const onSubmit = async (data: any) => {
    try {
      setLoading(true);
      setError('');
      const res = await authApi.login(data);
      setAuth(res.user, res.accessToken, res.refreshToken);
      navigate('/');
    } catch (e: any) {
      setError(e.response?.data?.message || '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await webAuthnApi.login(email || undefined);
      setAuth(res.user, res.accessToken, res.refreshToken);
      navigate('/');
    } catch (e: any) {
      const msg = e?.message || e?.response?.data?.message || '';
      if (msg.includes('cancelled') || msg.includes('NotAllowedError')) {
        setError('생체인증이 취소되었습니다.');
      } else if (msg.includes('찾을 수 없')) {
        setError('이 기기에 등록된 생체인증 정보가 없습니다. 먼저 이메일로 로그인 후 설정에서 등록하세요.');
      } else {
        setError('생체인증에 실패했습니다. 이메일로 로그인하세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center px-4 safe-top safe-bottom">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <ShoppingBag size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold dark:text-white">사내마켓</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">임직원 전용 중고거래 플랫폼</p>
        </div>

        <div className="card p-6 space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">이메일</label>
              <input
                {...register('email', { required: true })}
                type="email"
                className="input"
                placeholder="이메일 주소"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">비밀번호</label>
              <input
                {...register('password', { required: true })}
                type="password"
                className="input"
                placeholder="비밀번호"
                autoComplete="current-password"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full h-12 text-base">
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          {/* 생체인증 구분선 */}
          {biometricAvailable && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                <span className="text-xs text-gray-400">또는</span>
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
              </div>

              <button
                onClick={handleBiometricLogin}
                disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2.5 border-2 border-gray-200 dark:border-gray-600 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-primary hover:text-primary dark:hover:border-primary dark:hover:text-primary transition-colors active:scale-95"
              >
                <ScanFace size={22} />
                Face ID / 지문으로 로그인
              </button>
              <p className="text-xs text-center text-gray-400">
                이 기기에 생체인증을 등록하려면 먼저 이메일로 로그인 후<br />마이페이지 → 보안 설정에서 등록하세요.
              </p>
            </>
          )}
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
          계정이 없으신가요?{' '}
          <Link to="/register" className="text-primary font-medium">회원가입</Link>
        </p>
      </div>
    </div>
  );
}
