import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { listingsApi } from '../api/listings';
import { CATEGORY_LABELS } from '../types';

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const { register, handleSubmit, reset } = useForm<any>();
  const [negotiate, setNegotiate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const { data: listing } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.getOne(id!),
    enabled: !!id,
  });

  useEffect(() => {
    if (listing) {
      reset({
        title: listing.title,
        description: listing.description,
        price: listing.price,
        category: listing.category,
        location: listing.location,
      });
      setNegotiate(listing.negotiatePrice);
    }
  }, [listing]);

  const onSubmit = async (data: any) => {
    try {
      setLoading(true);
      setError('');
      await listingsApi.update(id!, { ...data, negotiatePrice: negotiate, price: Number(data.price) });
      navigate(`/listings/${id}`);
    } catch (e: any) {
      setError(e.response?.data?.message || '수정에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <h1 className="text-lg font-bold">게시글 수정</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="card p-4 space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1">제목</label>
          <input {...register('title')} className="input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">카테고리</label>
          <select {...register('category')} className="input bg-white">
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">가격</label>
          <div className="flex items-center gap-3">
            <input {...register('price')} type="number" className="input flex-1" />
            <label className="flex items-center gap-1.5 text-sm whitespace-nowrap">
              <input type="checkbox" checked={negotiate} onChange={(e) => setNegotiate(e.target.checked)}
                className="w-4 h-4 accent-primary" />
              협의 가능
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">거래 장소</label>
          <input {...register('location')} className="input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">설명</label>
          <textarea {...register('description')} rows={4} className="input resize-none" />
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-outline flex-1">취소</button>
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? '수정 중...' : '수정하기'}
          </button>
        </div>
      </form>
    </div>
  );
}
