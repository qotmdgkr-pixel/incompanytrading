import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Heart, MessageCircle, ChevronLeft, ChevronRight, MapPin, Eye,
  Edit, Trash2, Flag, Star, TrendingUp, Tag, Share2,
} from 'lucide-react';
import { listingsApi } from '../api/listings';
import { chatApi } from '../api/chat';
import { reviewsApi } from '../api/reviews';
import { offersApi } from '../api/offers';
import { useAuthStore } from '../store/auth.store';
import { CATEGORY_LABELS, ListingStatus, STATUS_LABELS } from '../types';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import ReviewModal from '../components/ReviewModal';
import ReportModal from '../components/ReportModal';
import PriceOfferModal from '../components/PriceOfferModal';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const STATUS_OPTIONS: { value: ListingStatus; label: string }[] = [
  { value: 'sale', label: '판매중' },
  { value: 'reserved', label: '예약중' },
  { value: 'completed', label: '거래완료' },
  { value: 'hidden', label: '숨김' },
];

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [imgIdx, setImgIdx] = useState(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const viewRecorded = useRef(false);

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.getOne(id!),
    enabled: !!id,
  });

  // 조회수: 게시글 첫 로드 시 1회만 기록
  useEffect(() => {
    if (listing && !viewRecorded.current) {
      viewRecorded.current = true;
      listingsApi.recordView(id!);
    }
  }, [!!listing]);

  const { data: reviews = [] } = useQuery({
    queryKey: ['listing-reviews', id],
    queryFn: () => reviewsApi.getByUser(listing?.userId),
    enabled: !!listing?.userId && listing?.status === 'completed',
  });

  const { data: bumpStatus } = useQuery({
    queryKey: ['bump-status', id],
    queryFn: () => listingsApi.getBumpStatus(id!),
    enabled: !!id && listing?.userId === user?.id,
  });

  const { data: offers = [] } = useQuery({
    queryKey: ['listing-offers', id],
    queryFn: () => offersApi.getByListing(id!),
    enabled: !!id && listing?.userId === user?.id,
  });

  const favMutation = useMutation({
    mutationFn: () => listingsApi.toggleFavorite(id!),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['listing', id] });
      const prev = qc.getQueryData<any>(['listing', id]);
      qc.setQueryData(['listing', id], (old: any) => old ? {
        ...old,
        isFavorited: !old.isFavorited,
        favoriteCount: (old.favoriteCount ?? 0) + (old.isFavorited ? -1 : 1),
      } : old);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['listing', id], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: ListingStatus) => listingsApi.changeStatus(id!, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['listing', id] });
      qc.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => listingsApi.remove(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['listings'] });
      navigate('/');
    },
  });

  const bumpMutation = useMutation({
    mutationFn: () => listingsApi.bump(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bump-status', id] });
      qc.invalidateQueries({ queryKey: ['listings'] });
      alert('게시글이 끌올되었습니다.');
    },
    onError: (e: any) => alert(e.response?.data?.message || '끌올 실패'),
  });

  const offerRespondMutation = useMutation({
    mutationFn: ({ offerId, status }: { offerId: string; status: 'accepted' | 'rejected' }) =>
      offersApi.respond(offerId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['listing-offers', id] }),
  });

  const handleChat = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    const room = await chatApi.createRoom(id!);
    navigate(`/chat/${room.id}`);
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: listing?.title, url: window.location.href });
    } catch {
      await navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
  };

  if (isLoading) {
    return (
      <div className="-mx-4">
        <div className="h-80 bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="px-4 pt-4 space-y-3">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 animate-pulse" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse" />
        </div>
      </div>
    );
  }
  if (!listing) return <div className="text-center py-16 text-gray-400">게시글을 찾을 수 없습니다.</div>;

  const isOwner = user?.id === listing.userId;
  const images = listing.images || [];
  const sellerInfo = [listing.user?.divisionName ?? listing.user?.division?.name, listing.user?.teamName ?? listing.user?.team?.name, listing.user?.roleName].filter(Boolean).join(' · ');
  const pendingOffers = offers.filter((o: any) => o.status === 'pending');
  const repImg = images[imgIdx];
  const imgSrc = repImg?.url?.startsWith('http') ? repImg.url : `${API_URL}${repImg?.url}`;

  return (
    <div className="pb-40">
      {/* Full-bleed Image */}
      <div className="relative -mx-4 bg-gray-100 dark:bg-gray-800" style={{ height: '320px' }}>
        {images.length > 0 ? (
          <>
            <img src={imgSrc} alt={listing.title} className="w-full h-full object-cover" />
            {images.length > 1 && (
              <>
                <button onClick={() => setImgIdx((p) => (p - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1.5">
                  <ChevronLeft size={18} />
                </button>
                <button onClick={() => setImgIdx((p) => (p + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1.5">
                  <ChevronRight size={18} />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {images.map((_, i) => (
                    <button key={i} onClick={() => setImgIdx(i)}
                      className={`rounded-full transition-all ${i === imgIdx ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/50'}`} />
                  ))}
                </div>
                <div className="absolute top-3 right-3 bg-black/40 text-white text-xs px-2 py-1 rounded-full">
                  {imgIdx + 1} / {images.length}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-7xl">📦</div>
        )}
        {listing.type === 'share' && (
          <span className="absolute top-3 left-3 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
            무료 나눔
          </span>
        )}
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-3 left-3 bg-black/40 text-white rounded-full p-2"
          style={listing.type === 'share' ? { display: 'none' } : {}}
        >
          <ChevronLeft size={18} />
        </button>
      </div>

      {/* Seller Info row */}
      <div className="flex items-center gap-3 py-3.5 border-b border-gray-100 dark:border-gray-800">
        {listing.user && <Avatar user={listing.user} />}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm dark:text-white">{listing.user?.nickname || listing.user?.name}</p>
          <p className="text-xs text-gray-400 truncate">{sellerInfo || '소속 정보 없음'}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={listing.status} />
          {isOwner && (
            <div className="flex gap-1">
              <Link to={`/listings/${id}/edit`}
                className="p-2 text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <Edit size={16} />
              </Link>
              <button
                onClick={() => { if (confirm('게시글을 삭제하시겠습니까?')) deleteMutation.mutate(); }}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Title & Price */}
      <div className="py-4 border-b border-gray-100 dark:border-gray-800">
        <p className="text-xs text-gray-400 mb-1">{CATEGORY_LABELS[listing.category]}</p>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white leading-snug">{listing.title}</h1>
        <div className="flex items-center gap-2 mt-2.5">
          <p className="text-2xl font-extrabold text-primary">
            {listing.type === 'share'
              ? <span className="text-emerald-500">무료 나눔</span>
              : `${listing.price.toLocaleString()}원`
            }
          </p>
          {listing.type !== 'share' && listing.negotiatePrice && (
            <span className="text-xs text-orange-500 border border-orange-300 dark:border-orange-700 px-2 py-0.5 rounded-full font-medium">협의 가능</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-400 mt-3">
          {listing.location && (
            <span className="flex items-center gap-1"><MapPin size={11} />{listing.location}</span>
          )}
          <span className="flex items-center gap-1"><Eye size={11} />{listing.viewCount}</span>
          <span className="flex items-center gap-1">
            <Heart size={11} className={listing.isFavorited ? 'fill-red-400 text-red-400' : ''} />
            {listing.favoriteCount ?? 0}
          </span>
          <span className="ml-auto">{formatDistanceToNow(new Date(listing.updatedAt || listing.createdAt), { addSuffix: true, locale: ko })}</span>
        </div>
      </div>

      {/* Description */}
      {listing.description && (
        <div className="py-4 border-b border-gray-100 dark:border-gray-800">
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{listing.description}</p>
        </div>
      )}

      {/* Owner Status Controls */}
      {isOwner && (
        <div className="py-4 border-b border-gray-100 dark:border-gray-800 space-y-3">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">거래 상태 변경</p>
            <div className="flex gap-2 flex-wrap">
              {STATUS_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => statusMutation.mutate(value)}
                  disabled={listing.status === value || statusMutation.isPending}
                  className={`text-xs px-3.5 py-1.5 rounded-full border font-medium transition-all ${
                    listing.status === value
                      ? 'bg-primary text-white border-primary'
                      : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {listing.status === 'sale' && (
            <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/20 rounded-xl px-4 py-3">
              <div>
                <p className="text-sm font-medium text-orange-700 dark:text-orange-400">게시글 끌올</p>
                <p className="text-xs text-orange-500 dark:text-orange-500 mt-0.5">
                  {bumpStatus?.canBump
                    ? '지금 끌올할 수 있습니다'
                    : `다음 끌올: ${bumpStatus?.nextBumpAt ? new Date(bumpStatus.nextBumpAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }) : '-'}`
                  }
                </p>
              </div>
              <button
                onClick={() => bumpMutation.mutate()}
                disabled={!bumpStatus?.canBump || bumpMutation.isPending}
                className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-700 disabled:opacity-40 font-semibold"
              >
                <TrendingUp size={13} />
                끌올
              </button>
            </div>
          )}
        </div>
      )}

      {/* 가격 제안 목록 (판매자) */}
      {isOwner && pendingOffers.length > 0 && (
        <div className="py-4 border-b border-gray-100 dark:border-gray-800 space-y-3">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            가격 제안 <span className="text-primary">{pendingOffers.length}</span>건
          </p>
          <div className="space-y-2">
            {pendingOffers.map((offer: any) => (
              <div key={offer.id} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3.5 flex items-center gap-3">
                <div className="flex-1">
                  <p className="text-base font-bold text-primary">{offer.price.toLocaleString()}원</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{offer.buyer?.nickname || offer.buyer?.name}</p>
                  {offer.message && <p className="text-xs text-gray-400 mt-0.5">{offer.message}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => offerRespondMutation.mutate({ offerId: offer.id, status: 'accepted' })}
                    className="text-xs px-3 py-1.5 bg-primary text-white rounded-lg font-medium"
                  >
                    수락
                  </button>
                  <button
                    onClick={() => offerRespondMutation.mutate({ offerId: offer.id, status: 'rejected' })}
                    className="text-xs px-3 py-1.5 border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-300 rounded-lg"
                  >
                    거절
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 거래 후기 */}
      {listing.status === 'completed' && !isOwner && isAuthenticated && (
        <div className="py-4 border-b border-gray-100 dark:border-gray-800 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">거래 후기</p>
            <button onClick={() => setShowReviewModal(true)} className="text-xs text-primary font-semibold">
              후기 작성
            </button>
          </div>
          {reviews.length === 0 ? (
            <p className="text-xs text-gray-400">아직 후기가 없습니다.</p>
          ) : (
            <div className="space-y-3">
              {reviews.slice(0, 3).map((r: any) => (
                <div key={r.id} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3.5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="flex">
                      {[1,2,3,4,5].map((s) => (
                        <Star key={s} size={12} className={s <= r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 dark:text-gray-600'} />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500">{r.reviewer?.nickname || r.reviewer?.name}</span>
                  </div>
                  {r.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {r.tags.map((t: string) => (
                        <span key={t} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full">{t}</span>
                      ))}
                    </div>
                  )}
                  {r.comment && <p className="text-xs text-gray-600 dark:text-gray-400">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 신고 */}
      {!isOwner && isAuthenticated && (
        <div className="pt-4">
          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            <Flag size={13} />
            이 게시글 신고하기
          </button>
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      {!isOwner && (
        <div className="fixed bottom-[60px] left-0 right-0 z-40 max-w-2xl mx-auto">
          <div className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 px-4 py-3 flex gap-2.5 items-center safe-bottom">
            {/* 관심 버튼 */}
            <button
              onClick={() => { if (!isAuthenticated) { navigate('/login'); return; } favMutation.mutate(); }}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl border transition-all ${
                listing.isFavorited
                  ? 'border-red-300 bg-red-50 dark:bg-red-900/20 text-red-500'
                  : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400'
              }`}
            >
              <Heart size={18} className={listing.isFavorited ? 'fill-current' : ''} />
              <span className="text-[10px] font-medium leading-none">{listing.favoriteCount ?? 0}</span>
            </button>

            {/* 공유 버튼 */}
            <button
              onClick={handleShare}
              className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400"
            >
              <Share2 size={18} />
              <span className="text-[10px] font-medium leading-none">공유</span>
            </button>

            {/* 가격 제안 버튼 */}
            {listing.type !== 'share' && listing.status === 'sale' && listing.negotiatePrice && isAuthenticated && (
              <button
                onClick={() => setShowOfferModal(true)}
                className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-700 text-orange-500 dark:text-orange-400"
              >
                <Tag size={18} />
                <span className="text-[10px] font-medium leading-none">제안</span>
              </button>
            )}

            {/* 채팅 버튼 */}
            <button
              onClick={handleChat}
              disabled={listing.status === 'completed'}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-all active:scale-[0.97]"
              style={{ background: 'linear-gradient(135deg,#EF4444 0%,#DC2626 100%)', boxShadow: '0 4px 14px rgba(239,68,68,0.35)' }}
            >
              <MessageCircle size={18} />
              {listing.status === 'completed' ? '거래완료' : listing.type === 'share' ? '나눔 신청하기' : '채팅하기'}
            </button>
          </div>
        </div>
      )}

      {showReviewModal && <ReviewModal listingId={id!} onClose={() => setShowReviewModal(false)} />}
      {showReportModal && <ReportModal targetType="listing" targetId={id!} onClose={() => setShowReportModal(false)} />}
      {showOfferModal && (
        <PriceOfferModal
          listingId={id!}
          originalPrice={listing.price}
          onClose={() => setShowOfferModal(false)}
        />
      )}
    </div>
  );
}
