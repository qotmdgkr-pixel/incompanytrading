import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { reportsApi } from '../api/reports';
import { REPORT_REASONS } from '../types';

interface Props {
  targetType: 'listing' | 'message' | 'user';
  targetId: string;
  onClose: () => void;
}

export default function ReportModal({ targetType, targetId, onClose }: Props) {
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');

  const mutation = useMutation({
    mutationFn: () => reportsApi.create({ targetType, targetId, reason, detail: detail || undefined }),
    onSuccess: () => onClose(),
  });

  const reasons = REPORT_REASONS[targetType];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg dark:text-white">신고하기</h2>
          <button onClick={onClose}>
            <X size={20} className="text-gray-400 dark:text-gray-500" />
          </button>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3 dark:text-gray-200">신고 사유</p>
          <div className="space-y-2">
            {reasons.map((r) => (
              <label key={r} className="flex items-center gap-3 cursor-pointer p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <input
                  type="radio"
                  name="reason"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-primary w-4 h-4"
                />
                <span className="text-sm text-gray-700 dark:text-gray-200">{r}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2 dark:text-gray-200">상세 내용 <span className="text-gray-400 font-normal">(선택)</span></p>
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className="input h-20 resize-none"
            placeholder="신고 내용을 구체적으로 작성해주세요..."
            maxLength={300}
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 btn-outline dark:text-gray-300">취소</button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!reason || mutation.isPending}
            className="flex-1 btn-primary"
          >
            {mutation.isPending ? '신고 중...' : '신고하기'}
          </button>
        </div>

        {mutation.isSuccess && (
          <p className="text-green-500 text-sm text-center">신고가 접수되었습니다.</p>
        )}
        {mutation.isError && (
          <p className="text-red-500 text-sm text-center">
            {(mutation.error as any)?.response?.data?.message || '오류가 발생했습니다.'}
          </p>
        )}
      </div>
    </div>
  );
}
