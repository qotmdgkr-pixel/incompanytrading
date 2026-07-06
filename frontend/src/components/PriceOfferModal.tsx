import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Tag } from 'lucide-react';
import { offersApi } from '../api/offers';

interface Props {
  listingId: string;
  originalPrice: number;
  onClose: () => void;
}

export default function PriceOfferModal({ listingId, originalPrice, onClose }: Props) {
  const qc = useQueryClient();
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () => offersApi.create(listingId, Number(price), message || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['listing', listingId] });
      onClose();
    },
    onError: (e: any) => setError(e.response?.data?.message || '제안 실패'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(price);
    if (!n || n <= 0) { setError('올바른 가격을 입력하세요.'); return; }
    setError('');
    mutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white dark:bg-gray-800 rounded-t-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base dark:text-white">가격 제안하기</h3>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 flex items-center gap-2">
          <Tag size={14} className="text-gray-400 shrink-0" />
          <p className="text-sm text-gray-500 dark:text-gray-300">
            현재 가격: <span className="font-bold text-gray-900 dark:text-white">{originalPrice.toLocaleString()}원</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">제안 가격 *</label>
            <div className="relative">
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="input pr-8"
                placeholder="제안할 가격"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">원</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">메시지 (선택)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              className="input resize-none"
              placeholder="제안 이유나 조건을 입력하세요"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
            {mutation.isPending ? '제안 중...' : '가격 제안하기'}
          </button>
        </form>
      </div>
    </div>
  );
}
