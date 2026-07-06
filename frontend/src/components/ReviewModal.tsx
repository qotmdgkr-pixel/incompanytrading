import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, X } from 'lucide-react';
import { reviewsApi } from '../api/reviews';
import { REVIEW_TAGS } from '../types';

interface Props {
  listingId: string;
  onClose: () => void;
}

export default function ReviewModal({ listingId, onClose }: Props) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  const mutation = useMutation({
    mutationFn: () => reviewsApi.create({ listingId, rating, tags: selectedTags, comment: comment || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['listing', listingId] });
      qc.invalidateQueries({ queryKey: ['my-reviews'] });
      onClose();
    },
  });

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg dark:text-white">거래 후기 작성</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400 dark:text-gray-500" /></button>
        </div>

        {/* 별점 */}
        <div>
          <p className="text-sm font-medium mb-2 dark:text-gray-200">거래는 어땠나요?</p>
          <div className="flex gap-1 justify-center">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onMouseEnter={() => setHoverRating(s)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(s)}
              >
                <Star
                  size={36}
                  className={`transition-colors ${(hoverRating || rating) >= s ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-1">
              {['', '별로였어요', '아쉬워요', '괜찮아요', '좋았어요', '최고였어요'][rating]}
            </p>
          )}
        </div>

        {/* 태그 */}
        <div>
          <p className="text-sm font-medium mb-2 dark:text-gray-200">어떤 점이 좋았나요? (복수 선택)</p>
          <div className="flex flex-wrap gap-2">
            {REVIEW_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  selectedTags.includes(tag)
                    ? 'bg-primary text-white border-primary'
                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* 코멘트 */}
        <div>
          <p className="text-sm font-medium mb-2 dark:text-gray-200">한마디 더 <span className="text-gray-400 font-normal">(선택)</span></p>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="input w-full h-20 resize-none"
            placeholder="거래 후기를 남겨주세요..."
            maxLength={200}
          />
        </div>

        <button
          onClick={() => mutation.mutate()}
          disabled={rating === 0 || mutation.isPending}
          className="btn-primary w-full"
        >
          {mutation.isPending ? '제출 중...' : '후기 남기기'}
        </button>
        {mutation.isError && (
          <p className="text-red-500 text-sm text-center">
            {(mutation.error as any)?.response?.data?.message || '오류가 발생했습니다.'}
          </p>
        )}
      </div>
    </div>
  );
}
