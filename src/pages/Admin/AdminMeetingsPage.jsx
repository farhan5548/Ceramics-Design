import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  deleteMeeting,
  hydrateMeetings,
  updateMeetingStatus,
} from '../../features/meetings/meetingsSlice';
import { showToast } from '../../features/ui/uiSlice';
import {
  useDeleteRemoteMeetingMutation,
  useGetMeetingsQuery,
  useUpdateMeetingStatusMutation,
} from '../../services/api';
import { formatTime12h } from '../../utils/time';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const STATUS_FILTERS = ['All', ...STATUS_OPTIONS];

const STATUS_STYLES = {
  Pending: 'bg-porcelain-light text-cobalt-ink border-slate-rim',
  Confirmed: 'bg-azure-glaze/15 text-azure-glaze-hover border-azure-glaze/40',
  Completed: 'bg-porcelain-light text-cobalt-ink border-slate-rim',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function AdminMeetingsPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');
  const statusFilter = STATUS_FILTERS.includes(initialStatus) ? initialStatus : 'All';

  const meetings = useSelector((state) => state.meetings.items);
  const products = useSelector((state) => state.products.items);
  const { data: remoteMeetings } = useGetMeetingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [updateRemoteStatus] = useUpdateMeetingStatusMutation();
  const [deleteRemoteMeeting] = useDeleteRemoteMeetingMutation();

  useEffect(() => {
    if (Array.isArray(remoteMeetings)) {
      dispatch(hydrateMeetings(remoteMeetings));
    }
  }, [remoteMeetings, dispatch]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const productCategoryMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.name) map.set(p.name.toLowerCase(), p.category || '');
    });
    return map;
  }, [products]);

  const categoryOptions = useMemo(() => {
    const set = new Set([
      'General Studio Consultation',
      'Glaze Samples & Finishes Review',
      'Custom Dining & Tableware Dimensions',
      'Bespoke Architectural & Interior Commissions',
      'Bulk, Cafe & Event Orders',
    ]);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    meetings.forEach((m) => {
      if (m.productInterest) {
        const mapped = productCategoryMap.get(m.productInterest.toLowerCase());
        set.add(mapped || m.productInterest);
      }
    });
    return ['All', ...Array.from(set)];
  }, [products, meetings, productCategoryMap]);

  const statusCounts = useMemo(() => {
    const counts = { All: meetings.length, Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 };
    meetings.forEach((m) => {
      if (counts[m.status] !== undefined) counts[m.status] += 1;
    });
    return counts;
  }, [meetings]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return meetings.filter((mtg) => {
      if (statusFilter !== 'All' && mtg.status !== statusFilter) return false;
      if (dateFilter && mtg.preferredDate !== dateFilter) return false;

      const interest = mtg.productInterest || 'General Consultation';
      const resolvedCategory = productCategoryMap.get(interest.toLowerCase()) || '';

      if (categoryFilter !== 'All') {
        const catLower = categoryFilter.toLowerCase();
        const matchesCategory =
          resolvedCategory.toLowerCase() === catLower || interest.toLowerCase() === catLower;
        if (!matchesCategory) return false;
      }

      if (!q) return true;
      return (
        (mtg.trackingId || mtg.id || '').toLowerCase().includes(q) ||
        (mtg.customerName || '').toLowerCase().includes(q) ||
        (mtg.email || '').toLowerCase().includes(q) ||
        (mtg.phone || '').toLowerCase().includes(q) ||
        interest.toLowerCase().includes(q) ||
        resolvedCategory.toLowerCase().includes(q) ||
        (mtg.preferredDate || '').toLowerCase().includes(q) ||
        (mtg.message || '').toLowerCase().includes(q)
      );
    });
  }, [meetings, statusFilter, dateFilter, categoryFilter, searchQuery, productCategoryMap]);

  const setStatusParam = (status) => {
    const next = new URLSearchParams(searchParams);
    if (status === 'All') {
      next.delete('status');
    } else {
      next.set('status', status);
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setStatusParam('All');
    setSearchQuery('');
    setCategoryFilter('All');
    setDateFilter('');
  };

  const hasActiveFilters =
    statusFilter !== 'All' || searchQuery !== '' || categoryFilter !== 'All' || dateFilter !== '';

  const handleStatusChange = async (id, status) => {
    try {
      await updateRemoteStatus({ id, status }).unwrap();
    } catch {
      // LocalStorage state still updates cleanly
    }
    dispatch(updateMeetingStatus({ id, status }));
    dispatch(showToast({ message: `Meeting marked as ${status}` }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="rounded-3xl border border-slate-rim bg-porcelain p-5 shadow-warm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
              Client Consultations
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-cobalt-ink sm:text-3xl">
              Meeting Requests
            </h1>
            <p className="mt-1 text-xs text-cobalt-ink-muted sm:text-sm">
              Review schedules, track status progression, and filter client appointments.
            </p>
          </div>
          <span className="rounded-full border border-slate-rim bg-porcelain-light px-4 py-1.5 text-xs font-semibold text-cobalt-ink">
            Showing {filteredMeetings.length} of {meetings.length}
          </span>
        </div>

        {/* Clickable Summary Status Metric Cards */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusParam(status)}
                className={`rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'border-azure-glaze bg-azure-glaze text-white shadow-sm'
                    : 'border-slate-rim/80 bg-porcelain-light text-cobalt-ink hover:border-azure-glaze'
                }`}
              >
                <span
                  className={`block text-[10px] font-semibold uppercase tracking-wider ${
                    active ? 'text-white/85' : 'text-cobalt-ink-muted'
                  }`}
                >
                  {status}
                </span>
                <span className="mt-0.5 block font-serif text-xl font-bold">
                  {statusCounts[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Category & Date Filters */}
        <div className="mt-4 grid gap-3 border-t border-slate-rim/60 pt-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, name, interest, email, or date..."
              className="input-box py-2.5 text-xs"
            />
          </div>
          <div className="lg:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="input-box py-2.5 text-xs"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Topics & Categories' : cat}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="input-box flex-1 py-2.5 text-xs"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 rounded-full border border-slate-rim bg-porcelain-light px-3.5 py-2 text-xs font-semibold text-azure-glaze transition hover:border-azure-glaze hover:bg-mist-wall"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredMeetings.map((mtg) => {
          const resolvedCat = productCategoryMap.get((mtg.productInterest || '').toLowerCase());
          return (
            <div
              key={mtg.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-rim bg-porcelain p-5 shadow-sm transition hover:border-azure-glaze/70 hover:shadow-warm sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg font-bold text-cobalt-ink sm:text-xl">
                    {mtg.customerName}
                  </h2>
                  <span className="rounded-full border border-slate-rim bg-porcelain-light px-2.5 py-0.5 font-mono text-[11px] font-bold text-azure-glaze">
                    {mtg.trackingId || mtg.id}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_STYLES[mtg.status] || 'border-slate-rim bg-porcelain-light text-cobalt-ink'
                    }`}
                  >
                    {mtg.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-cobalt-ink-soft">
                  <span className="font-semibold text-cobalt-ink">
                    {mtg.preferredDate}
                    {mtg.preferredTime ? ` · ${formatTime12h(mtg.preferredTime)}` : ''}
                  </span>
                  <span className="break-all text-cobalt-ink-muted">
                    {mtg.email} · {mtg.phone}
                  </span>
                </div>

                <p className="text-xs font-semibold text-azure-glaze">
                  Topic: {mtg.productInterest || 'General Studio Consultation'}
                  {resolvedCat ? ` (${resolvedCat})` : ''}
                </p>

                {mtg.message && (
                  <p className="break-words rounded-xl border-l-2 border-azure-glaze bg-porcelain-light px-3.5 py-2 text-xs leading-relaxed text-cobalt-ink-soft sm:text-sm">
                    “{mtg.message}”
                  </p>
                )}
              </div>

              <div className="flex w-full shrink-0 items-center justify-between gap-2.5 border-t border-slate-rim/60 pt-3 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
                <select
                  value={mtg.status}
                  onChange={(e) => handleStatusChange(mtg.id, e.target.value)}
                  className="flex-1 rounded-full border border-slate-rim bg-porcelain-light px-4 py-2 text-xs font-semibold text-cobalt-ink outline-none transition focus:border-azure-glaze sm:flex-initial"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteRemoteMeeting(mtg.id).unwrap();
                    } catch {
                      // LocalStorage updates regardless
                    }
                    dispatch(deleteMeeting(mtg.id));
                    dispatch(showToast({ message: 'Meeting request removed' }));
                  }}
                  className="rounded-full border border-red-200 bg-porcelain-light px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          );
        })}

        {filteredMeetings.length === 0 && (
          <div className="rounded-2xl border border-slate-rim bg-porcelain p-8 text-center text-sm text-cobalt-ink-muted">
            {meetings.length === 0
              ? 'No meeting requests submitted yet.'
              : 'No meeting requests match your current filters.'}
          </div>
        )}
      </div>
    </div>
  );
}
