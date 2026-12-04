import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { addMeeting } from '../../features/meetings/meetingsSlice';
import { showToast } from '../../features/ui/uiSlice';
import { useSubmitMeetingMutation } from '../../services/api';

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

export default function BookMeetingPage() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const preselectedProduct = searchParams.get('product') || '';
  const todayStr = getTodayLocalDateString();

  const products = useSelector((state) => state.products.items);
  const meetings = useSelector((state) => state.meetings.items);
  const [submitMeeting, { isLoading }] = useSubmitMeetingMutation();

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

  const matchingActiveMeeting = useMemo(() => {
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(form.phone);
    if (!cleanEmail && cleanPhone.length < 6) return null;

    return (
      meetings.find((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        const mEmail = String(m.email || '').trim().toLowerCase();
        const mPhone = normalizePhone(m.phone);
        const emailMatch = Boolean(cleanEmail && mEmail && mEmail === cleanEmail);
        const phoneMatch = Boolean(cleanPhone.length >= 6 && mPhone && mPhone === cleanPhone);
        return emailMatch || phoneMatch;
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
    const record = savedFromServer || {
      id: `mtg-${Date.now().toString(36)}`,
      ...form,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    dispatch(addMeeting(record));
    setConfirmedRecord(record);
    dispatch(showToast({ message: 'Meeting request submitted!' }));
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

  const displayConflict = activeConflict || matchingActiveMeeting;
  const conflictIsConfirmed = displayConflict?.status === 'Confirmed';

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

      {confirmedRecord && (
        <div className="mt-8 rounded-3xl border border-slate-rim bg-porcelain p-6 text-cobalt-ink">
          <p className="font-serif text-2xl font-semibold">Meeting Request Submitted</p>
          <p className="mt-1 text-sm">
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
      )}

      {displayConflict && (
        <div
          className={`mt-8 rounded-3xl border p-6 ${
            conflictIsConfirmed
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <p className="font-serif text-xl font-semibold">
            {conflictIsConfirmed
              ? 'Meeting is Already Confirmed with These Credentials'
              : 'Active Meeting Request Already Pending'}
          </p>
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
              className="input-box"
            />
            {timeError ? (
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

        <button
          type="submit"
          disabled={isLoading || Boolean(matchingActiveMeeting)}
          className="btn-primary w-full py-3.5 sm:w-auto sm:px-10"
        >
          {isLoading
            ? 'Submitting Request...'
            : matchingActiveMeeting
              ? conflictIsConfirmed
                ? 'Meeting Already Confirmed'
                : 'Request Already Pending'
              : 'Submit Meeting Request'}
        </button>
      </form>
    </div>
  );
}
