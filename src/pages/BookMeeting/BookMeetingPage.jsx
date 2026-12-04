import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { addMeeting, hydrateMeetings } from '../../features/meetings/meetingsSlice';
import { showToast } from '../../features/ui/uiSlice';
import {
  useGetMeetingsQuery,
  useLazyTrackMeetingQuery,
  useSubmitMeetingMutation,
} from '../../services/api';

function getTodayLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentLocalTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function formatTime12h(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return timeStr || '';
  const [hRaw, m] = timeStr.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

function generateLocalTrackingId(existingMeetings = []) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(
    existingMeetings.map((m) => String(m.trackingId || m.id || '').toUpperCase())
  );
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = 'MTG-';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!taken.has(code)) return code;
  }
  return `MTG-${Date.now().toString(36).toUpperCase()}`;
}

const TRACK_STEPS = ['Pending', 'Confirmed', 'Completed'];

const STATUS_BADGE_CLASSES = {
  Pending: 'border-slate-rim bg-porcelain-light text-cobalt-ink',
  Confirmed: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  Completed: 'border-azure-glaze/40 bg-azure-glaze/15 text-azure-glaze-hover',
  Cancelled: 'border-red-200 bg-red-50 text-red-700',
};

export default function BookMeetingPage() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const preselectedProduct = searchParams.get('product') || '';
  const initialTrackParam = searchParams.get('track') || '';
  const todayStr = getTodayLocalDateString();

  const products = useSelector((state) => state.products.items);
  const meetings = useSelector((state) => state.meetings.items);
  const { data: remoteMeetings, refetch: refetchMeetings } = useGetMeetingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [submitMeeting, { isLoading }] = useSubmitMeetingMutation();
  const [triggerTrackMeeting, { isFetching: isTracking }] = useLazyTrackMeetingQuery();

  useEffect(() => {
    if (Array.isArray(remoteMeetings)) {
      dispatch(hydrateMeetings(remoteMeetings));
    }
  }, [remoteMeetings, dispatch]);

  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    preferredDate: '',
    preferredTime: '',
    productInterest: preselectedProduct || 'General Consultation',
    message: '',
  });
  const [dateError, setDateError] = useState('');
  const [timeError, setTimeError] = useState('');
  const [activeConflict, setActiveConflict] = useState(null);
  const [confirmedRecord, setConfirmedRecord] = useState(null);

  const [trackInput, setTrackInput] = useState(initialTrackParam);
  const [trackedResult, setTrackedResult] = useState(() => {
    const clean = initialTrackParam.trim().toUpperCase();
    if (!clean) return null;
    return (
      meetings.find(
        (m) =>
          String(m.id || '').trim().toUpperCase() === clean ||
          String(m.trackingId || '').trim().toUpperCase() === clean
      ) || null
    );
  });
  const [trackError, setTrackError] = useState('');

  const slotConflictMeeting = useMemo(() => {
    if (!form.preferredDate || !form.preferredTime) return null;
    return (
      meetings.find(
        (m) =>
          m.status !== 'Cancelled' &&
          m.status !== 'Completed' &&
          m.preferredDate === form.preferredDate &&
          m.preferredTime === form.preferredTime
      ) || null
    );
  }, [meetings, form.preferredDate, form.preferredTime]);

  const matchingActiveMeeting = useMemo(() => {
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(form.phone);
    if (!cleanEmail || cleanPhone.length < 6) return null;

    return (
      meetings.find((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        const mEmail = String(m.email || '').trim().toLowerCase();
        const mPhone = normalizePhone(m.phone);
        const emailMatch = Boolean(mEmail && mEmail === cleanEmail);
        const phoneMatch = Boolean(mPhone && mPhone === cleanPhone);
        return emailMatch && phoneMatch;
      }) || null
    );
  }, [meetings, form.email, form.phone]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    if (field === 'preferredDate') {
      setDateError('');
      setTimeError('');
    }
    if (field === 'preferredTime') {
      setTimeError('');
    }
    if (field === 'email' || field === 'phone') {
      setActiveConflict(null);
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearForm = () => {
    setForm({
      customerName: '',
      email: '',
      phone: '',
      preferredDate: '',
      preferredTime: '',
      productInterest: 'General Consultation',
      message: '',
    });
    setDateError('');
    setTimeError('');
    setActiveConflict(null);
    dispatch(showToast({ message: 'Meeting form cleared' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setDateError('');
    setTimeError('');
    setActiveConflict(null);

    const minDate = getTodayLocalDateString();
    const nowTime = getCurrentLocalTimeString();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.preferredDate) || form.preferredDate < minDate) {
      const msg = 'Past dates are not allowed. Please select today or an upcoming date.';
      setDateError(msg);
      dispatch(showToast({ type: 'error', message: msg }));
      return;
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.preferredTime)) {
      const msg = 'Please choose a preferred meeting time.';
      setTimeError(msg);
      dispatch(showToast({ type: 'error', message: msg }));
      return;
    }

    if (form.preferredDate === minDate && form.preferredTime < nowTime) {
      const msg = 'Selected time has already passed for today. Please choose an upcoming time.';
      setTimeError(msg);
      dispatch(showToast({ type: 'error', message: msg }));
      return;
    }

    if (slotConflictMeeting) {
      const msg = `The slot ${form.preferredDate} at ${formatTime12h(form.preferredTime)} is already booked. Please choose a different time or date.`;
      setTimeError(msg);
      dispatch(showToast({ type: 'error', message: msg }));
      return;
    }

    if (matchingActiveMeeting) {
      setActiveConflict(matchingActiveMeeting);
      const isConfirmed = matchingActiveMeeting.status === 'Confirmed';
      dispatch(
        showToast({
          type: 'error',
          message: isConfirmed
            ? 'Your meeting is already confirmed with these credentials.'
            : 'A meeting request with these credentials is already pending.',
        })
      );
      return;
    }

    let savedFromServer = null;

    // 1. Send request to Node.js backend via RTK Query
    try {
      const response = await submitMeeting(form).unwrap();
      savedFromServer = response?.data;
    } catch (err) {
      if (err?.status === 409) {
        if (err?.data?.code === 'SLOT_BOOKED') {
          const msg =
            err?.data?.error ||
            'This date and time slot is already booked. Please select another time.';
          setTimeError(msg);
          dispatch(showToast({ type: 'error', message: msg }));
          refetchMeetings();
          return;
        }
        const serverExisting = err?.data?.existing || {
          status: err?.data?.code === 'MEETING_CONFIRMED' ? 'Confirmed' : 'Pending',
          preferredDate: form.preferredDate,
          preferredTime: form.preferredTime,
          email: form.email,
          phone: form.phone,
        };
        setActiveConflict(serverExisting);
        dispatch(
          showToast({
            type: 'error',
            message: err?.data?.error || 'An active meeting already exists for these credentials.',
          })
        );
        return;
      }

      if (err?.status === 400) {
        const msg =
          (Array.isArray(err?.data?.errors) && err.data.errors[0]) ||
          err?.data?.error ||
          'Please check your meeting details and try again.';
        dispatch(showToast({ type: 'error', message: msg }));
        return;
      }
      // Save locally if the backend server is offline
    }

    // 2. Save in Redux + Browser LocalStorage so Admin Meetings shows it immediately
    const fallbackId = generateLocalTrackingId(meetings);
    const record = savedFromServer || {
      id: fallbackId,
      trackingId: fallbackId,
      ...form,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    dispatch(addMeeting(record));
    setConfirmedRecord(record);
    setTrackInput(record.trackingId || record.id);
    setTrackedResult(record);
    setTrackError('');
    dispatch(showToast({ message: `Meeting booked! Tracking ID: ${record.trackingId || record.id}` }));
    setForm({
      customerName: '',
      email: '',
      phone: '',
      preferredDate: '',
      preferredTime: '',
      productInterest: 'General Consultation',
      message: '',
    });
  };

  const handleTrackSubmit = async (e, overrideId) => {
    if (e) e.preventDefault();
    const clean = String(overrideId ?? trackInput).trim().toUpperCase();
    setTrackError('');

    if (!clean) {
      setTrackedResult(null);
      setTrackError('Please enter your Meeting Tracking ID (e.g. MTG-7K3P9A).');
      return;
    }

    let remoteMatch = null;
    try {
      remoteMatch = await triggerTrackMeeting(clean).unwrap();
    } catch {
      // Fallback to local Redux/LocalStorage state if offline or not synced
    }

    const localMatch =
      meetings.find(
        (m) =>
          String(m.id || '').trim().toUpperCase() === clean ||
          String(m.trackingId || '').trim().toUpperCase() === clean
      ) || null;

    const found = remoteMatch || localMatch;
    if (!found) {
      setTrackedResult(null);
      setTrackError(`No meeting found with Tracking ID "${clean}". Please check the ID and try again.`);
      return;
    }

    setTrackedResult(found);
  };

  const handleCopyTrackingId = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      dispatch(showToast({ message: `Copied Tracking ID: ${code}` }));
    } catch {
      dispatch(showToast({ message: `Tracking ID: ${code}` }));
    }
  };

  const displayConflict = activeConflict || matchingActiveMeeting;
  const conflictIsConfirmed = displayConflict?.status === 'Confirmed';

  const liveTrackedResult = useMemo(() => {
    if (!trackedResult) return null;
    const matchId = String(trackedResult.trackingId || trackedResult.id || '').toUpperCase();
    return (
      meetings.find(
        (m) =>
          String(m.id || '').trim().toUpperCase() === matchId ||
          String(m.trackingId || '').trim().toUpperCase() === matchId
      ) || trackedResult
    );
  }, [trackedResult, meetings]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
          Private Consultation
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-cobalt-ink sm:text-5xl">
          Book a Studio or Virtual Meeting
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-cobalt-ink-muted sm:text-base">
          Reserve time with our ceramic specialists to review glaze samples, explore custom
          dining dimensions, or discuss architectural commissions.
        </p>
      </div>

      {/* Track Your Meeting Card */}
      <section className="mt-8 rounded-3xl border border-slate-rim bg-porcelain p-5 shadow-warm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-azure-glaze">
              Track Your Meeting
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-semibold text-cobalt-ink sm:text-2xl">
              Check Meeting Status by Tracking ID
            </h2>
          </div>

          <form
            onSubmit={handleTrackSubmit}
            className="flex w-full flex-col gap-2 sm:flex-row md:w-auto md:min-w-[360px]"
          >
            <input
              type="text"
              value={trackInput}
              onChange={(e) => {
                setTrackInput(e.target.value);
                setTrackError('');
              }}
              placeholder="Enter ID (e.g. MTG-7K3P9A)"
              className="input-box flex-1 py-2.5 text-sm uppercase tracking-wider"
            />
            <button
              type="submit"
              disabled={isTracking}
              className="shrink-0 rounded-full bg-azure-glaze px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-azure-glaze-hover disabled:opacity-60"
            >
              {isTracking ? 'Checking...' : 'Track Meeting'}
            </button>
          </form>
        </div>

        {trackError && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {trackError}
          </div>
        )}

        {liveTrackedResult && (
          <div className="mt-5 rounded-2xl border border-slate-rim bg-porcelain-light p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-rim/70 pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-slate-rim bg-porcelain px-3 py-1 font-mono text-xs font-bold tracking-wider text-cobalt-ink">
                  {liveTrackedResult.trackingId || liveTrackedResult.id}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    STATUS_BADGE_CLASSES[liveTrackedResult.status] ||
                    'border-slate-rim bg-porcelain text-cobalt-ink'
                  }`}
                >
                  {liveTrackedResult.status}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTrackedResult(null);
                  setTrackInput('');
                  setTrackError('');
                }}
                className="text-xs font-medium text-cobalt-ink-muted hover:text-cobalt-ink"
              >
                Clear
              </button>
            </div>

            {liveTrackedResult.status === 'Cancelled' ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                This meeting request was cancelled. You can submit a new booking below anytime.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                {TRACK_STEPS.map((step, idx) => {
                  const currentIdx = Math.max(0, TRACK_STEPS.indexOf(liveTrackedResult.status));
                  const reached = idx <= currentIdx;
                  return (
                    <div
                      key={step}
                      className={`rounded-xl border px-3 py-2.5 text-center transition ${
                        reached
                          ? 'border-azure-glaze bg-porcelain text-cobalt-ink'
                          : 'border-slate-rim/60 bg-porcelain-light text-cobalt-ink-muted opacity-70'
                      }`}
                    >
                      <div
                        className={`mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          reached
                            ? 'bg-azure-glaze text-white'
                            : 'border border-slate-rim bg-porcelain text-cobalt-ink-muted'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <p className="text-[11px] font-semibold sm:text-xs">{step}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 md:grid-cols-4">
              <div className="rounded-xl border border-slate-rim/60 bg-porcelain px-3 py-2.5">
                <dt className="text-cobalt-ink-muted">Customer</dt>
                <dd className="mt-0.5 font-semibold text-cobalt-ink">
                  {liveTrackedResult.customerName}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-rim/60 bg-porcelain px-3 py-2.5">
                <dt className="text-cobalt-ink-muted">Date &amp; Time</dt>
                <dd className="mt-0.5 font-semibold text-cobalt-ink">
                  {liveTrackedResult.preferredDate}
                  {liveTrackedResult.preferredTime
                    ? ` · ${formatTime12h(liveTrackedResult.preferredTime)}`
                    : ''}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-rim/60 bg-porcelain px-3 py-2.5">
                <dt className="text-cobalt-ink-muted">Interest</dt>
                <dd className="mt-0.5 font-semibold text-cobalt-ink">
                  {liveTrackedResult.productInterest || 'General Consultation'}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-rim/60 bg-porcelain px-3 py-2.5">
                <dt className="text-cobalt-ink-muted">Contact</dt>
                <dd className="mt-0.5 truncate font-semibold text-cobalt-ink">
                  {liveTrackedResult.phone || liveTrackedResult.email}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      {confirmedRecord && (
        <div className="mt-8 rounded-3xl border border-azure-glaze bg-porcelain p-6 text-cobalt-ink shadow-warm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-serif text-2xl font-semibold">Meeting Request Submitted</p>
              <p className="mt-1 text-sm text-cobalt-ink-soft">
                Thank you, <strong>{confirmedRecord.customerName}</strong>. Your consultation for{' '}
                <strong>
                  {confirmedRecord.preferredDate}
                  {confirmedRecord.preferredTime
                    ? ` at ${formatTime12h(confirmedRecord.preferredTime)}`
                    : ''}
                </strong>{' '}
                ({confirmedRecord.productInterest}) has been logged with status{' '}
                <strong>{confirmedRecord.status}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-rim bg-porcelain-light px-4 py-2.5">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-cobalt-ink-muted">
                  Your Tracking ID
                </span>
                <span className="font-mono text-base font-bold tracking-wider text-azure-glaze">
                  {confirmedRecord.trackingId || confirmedRecord.id}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopyTrackingId(confirmedRecord.trackingId || confirmedRecord.id)
                }
                className="rounded-full border border-slate-rim bg-porcelain px-3 py-1 text-xs font-semibold text-cobalt-ink hover:border-azure-glaze"
              >
                Copy ID
              </button>
            </div>
          </div>
          <p className="mt-2 text-xs text-cobalt-ink-muted">
            Save this Tracking ID to check your meeting status anytime on this page.
          </p>
        </div>
      )}

      {displayConflict && (
        <div
          className={`mt-8 rounded-3xl border p-6 ${
            conflictIsConfirmed
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif text-xl font-semibold">
              {conflictIsConfirmed
                ? 'Meeting is Already Confirmed with These Credentials'
                : 'Active Meeting Request Already Pending'}
            </p>
            {(displayConflict.trackingId || displayConflict.id) &&
              form.email.trim().toLowerCase() ===
                String(displayConflict.email || '').trim().toLowerCase() &&
              normalizePhone(form.phone) === normalizePhone(displayConflict.phone) && (
                <button
                  type="button"
                  onClick={() => {
                    const code = displayConflict.trackingId || displayConflict.id;
                    setTrackInput(code);
                    handleTrackSubmit(null, code);
                  }}
                  className="rounded-full border border-current/25 bg-porcelain-light px-3.5 py-1 text-xs font-semibold text-cobalt-ink hover:border-azure-glaze"
                >
                  Track ID: {displayConflict.trackingId || displayConflict.id}
                </button>
              )}
          </div>
          <p className="mt-1 text-sm">
            {conflictIsConfirmed
              ? `Your meeting is already confirmed for ${displayConflict.preferredDate}${
                  displayConflict.preferredTime
                    ? ` at ${formatTime12h(displayConflict.preferredTime)}`
                    : ''
                }. You can book a new meeting once this session is completed or cancelled.`
              : `A meeting request is already pending for ${displayConflict.preferredDate}${
                  displayConflict.preferredTime
                    ? ` at ${formatTime12h(displayConflict.preferredTime)}`
                    : ''
                }. Please wait until it is completed or cancelled before sending another request.`}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="panel-card mt-10 space-y-5 sm:p-10">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Customer Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.customerName}
              onChange={handleChange('customerName')}
              placeholder="Your Name"
              className="input-box"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              placeholder="your Email"
              className="input-box"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              minLength={6}
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="+92 300 1234567"
              className="input-box"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Collection or Product of Interest
            </label>
            <select
              value={form.productInterest}
              onChange={handleChange('productInterest')}
              className="input-box"
            >
              <option value="General Consultation">General Studio Consultation</option>
              <option value="Custom Hospitality Order">Custom Hospitality / Architectural Order</option>
              {products.map((product) => (
                <option key={product.id} value={product.name}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Preferred Meeting Date *
            </label>
            <input
              type="date"
              required
              min={todayStr}
              value={form.preferredDate}
              onChange={handleChange('preferredDate')}
              className="input-box"
            />
            {dateError ? (
              <p className="mt-1 text-xs font-medium text-red-600">{dateError}</p>
            ) : (
              <p className="mt-1 text-[11px] text-cobalt-ink-muted">
                Select today or an upcoming date.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
              Preferred Meeting Time *
            </label>
            <input
              type="time"
              required
              min={form.preferredDate === todayStr ? getCurrentLocalTimeString() : undefined}
              value={form.preferredTime}
              onChange={handleChange('preferredTime')}
              className={`input-box ${slotConflictMeeting || timeError ? 'border-red-400 focus:border-red-500' : ''}`}
            />
            {slotConflictMeeting ? (
              <p className="mt-1 text-xs font-medium text-red-600">
                This slot ({form.preferredDate} at {formatTime12h(form.preferredTime)}) is already booked. Please pick another time.
              </p>
            ) : timeError ? (
              <p className="mt-1 text-xs font-medium text-red-600">{timeError}</p>
            ) : (
              <p className="mt-1 text-[11px] text-cobalt-ink-muted">
                Studio hours: Mon–Sat, 10:00 AM – 7:00 PM PKT.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
            Additional Message
          </label>
          <textarea
            rows={4}
            value={form.message}
            onChange={handleChange('message')}
            placeholder="Share estimated piece count, glaze preferences, or virtual/in-person preference..."
            className="input-box"
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleClearForm}
            className="btn-secondary w-full py-3.5 sm:w-auto sm:px-8"
          >
            Clear Form
          </button>

          <button
            type="submit"
            disabled={isLoading || Boolean(matchingActiveMeeting) || Boolean(slotConflictMeeting)}
            className="btn-primary w-full py-3.5 sm:w-auto sm:px-10"
          >
            {isLoading
              ? 'Submitting Request...'
              : slotConflictMeeting
                ? 'Time Slot Already Booked'
                : matchingActiveMeeting
                  ? conflictIsConfirmed
                    ? 'Meeting Already Confirmed'
                    : 'Request Already Pending'
                  : 'Submit Meeting Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
