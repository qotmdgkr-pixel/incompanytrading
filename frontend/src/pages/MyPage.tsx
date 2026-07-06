import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, ScanFace, Trash2, Shield, ChevronRight, Star, Bell, MapPin, Plus, Sun, Moon, Monitor, Tag } from 'lucide-react';
import { toLocaleDateKST } from '../utils/dateUtils';
import { authApi } from '../api/auth';
import client from '../api/client';
import { listingsApi } from '../api/listings';
import { webAuthnApi } from '../api/webauthn';
import { notificationsApi } from '../api/notifications';
import { reviewsApi } from '../api/reviews';
import { offersApi } from '../api/offers';
import { savedLocationsApi } from '../api/savedLocations';
import { useAuthStore } from '../store/auth.store';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import ListingCard from '../components/ListingCard';
import { Listing, NotificationSetting, PriceOffer, SavedLocation } from '../types';

const TABS = ['판매중', '예약중', '거래완료', '관심목록', '구매내역', '받은평가', '가격제안', '저장장소'] as const;
const statusMap = { '판매중': 'sale', '예약중': 'reserved', '거래완료': 'completed' } as const;

const THEME_OPTIONS = [
  { value: 'light', label: '라이트', icon: Sun },
  { value: 'dark', label: '다크', icon: Moon },
  { value: 'system', label: '시스템', icon: Monitor },
] as const;

const OFFER_STATUS_LABELS: Record<string, string> = {
  pending: '대기중',
  accepted: '수락됨',
  rejected: '거절됨',
};
const OFFER_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  accepted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export default function MyPage() {
  const { user, updateUser, logout } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<typeof TABS[number]>('판매중');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricMsg, setBiometricMsg] = useState('');
  const [showBiometric, setShowBiometric] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    webAuthnApi.isPlatformAvailable().then(setBiometricAvailable).catch(() => {});
  }, []);

  const [showNotifSettings, setShowNotifSettings] = useState(false);

  const { data: myListings } = useQuery({
    queryKey: ['my-listings', tab, user?.id],
    queryFn: () => {
      if (tab === '관심목록') return listingsApi.getFavorites().then((favs: any[]) => ({ items: favs.map((f) => f.listing).filter(Boolean) }));
      if (tab === '구매내역') return listingsApi.getAll({ status: 'completed' }).then((res: any) => ({ items: res.items?.filter((l: any) => l.userId !== user?.id) }));
      return listingsApi.getAll({ status: statusMap[tab as keyof typeof statusMap] })
        .then((res: any) => ({ items: res.items?.filter((l: any) => l.userId === user?.id) }));
    },
    enabled: !!user && !['받은평가', '가격제안', '저장장소'].includes(tab),
  });

  const { data: receivedReviews = [] } = useQuery({
    queryKey: ['my-reviews', user?.id],
    queryFn: reviewsApi.getReceived,
    enabled: !!user && tab === '받은평가',
  });

  const { data: myOffers = [] } = useQuery<PriceOffer[]>({
    queryKey: ['my-offers'],
    queryFn: offersApi.getMyOffers,
    enabled: !!user && tab === '가격제안',
  });

  const { data: savedLocations = [] } = useQuery<SavedLocation[]>({
    queryKey: ['saved-locations'],
    queryFn: savedLocationsApi.getAll,
    enabled: !!user && tab === '저장장소',
  });

  const { data: notifSettings } = useQuery<NotificationSetting>({
    queryKey: ['notif-settings'],
    queryFn: notificationsApi.getSettings,
    enabled: showNotifSettings && !!user,
  });

  const notifMutation = useMutation({
    mutationFn: (dto: Partial<NotificationSetting>) => notificationsApi.updateSettings(dto),
    onSuccess: (data) => qc.setQueryData(['notif-settings'], data),
  });

  const addLocationMutation = useMutation({
    mutationFn: (name: string) => savedLocationsApi.create(name),
    onSuccess: () => {
      setNewLocation('');
      qc.invalidateQueries({ queryKey: ['saved-locations'] });
    },
  });

  const removeLocationMutation = useMutation({
    mutationFn: (id: string) => savedLocationsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saved-locations'] }),
  });

  const cancelOfferMutation = useMutation({
    mutationFn: (id: string) => offersApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-offers'] }),
  });

  const { data: credentials, refetch: refetchCreds } = useQuery({
    queryKey: ['webauthn-credentials'],
    queryFn: webAuthnApi.getCredentials,
    enabled: showBiometric,
  });

  const handleLogout = async () => {
    await authApi.logout().catch(() => {});
    logout();
    navigate('/login');
  };

  const toggleNotif = (key: keyof NotificationSetting) => {
    if (!notifSettings) return;
    notifMutation.mutate({ [key]: !notifSettings[key] });
  };

  const handleAvatarChange = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('profileImage', file);
      const updated = await client.post('/me/profile-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then((r) => r.data);
      updateUser(updated);
    } catch (e: any) {
      alert(e.response?.data?.message || '이미지 업로드에 실패했습니다.');
    }
  };

  const handleRegisterBiometric = async () => {
    try {
      setBiometricMsg('');
      const ua = navigator.userAgent.toLowerCase();
      const deviceName = /iphone/.test(ua) ? 'iPhone' : /ipad/.test(ua) ? 'iPad' : 'Mac';
      await webAuthnApi.register(deviceName);
      setBiometricMsg('생체인증이 등록되었습니다.');
      refetchCreds();
    } catch (e: any) {
      const msg = e?.message || '';
      if (msg.includes('cancelled') || msg.includes('NotAllowedError')) {
        setBiometricMsg('생체인증이 취소되었습니다.');
      } else {
        setBiometricMsg('생체인증 등록에 실패했습니다. 다시 시도하세요.');
      }
    }
  };

  const handleRemoveCred = async (id: string) => {
    await webAuthnApi.removeCredential(id);
    refetchCreds();
  };

  if (!user) return null;

  return (
    <div className="space-y-4 pb-safe-bottom pb-8">
      {/* Profile Card */}
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar user={user} size="lg" />
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 bg-primary text-white rounded-full p-1.5 shadow"
            >
              <Camera size={12} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => e.target.files?.[0] && handleAvatarChange(e.target.files[0])} />
          </div>
          <div className="flex-1">
            <p className="font-bold text-base dark:text-white">{user.nickname || user.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {[user.divisionName ?? user.division?.name, user.teamName ?? user.team?.name, user.roleName].filter(Boolean).join(' · ')}
            </p>
          </div>
          <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-red-500 transition-colors">
            로그아웃
          </button>
        </div>
      </div>

      {/* 다크 모드 */}
      <div className="card p-4">
        <p className="text-sm font-medium mb-3 dark:text-white">화면 테마</p>
        <div className="flex gap-2">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              className={`flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-xl border text-xs transition-colors ${
                theme === value
                  ? 'bg-primary text-white border-primary'
                  : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 생체인증 설정 */}
      {biometricAvailable && (
        <div className="card overflow-hidden">
          <button
            onClick={() => setShowBiometric(!showBiometric)}
            className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="w-9 h-9 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <Shield size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-sm dark:text-white">Face ID / 지문 설정</p>
              <p className="text-xs text-gray-400">생체인증으로 빠르게 로그인</p>
            </div>
            <ChevronRight size={18} className={`text-gray-400 transition-transform ${showBiometric ? 'rotate-90' : ''}`} />
          </button>

          {showBiometric && (
            <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700 pt-3 space-y-3">
              {biometricMsg && (
                <p className={`text-sm ${biometricMsg.includes('등록되었') ? 'text-green-600' : 'text-red-500'}`}>
                  {biometricMsg}
                </p>
              )}
              {credentials?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">등록된 기기</p>
                  {credentials.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <ScanFace size={16} className="text-gray-500 dark:text-gray-400" />
                        <div>
                          <p className="text-sm font-medium dark:text-white">{c.deviceName || '기기'}</p>
                          <p className="text-xs text-gray-400">{toLocaleDateKST(c.createdAt)} 등록</p>
                        </div>
                      </div>
                      <button onClick={() => handleRemoveCred(c.id)} className="text-red-400 hover:text-red-600 p-1">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={handleRegisterBiometric}
                className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-primary/40 rounded-xl py-3 text-sm text-primary hover:bg-primary-light transition-colors"
              >
                <ScanFace size={18} />
                이 기기에 Face ID / 지문 등록
              </button>
              <p className="text-xs text-gray-400 text-center">
                등록 후 로그인 화면에서 생체인증으로 바로 로그인할 수 있습니다.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 알림 설정 */}
      <div className="card overflow-hidden">
        <button
          onClick={() => setShowNotifSettings(!showNotifSettings)}
          className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <div className="w-9 h-9 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
            <Bell size={18} className="text-yellow-600 dark:text-yellow-400" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-medium text-sm dark:text-white">알림 설정</p>
            <p className="text-xs text-gray-400">받을 알림 유형을 선택하세요</p>
          </div>
          <ChevronRight size={18} className={`text-gray-400 transition-transform ${showNotifSettings ? 'rotate-90' : ''}`} />
        </button>
        {showNotifSettings && notifSettings && (
          <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700 pt-3 space-y-3">
            {([
              ['newMessage', '새 채팅 메시지'],
              ['newChatOnMyListing', '내 게시글 채팅 요청'],
              ['favoriteStatusChange', '관심 게시글 상태 변경'],
              ['reviewRequest', '거래 후기 요청'],
              ['notice', '공지사항'],
            ] as [keyof NotificationSetting, string][]).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between cursor-pointer">
                <span className="text-sm dark:text-gray-300">{label}</span>
                <button
                  onClick={() => toggleNotif(key)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${notifSettings[key] ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifSettings[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* 관리자 패널 링크 */}
      {user.isAdmin && (
        <Link to="/admin" className="card p-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
          <div className="w-9 h-9 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
            <Shield size={18} className="text-red-600 dark:text-red-400" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-sm dark:text-white">관리자 패널</p>
            <p className="text-xs text-gray-400">사용자, 게시글, 신고 관리</p>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>
      )}

      {/* Tab Menu */}
      <div className="overflow-x-auto -mx-4 px-4">
        <div className="flex border-b border-gray-200 dark:border-gray-700 min-w-max">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                tab === t
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-gray-500 dark:text-gray-400'
              }`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* 받은평가 탭 */}
      {tab === '받은평가' ? (
        <div className="space-y-3">
          {receivedReviews.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-3xl mb-2">⭐</p>
              <p className="text-sm">받은 후기가 없습니다.</p>
            </div>
          ) : receivedReviews.map((r: any) => (
            <div key={r.id} className="card p-4 space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} size={14} className={s <= r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                  ))}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">{r.reviewer?.nickname || r.reviewer?.name}</span>
                <span className="text-xs text-gray-300 dark:text-gray-600 ml-auto">
                  {toLocaleDateKST(r.createdAt)}
                </span>
              </div>
              {r.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {r.tags.map((t: string) => (
                    <span key={t} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
              {r.comment && <p className="text-sm text-gray-700 dark:text-gray-300">{r.comment}</p>}
              {r.listing && (
                <Link to={`/listings/${r.listing.id}`} className="text-xs text-gray-400 hover:text-primary">
                  📦 {r.listing.title}
                </Link>
              )}
            </div>
          ))}
        </div>

      ) : tab === '가격제안' ? (
        /* 가격 제안 내역 */
        <div className="space-y-3">
          {myOffers.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-3xl mb-2">💰</p>
              <p className="text-sm">제안한 가격이 없습니다.</p>
            </div>
          ) : myOffers.map((offer) => (
            <div key={offer.id} className="card p-4 space-y-2">
              {offer.listing && (
                <Link to={`/listings/${offer.listingId}`} className="flex items-center gap-2">
                  <Tag size={14} className="text-gray-400 shrink-0" />
                  <p className="text-sm font-medium dark:text-white line-clamp-1">{offer.listing.title}</p>
                </Link>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-base font-bold text-primary">{offer.price.toLocaleString()}원</p>
                  {offer.message && <p className="text-xs text-gray-400 mt-0.5">{offer.message}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${OFFER_STATUS_COLORS[offer.status]}`}>
                    {OFFER_STATUS_LABELS[offer.status]}
                  </span>
                  {offer.status === 'pending' && (
                    <button
                      onClick={() => cancelOfferMutation.mutate(offer.id)}
                      className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                    >
                      취소
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-400">{toLocaleDateKST(offer.createdAt)}</p>
            </div>
          ))}
        </div>

      ) : tab === '저장장소' ? (
        /* 저장 장소 */
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newLocation.trim()) { e.preventDefault(); addLocationMutation.mutate(newLocation.trim()); } }}
              className="input flex-1"
              placeholder="새 장소 이름 (예: 본사 3층 카페)"
            />
            <button
              onClick={() => newLocation.trim() && addLocationMutation.mutate(newLocation.trim())}
              disabled={!newLocation.trim() || addLocationMutation.isPending}
              className="btn-primary px-4 flex items-center gap-1"
            >
              <Plus size={16} />
            </button>
          </div>
          {savedLocations.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-3xl mb-2">📍</p>
              <p className="text-sm">저장된 장소가 없습니다.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {savedLocations.map((loc) => (
                <div key={loc.id} className="card p-3 flex items-center gap-3">
                  <MapPin size={16} className="text-primary shrink-0" />
                  <p className="flex-1 text-sm dark:text-white">{loc.name}</p>
                  <button
                    onClick={() => removeLocationMutation.mutate(loc.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors p-1"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      ) : (
        /* Listings */
        <div className="space-y-3">
          {myListings?.items?.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-3xl mb-2">📦</p>
              <p className="text-sm">게시글이 없습니다.</p>
            </div>
          ) : (
            myListings?.items?.map((listing: Listing) =>
              listing ? <ListingCard key={listing.id} listing={listing} /> : null,
            )
          )}
        </div>
      )}
    </div>
  );
}
