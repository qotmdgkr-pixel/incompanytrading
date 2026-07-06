import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, TrendingUp, Users } from 'lucide-react';
import { listingsApi } from '../api/listings';
import { noticesApi } from '../api/notices';
import { useAuthStore } from '../store/auth.store';
import ListingCard from '../components/ListingCard';
import CategoryTabs from '../components/CategoryTabs';
import { Listing } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const SORT_OPTIONS = [
  { value: 'latest', label: '최신순' },
  { value: 'price_asc', label: '낮은가격순' },
  { value: 'price_desc', label: '높은가격순' },
  { value: 'view', label: '조회많은순' },
];

const TYPE_TABS = [
  { value: 'all', label: '전체' },
  { value: 'sale', label: '판매' },
  { value: 'share', label: '나눔' },
];

function getImageUrl(url: string) {
  return url.startsWith('http') ? url : `${API_URL}${url}`;
}

function PopularCard({ listing }: { listing: any }) {
  const repImage = listing.images?.find((i: any) => i.isRepresentative) || listing.images?.[0];
  return (
    <Link
      to={`/listings/${listing.id}`}
      className="shrink-0 w-36 card overflow-hidden active:scale-95 transition-transform"
    >
      <div className="w-full h-28 bg-red-50 dark:bg-gray-700 relative">
        {repImage ? (
          <img src={getImageUrl(repImage.url)} alt={listing.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
        )}
        {listing.type === 'share' && (
          <span className="absolute top-1.5 left-1.5 text-[9px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-bold">나눔</span>
        )}
      </div>
      <div className="p-2.5">
        <p className="text-xs font-semibold line-clamp-2 text-gray-800 dark:text-gray-100">{listing.title}</p>
        <p className="text-xs font-bold text-primary mt-1">
          {listing.type === 'share'
            ? <span className="text-emerald-500">무료</span>
            : `${listing.price.toLocaleString()}원`
          }
        </p>
      </div>
    </Link>
  );
}

export default function Home() {
  const { user, isAuthenticated } = useAuthStore();
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('all');
  const [listingType, setListingType] = useState('all');
  const [showFilter, setShowFilter] = useState(false);
  const [sort, setSort] = useState('latest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showTeamOnly, setShowTeamOnly] = useState(false);
  const [dismissedBanners, setDismissedBanners] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('dismissedBanners') || '[]'); } catch { return []; }
  });

  const userTeamName = user?.teamName;

  const { data, isLoading } = useQuery({
    queryKey: ['listings', category, keyword, sort, minPrice, maxPrice, listingType, showTeamOnly],
    queryFn: () =>
      listingsApi.getAll({
        keyword: keyword || undefined,
        category: category === 'all' ? undefined : category,
        type: listingType === 'all' ? undefined : listingType,
        sort: sort === 'latest' ? undefined : sort,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        teamName: showTeamOnly && userTeamName ? userTeamName : undefined,
      }),
  });

  const { data: popularListings = [] } = useQuery({
    queryKey: ['popular-listings'],
    queryFn: listingsApi.getPopular,
    staleTime: 5 * 60 * 1000,
  });

  const { data: teamListings } = useQuery({
    queryKey: ['team-listings', userTeamName],
    queryFn: () => listingsApi.getAll({ teamName: userTeamName, limit: 6 }),
    enabled: isAuthenticated && !!userTeamName && !showTeamOnly,
    staleTime: 5 * 60 * 1000,
  });

  const { data: banners = [] } = useQuery({
    queryKey: ['banners'],
    queryFn: noticesApi.getBanners,
    staleTime: 5 * 60 * 1000,
  });

  const visibleBanners = banners.filter((b: any) => !dismissedBanners.includes(b.id));

  const dismissBanner = (id: string) => {
    const next = [...dismissedBanners, id];
    setDismissedBanners(next);
    localStorage.setItem('dismissedBanners', JSON.stringify(next));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setKeyword(searchInput);
  };

  const clearFilter = () => {
    setSort('latest');
    setMinPrice('');
    setMaxPrice('');
    setShowTeamOnly(false);
  };

  const hasFilter = sort !== 'latest' || minPrice || maxPrice || showTeamOnly;

  return (
    <div className="space-y-3">
      {/* 공지 배너 */}
      {visibleBanners.map((b: any) => (
        <div key={b.id} className="bg-primary text-white rounded-xl px-4 py-3 flex items-start gap-2">
          <div className="flex-1">
            <p className="font-semibold text-sm">{b.title}</p>
            <p className="text-xs text-red-100 mt-0.5 line-clamp-2">{b.content}</p>
          </div>
          <button onClick={() => dismissBanner(b.id)} className="shrink-0 mt-0.5">
            <X size={16} className="text-red-200" />
          </button>
        </div>
      ))}

      {/* 검색 + 필터 버튼 */}
      <div className="flex gap-2">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="input flex-1"
            placeholder="검색어를 입력하세요"
          />
          <button type="submit" className="btn-primary px-3">
            <Search size={18} />
          </button>
        </form>
        <button
          onClick={() => setShowFilter(!showFilter)}
          className={`px-3 rounded-xl border transition-colors ${
            hasFilter ? 'border-primary bg-primary-light text-primary' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
          }`}
        >
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {/* 필터 패널 */}
      {showFilter && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold dark:text-white">필터 / 정렬</p>
            {hasFilter && (
              <button onClick={clearFilter} className="text-xs text-primary">초기화</button>
            )}
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">정렬</p>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setSort(o.value)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    sort === o.value ? 'bg-primary text-white border-primary' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">가격 범위</p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="input text-sm py-2"
                placeholder="최소"
              />
              <span className="text-gray-400 shrink-0">~</span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="input text-sm py-2"
                placeholder="최대"
              />
              <span className="text-gray-500 dark:text-gray-400 text-sm shrink-0">원</span>
            </div>
          </div>
          {isAuthenticated && userTeamName && (
            <div
              className="flex items-center gap-2 cursor-pointer select-none"
              onClick={() => setShowTeamOnly(!showTeamOnly)}
            >
              <div className={`relative w-10 h-5 rounded-full shrink-0 transition-colors ${showTeamOnly ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'}`}>
                <span className={`absolute top-0.5 left-0 w-4 h-4 bg-white rounded-full shadow transition-transform ${showTeamOnly ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
              <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1">
                <Users size={13} />
                {userTeamName} 거래만 보기
              </span>
            </div>
          )}
        </div>
      )}

      {/* 거래 유형 탭 */}
      <div className="flex gap-2">
        {TYPE_TABS.map((t) => {
          const active = listingType === t.value;
          const isShare = t.value === 'share';
          return (
            <button
              key={t.value}
              onClick={() => setListingType(t.value)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all active:scale-95 ${
                active ? 'text-white' : 'bg-white dark:bg-gray-800 text-gray-400 dark:text-gray-500'
              }`}
              style={
                active
                  ? {
                      background: isShare
                        ? 'linear-gradient(135deg,#10B981 0%,#059669 100%)'
                        : 'linear-gradient(135deg,#EF4444 0%,#DC2626 100%)',
                      boxShadow: isShare
                        ? '0 4px 12px rgba(16,185,129,0.30)'
                        : '0 4px 12px rgba(239,68,68,0.30)',
                    }
                  : { boxShadow: '0 1px 6px rgba(0,0,0,0.08)' }
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 카테고리 탭 */}
      <CategoryTabs selected={category} onChange={setCategory} />

      {/* 인기 게시글 섹션 */}
      {!keyword && !hasFilter && listingType === 'all' && popularListings.length > 0 && (
        <div>
          <div
            className="rounded-2xl p-4 mb-3 text-white"
            style={{ background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)', boxShadow: '0 8px 24px rgba(239,68,68,0.25)' }}
          >
            <div className="flex items-center gap-2 mb-0.5">
              <TrendingUp size={14} />
              <span className="text-xs font-bold tracking-wide opacity-90">인기 게시글</span>
              <span className="text-[10px] opacity-70 ml-auto">최근 72시간</span>
            </div>
            <p className="text-sm font-semibold">지금 가장 핫한 거래 🔥</p>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
            {popularListings.map((listing: any) => (
              <PopularCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      )}

      {/* 우리 팀 거래 섹션 */}
      {!showTeamOnly && isAuthenticated && userTeamName && teamListings?.items?.length > 0 && !keyword && listingType === 'all' && (
        <div>
          <div className="flex items-center justify-between mb-2 px-0.5">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-primary" />
              <h2 className="text-sm font-bold dark:text-white">우리 팀 거래</h2>
            </div>
            <button
              onClick={() => { setShowTeamOnly(true); setShowFilter(true); }}
              className="text-xs font-semibold text-primary"
            >
              전체보기 →
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
            {teamListings.items.map((listing: Listing) => (
              <PopularCard key={listing.id} listing={listing as any} />
            ))}
          </div>
        </div>
      )}

      {/* 게시글 목록 */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-3 flex gap-3 animate-pulse">
              <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : data?.items?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📦</p>
          <p>게시글이 없습니다.</p>
          {(keyword || hasFilter) && (
            <button onClick={() => { setKeyword(''); setSearchInput(''); clearFilter(); }}
              className="text-primary text-sm mt-2">
              검색·필터 초기화
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items?.map((listing: any) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
