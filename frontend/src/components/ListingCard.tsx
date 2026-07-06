import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Listing, CATEGORY_LABELS } from '../types';
import StatusBadge from './StatusBadge';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function getImageUrl(url: string) {
  return url.startsWith('http') ? url : `${API_URL}${url}`;
}

export default function ListingCard({ listing }: { listing: Listing }) {
  const repImage = listing.images?.find((i) => i.isRepresentative) || listing.images?.[0];
  const teamInfo = [
    listing.user?.divisionName ?? listing.user?.division?.name,
    listing.user?.teamName ?? listing.user?.team?.name,
  ].filter(Boolean).join(' · ');

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="card flex gap-3.5 p-3.5 transition-all hover:scale-[1.01] active:scale-[0.99]"
      style={{ transition: 'transform 0.15s ease, box-shadow 0.15s ease' }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 6px 24px rgba(239,68,68,0.12)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 16px rgba(0,0,0,0.06)'; }}
    >
      {/* Thumbnail */}
      <div className="w-24 h-24 rounded-xl overflow-hidden bg-red-50 dark:bg-gray-700 shrink-0 relative">
        {repImage ? (
          <img src={getImageUrl(repImage.url)} alt={listing.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
        )}
        {listing.type === 'share' && (
          <div className="absolute inset-0 flex items-end justify-center pb-1.5">
            <span className="text-[9px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-bold">나눔</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        {/* Top row */}
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-gray-900 dark:text-gray-100 flex-1">
              {listing.title}
            </h3>
            <StatusBadge status={listing.status} />
          </div>
          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
            {CATEGORY_LABELS[listing.category]}
            {listing.location ? ` · ${listing.location}` : ''}
          </p>
          {teamInfo && (
            <p className="text-[11px] mt-0.5 font-medium text-red-400 dark:text-red-500">{teamInfo}</p>
          )}
        </div>

        {/* Bottom row */}
        <div className="flex items-center justify-between mt-1.5">
          <span className="font-bold text-[15px] text-primary flex items-center gap-1.5">
            {listing.type === 'share'
              ? <span className="text-emerald-500">무료 나눔</span>
              : `${listing.price.toLocaleString()}원`
            }
            {listing.type !== 'share' && listing.negotiatePrice && (
              <span className="text-[10px] font-semibold text-red-400 border border-red-200 dark:border-red-800 px-1.5 py-0.5 rounded-full">협의가능</span>
            )}
          </span>
          <div className="flex items-center gap-2.5 text-[11px] text-gray-400">
            <span className="flex items-center gap-0.5">
              <Heart
                size={11}
                className={listing.isFavorited ? 'fill-red-400 text-red-400' : 'text-gray-300'}
              />
              {listing.favoriteCount ?? 0}
            </span>
            <span>{formatDistanceToNow(new Date(listing.updatedAt || listing.createdAt), { addSuffix: true, locale: ko })}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
