import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Shield, Search, Trash2, CheckCircle, XCircle, BarChart2, Users, Package, AlertTriangle, Plus, Edit, Megaphone } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { adminApi } from '../api/admin';
import { noticesApi } from '../api/notices';
import { toLocaleDateKST } from '../utils/dateUtils';
import { useAuthStore } from '../store/auth.store';
import Avatar from '../components/Avatar';
import { CATEGORY_LABELS } from '../types';

const TABS = ['통계', '사용자', '게시글', '신고', '공지'] as const;

const PIE_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#6B7280'];

export default function Admin() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<typeof TABS[number]>('통계');
  const [keyword, setKeyword] = useState('');

  if (!user?.isAdmin) {
    navigate('/');
    return null;
  }

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center gap-3">
        <Shield size={22} className="text-red-500" />
        <h1 className="font-bold text-lg dark:text-white">관리자 패널</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === t ? 'text-primary border-b-2 border-primary' : 'text-gray-500 dark:text-gray-400'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* Search */}
      {(tab === '사용자' || tab === '게시글') && (
        <div className="flex gap-2">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="input flex-1 text-sm"
            placeholder={tab === '사용자' ? '이름, 이메일 검색...' : '게시글 제목 검색...'}
          />
          <button className="btn-primary px-3"><Search size={16} /></button>
        </div>
      )}

      {tab === '통계' && <AdminStats />}
      {tab === '사용자' && <AdminUsers keyword={keyword} qc={qc} />}
      {tab === '게시글' && <AdminListings keyword={keyword} qc={qc} />}
      {tab === '신고' && <AdminReports qc={qc} />}
      {tab === '공지' && <AdminNotices qc={qc} />}
    </div>
  );
}

function AdminStats() {
  const { data: overview } = useQuery({
    queryKey: ['admin-stats-overview'],
    queryFn: adminApi.getStatsOverview,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-stats-categories'],
    queryFn: adminApi.getStatsCategories,
  });

  const { data: daily = [] } = useQuery({
    queryKey: ['admin-stats-daily'],
    queryFn: adminApi.getStatsDaily,
  });

  const catData = categories.map((c: any) => ({
    name: CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] || c.category,
    value: Number(c.count),
  }));

  const dailyData = daily.map((d: any) => ({
    date: d.date?.slice(5),
    신규게시글: Number(d.newListings || 0),
    거래완료: Number(d.completedTrades || 0),
  }));

  const handleExportCSV = () => {
    const rows = [
      ['날짜', '신규게시글', '거래완료'],
      ...dailyData.map((d) => [d.date, d.신규게시글, d.거래완료]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stats_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-blue-500">
            <Users size={16} />
            <span className="text-xs font-medium">전체 회원</span>
          </div>
          <p className="text-2xl font-bold dark:text-white">{overview?.totalUsers?.toLocaleString() ?? '-'}</p>
        </div>
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-green-500">
            <Package size={16} />
            <span className="text-xs font-medium">판매중 게시글</span>
          </div>
          <p className="text-2xl font-bold dark:text-white">{overview?.activeListings?.toLocaleString() ?? '-'}</p>
        </div>
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-purple-500">
            <BarChart2 size={16} />
            <span className="text-xs font-medium">누적 거래완료</span>
          </div>
          <p className="text-2xl font-bold dark:text-white">{overview?.completedTrades?.toLocaleString() ?? '-'}</p>
        </div>
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-red-500">
            <AlertTriangle size={16} />
            <span className="text-xs font-medium">미처리 신고</span>
          </div>
          <p className="text-2xl font-bold dark:text-white">{overview?.pendingReports?.toLocaleString() ?? '-'}</p>
        </div>
      </div>

      {/* Daily chart */}
      {dailyData.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold dark:text-white">일별 현황 (최근 30일)</p>
            <button onClick={handleExportCSV} className="text-xs text-primary border border-primary px-2.5 py-1 rounded-lg">
              CSV 내보내기
            </button>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="신규게시글" fill="#2563EB" radius={[2, 2, 0, 0]} />
                <Bar dataKey="거래완료" fill="#10B981" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Category pie */}
      {catData.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3 dark:text-white">카테고리별 게시글</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={catData}
                  cx="50%"
                  cy="45%"
                  outerRadius={70}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                  fontSize={10}
                >
                  {catData.map((_: any, index: number) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminUsers({ keyword, qc }: { keyword: string; qc: any }) {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users', keyword],
    queryFn: () => adminApi.getUsers(keyword || undefined),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.updateUserStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const adminMutation = useMutation({
    mutationFn: ({ id, isAdmin }: { id: string; isAdmin: boolean }) => adminApi.toggleAdmin(id, isAdmin),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  if (isLoading) return <div className="text-center py-8 text-gray-400">불러오는 중...</div>;

  return (
    <div className="space-y-2">
      {users.map((u: any) => (
        <div key={u.id} className="card p-4">
          <div className="flex items-center gap-3">
            <Avatar user={u} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm truncate dark:text-white">{u.nickname || u.name}</p>
                {u.isAdmin && <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded">관리자</span>}
              </div>
              <p className="text-xs text-gray-400 truncate">{u.email}</p>
              <p className="text-xs text-gray-400">
                {[u.divisionName, u.teamName, u.roleName].filter(Boolean).join(' · ')}
              </p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full ${
              u.status === 'active' ? 'bg-green-100 text-green-700' :
              u.status === 'suspended' ? 'bg-yellow-100 text-yellow-700' :
              'bg-red-100 text-red-700'
            }`}>
              {u.status === 'active' ? '활성' : u.status === 'suspended' ? '정지' : '탈퇴'}
            </span>
          </div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {u.status !== 'suspended' && (
              <button onClick={() => statusMutation.mutate({ id: u.id, status: 'suspended' })}
                className="text-xs border border-yellow-300 text-yellow-700 px-2.5 py-1 rounded-lg hover:bg-yellow-50">
                계정 정지
              </button>
            )}
            {u.status === 'suspended' && (
              <button onClick={() => statusMutation.mutate({ id: u.id, status: 'active' })}
                className="text-xs border border-green-300 text-green-700 px-2.5 py-1 rounded-lg hover:bg-green-50">
                정지 해제
              </button>
            )}
            <button onClick={() => adminMutation.mutate({ id: u.id, isAdmin: !u.isAdmin })}
              className="text-xs border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 px-2.5 py-1 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
              {u.isAdmin ? '관리자 해제' : '관리자 지정'}
            </button>
          </div>
        </div>
      ))}
      {users.length === 0 && <div className="text-center py-8 text-gray-400">사용자가 없습니다.</div>}
    </div>
  );
}

function AdminListings({ keyword, qc }: { keyword: string; qc: any }) {
  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['admin-listings', keyword],
    queryFn: () => adminApi.getListings(keyword || undefined),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteListing(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-listings'] }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.updateListingStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-listings'] }),
  });

  if (isLoading) return <div className="text-center py-8 text-gray-400">불러오는 중...</div>;

  return (
    <div className="space-y-2">
      {listings.map((l: any) => (
        <div key={l.id} className="card p-4">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate dark:text-white">{l.title}</p>
              <p className="text-xs text-gray-400">{l.user?.name} · {l.type === 'share' ? '무료 나눔' : `${l.price?.toLocaleString()}원`}</p>
              <div className="flex gap-2 mt-1">
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  l.status === 'sale' ? 'bg-blue-100 text-blue-700' :
                  l.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                  l.status === 'hidden' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {l.status === 'sale' ? '판매중' : l.status === 'reserved' ? '예약중' : l.status === 'completed' ? '거래완료' : '숨김'}
                </span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              {l.status !== 'hidden' && (
                <button onClick={() => statusMutation.mutate({ id: l.id, status: 'hidden' })}
                  className="text-xs border border-orange-300 text-orange-700 px-2 py-1 rounded hover:bg-orange-50">
                  숨김
                </button>
              )}
              {l.status === 'hidden' && (
                <button onClick={() => statusMutation.mutate({ id: l.id, status: 'sale' })}
                  className="text-xs border border-green-300 text-green-700 px-2 py-1 rounded hover:bg-green-50">
                  복구
                </button>
              )}
              <button onClick={() => { if (confirm('삭제하시겠습니까?')) deleteMutation.mutate(l.id); }}
                className="text-red-400 hover:text-red-600 p-1">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      ))}
      {listings.length === 0 && <div className="text-center py-8 text-gray-400">게시글이 없습니다.</div>}
    </div>
  );
}

function AdminNotices({ qc }: { qc: any }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '', isBanner: false, publishedFrom: '', publishedUntil: '' });

  const { data: notices = [], isLoading } = useQuery({
    queryKey: ['admin-notices'],
    queryFn: noticesApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: () => noticesApi.create({ ...form, isBanner: form.isBanner }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notices'] }); qc.invalidateQueries({ queryKey: ['banners'] }); resetForm(); },
  });

  const updateMutation = useMutation({
    mutationFn: () => noticesApi.update(editingId!, { ...form, isBanner: form.isBanner }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notices'] }); qc.invalidateQueries({ queryKey: ['banners'] }); resetForm(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => noticesApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notices'] }); qc.invalidateQueries({ queryKey: ['banners'] }); },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ title: '', content: '', isBanner: false, publishedFrom: '', publishedUntil: '' });
  };

  const startEdit = (n: any) => {
    setEditingId(n.id);
    setForm({
      title: n.title,
      content: n.content,
      isBanner: n.isBanner,
      publishedFrom: n.publishedFrom ? n.publishedFrom.slice(0, 16) : '',
      publishedUntil: n.publishedUntil ? n.publishedUntil.slice(0, 16) : '',
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    editingId ? updateMutation.mutate() : createMutation.mutate();
  };

  return (
    <div className="space-y-3">
      <button
        onClick={() => { resetForm(); setShowForm(true); }}
        className="flex items-center gap-2 btn-primary text-sm"
      >
        <Plus size={16} /> 공지 작성
      </button>

      {showForm && (
        <div className="card p-4 space-y-3">
          <p className="text-sm font-semibold dark:text-white">{editingId ? '공지 수정' : '새 공지 작성'}</p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input text-sm"
              placeholder="제목 *"
              required
            />
            <textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              rows={4}
              className="input resize-none text-sm"
              placeholder="내용"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isBanner}
                onChange={(e) => setForm((f) => ({ ...f, isBanner: e.target.checked }))}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm dark:text-gray-300">홈 배너로 노출</span>
            </label>
            {form.isBanner && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">노출 시작일</label>
                  <input
                    type="datetime-local"
                    value={form.publishedFrom}
                    onChange={(e) => setForm((f) => ({ ...f, publishedFrom: e.target.value }))}
                    className="input text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">노출 종료일</label>
                  <input
                    type="datetime-local"
                    value={form.publishedUntil}
                    onChange={(e) => setForm((f) => ({ ...f, publishedUntil: e.target.value }))}
                    className="input text-xs"
                  />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary flex-1 text-sm">
                {editingId ? '수정' : '등록'}
              </button>
              <button type="button" onClick={resetForm} className="btn-outline flex-1 text-sm">취소</button>
            </div>
          </form>
        </div>
      )}

      {isLoading && <div className="text-center py-8 text-gray-400">불러오는 중...</div>}

      <div className="space-y-2">
        {notices.map((n: any) => (
          <div key={n.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {n.isBanner && (
                    <span className="flex items-center gap-1 text-[10px] bg-primary text-white px-1.5 py-0.5 rounded-full">
                      <Megaphone size={9} /> 배너
                    </span>
                  )}
                  <p className="font-medium text-sm dark:text-white truncate">{n.title}</p>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{n.content}</p>
                <p className="text-xs text-gray-400 mt-1">{toLocaleDateKST(n.createdAt)}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => startEdit(n)} className="p-1.5 text-gray-400 hover:text-primary">
                  <Edit size={15} />
                </button>
                <button onClick={() => { if (confirm('삭제할까요?')) deleteMutation.mutate(n.id); }}
                  className="p-1.5 text-gray-400 hover:text-red-500">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {!isLoading && notices.length === 0 && (
          <div className="text-center py-8 text-gray-400">공지사항이 없습니다.</div>
        )}
      </div>
    </div>
  );
}

function AdminReports({ qc }: { qc: any }) {
  const [statusFilter, setStatusFilter] = useState('pending');

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['admin-reports', statusFilter],
    queryFn: () => adminApi.getReports(statusFilter),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      adminApi.resolveReport(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reports'] }),
  });

  const TARGET_TYPE_LABELS: Record<string, string> = {
    listing: '게시글',
    message: '메시지',
    user: '사용자',
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              statusFilter === s ? 'bg-primary text-white border-primary' : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'
            }`}>
            {s === 'pending' ? '대기' : s === 'approved' ? '처리됨' : '거부됨'}
          </button>
        ))}
      </div>

      {isLoading && <div className="text-center py-8 text-gray-400">불러오는 중...</div>}

      {reports.map((r: any) => (
        <div key={r.id} className="card p-4 space-y-2">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                {TARGET_TYPE_LABELS[r.targetType] || r.targetType}
              </span>
              <p className="font-medium text-sm mt-1 dark:text-white">{r.reason}</p>
              {r.detail && <p className="text-xs text-gray-500 dark:text-gray-400">{r.detail}</p>}
              <p className="text-xs text-gray-400 mt-1">신고자: {r.reporter?.name || r.reporterId}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${
              r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
              r.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {r.status === 'pending' ? '대기' : r.status === 'approved' ? '처리됨' : '거부됨'}
            </span>
          </div>
          {r.status === 'pending' && (
            <div className="flex gap-2">
              <button onClick={() => resolveMutation.mutate({ id: r.id, status: 'approved' })}
                className="flex items-center gap-1 text-xs border border-green-300 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-50">
                <CheckCircle size={12} /> 처리 완료
              </button>
              <button onClick={() => resolveMutation.mutate({ id: r.id, status: 'rejected' })}
                className="flex items-center gap-1 text-xs border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                <XCircle size={12} /> 신고 거부
              </button>
            </div>
          )}
        </div>
      ))}
      {!isLoading && reports.length === 0 && (
        <div className="text-center py-8 text-gray-400">신고 내역이 없습니다.</div>
      )}
    </div>
  );
}
