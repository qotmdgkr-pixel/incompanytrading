import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { X, ImagePlus, MapPin, Plus } from 'lucide-react';
import { listingsApi } from '../api/listings';
import { savedLocationsApi } from '../api/savedLocations';
import { CATEGORY_LABELS } from '../types';
import { useAuthStore } from '../store/auth.store';

export default function CreateListing() {
  const { register, handleSubmit, setValue } = useForm<any>();
  const { isAuthenticated } = useAuthStore();
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [negotiate, setNegotiate] = useState(false);
  const [listingType, setListingType] = useState<'sale' | 'share'>('sale');
  const [location, setLocation] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const { data: savedLocations = [] } = useQuery({
    queryKey: ['saved-locations'],
    queryFn: savedLocationsApi.getAll,
    enabled: isAuthenticated,
  });

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files).slice(0, 10 - images.length);
    setImages((prev) => [...prev, ...newFiles]);
    newFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews((prev) => [...prev, e.target?.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeImage = (i: number) => {
    setImages((p) => p.filter((_, idx) => idx !== i));
    setPreviews((p) => p.filter((_, idx) => idx !== i));
  };

  const onSubmit = async (data: any) => {
    if (!data.title) { setError('제목을 입력하세요.'); return; }
    try {
      setLoading(true);
      setError('');
      const fd = new FormData();
      fd.append('title', data.title);
      if (data.description) fd.append('description', data.description);
      fd.append('type', listingType);
      fd.append('price', listingType === 'share' ? '0' : (data.price || '0'));
      fd.append('negotiatePrice', listingType === 'share' ? 'false' : String(negotiate));
      fd.append('category', data.category || 'etc');
      if (location) fd.append('location', location);
      images.forEach((f) => fd.append('images', f));
      const listing = await listingsApi.create(fd);
      navigate(`/listings/${listing.id}`);
    } catch (e: any) {
      setError(e.response?.data?.message || '등록에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <h1 className="text-lg font-bold dark:text-white">물건 등록</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Images */}
        <div className="card p-4">
          <p className="text-sm font-medium mb-3 dark:text-gray-300">사진 ({images.length}/10)</p>
          <div className="flex gap-2 flex-wrap">
            <button type="button" onClick={() => fileRef.current?.click()}
              className="w-20 h-20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-colors">
              <ImagePlus size={24} />
              <span className="text-xs mt-1">사진 추가</span>
            </button>
            {previews.map((src, i) => (
              <div key={i} className="relative w-20 h-20">
                <img src={src} className="w-full h-full object-cover rounded-lg" />
                {i === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 bg-primary/80 text-white text-[10px] text-center rounded-b-lg">
                    대표
                  </span>
                )}
                <button type="button" onClick={() => removeImage(i)}
                  className="absolute -top-1.5 -right-1.5 bg-gray-800 text-white rounded-full p-0.5">
                  <X size={12} />
                </button>
              </div>
            ))}
            <input ref={fileRef} type="file" multiple accept="image/*"
              className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </div>
        </div>

        <div className="card p-4 space-y-3">
          {/* 게시글 유형 */}
          <div>
            <label className="block text-sm font-medium mb-2 dark:text-gray-300">거래 유형</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setListingType('sale')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  listingType === 'sale'
                    ? 'bg-primary text-white border-primary'
                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                }`}
              >
                판매
              </button>
              <button
                type="button"
                onClick={() => { setListingType('share'); setNegotiate(false); }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  listingType === 'share'
                    ? 'bg-green-500 text-white border-green-500'
                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                }`}
              >
                나눔 (무료)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">제목 *</label>
            <input {...register('title')} className="input" placeholder="물건 이름을 입력하세요" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">카테고리</label>
            <select {...register('category')} className="input bg-white dark:bg-gray-700">
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          {listingType === 'sale' && (
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">가격</label>
              <div className="flex items-center gap-3">
                <input
                  {...register('price')}
                  type="number"
                  className="input flex-1"
                  placeholder="희망 가격"
                />
                <label className="flex items-center gap-1.5 text-sm whitespace-nowrap dark:text-gray-300">
                  <input type="checkbox" checked={negotiate} onChange={(e) => setNegotiate(e.target.checked)}
                    className="w-4 h-4 accent-primary" />
                  협의 가능
                </label>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">거래 장소</label>
            <div className="space-y-2">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input"
                placeholder="예: 본사 3층 카페 앞"
              />
              {savedLocations.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {savedLocations.map((loc: any) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setLocation(loc.name)}
                      className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full border transition-colors ${
                        location === loc.name
                          ? 'bg-primary text-white border-primary'
                          : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary'
                      }`}
                    >
                      <MapPin size={11} />
                      {loc.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">설명</label>
            <textarea {...register('description')} rows={4} className="input resize-none"
              placeholder="물건 상태, 구매 시기 등 상세 설명을 입력하세요" />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? '등록 중...' : '등록하기'}
          </button>
        </div>
      </form>
    </div>
  );
}
