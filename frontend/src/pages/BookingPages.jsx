import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

const timeZone = 'Africa/Cairo';
const time = new Intl.DateTimeFormat('en-EG', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true });
const prettyDate = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const cairoDay = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
function dayAt(days) {
  const parts = Object.fromEntries(cairoDay.formatToParts(new Date()).map(part => [part.type, part.value]));
  const date = Date.UTC(+parts.year, +parts.month - 1, +parts.day + days);
  return new Date(date).toISOString().slice(0, 10);
}
function nextClinicDay() {
  for (let offset = 1; offset <= 3; offset++) {
    const day = dayAt(offset);
    if (![5, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) return day;
  }
  return dayAt(1);
}
const initials = (name = '') => name.replace(/^dr\.?\s+/i, '').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
const specialtyOf = (doctor) => doctor.specialty?.trim() || 'General practice';

function useResource(path, token) {
  const [reload, retry] = useState(0);
  const [result, set] = useState({});
  useEffect(() => {
    if (!path) return;
    const abort = new AbortController();
    api(path, { token, signal: abort.signal })
      .then(data => { if (!abort.signal.aborted) set({ path, token, reload, data }); })
      .catch(error => { if (!abort.signal.aborted) set({ path, token, reload, error }); });
    return () => abort.abort();
  }, [path, token, reload]);
  return { ...(path && result.path === path && result.token === token && result.reload === reload ? result : { loading: Boolean(path) }), retry: () => retry(count => count + 1) };
}

function Status({ resource, loadingText }) {
  if (resource.loading) return <div className="clinic-panel clinic-status" role="status">{loadingText}</div>;
  if (!resource.error) return null;
  return <div className="clinic-panel clinic-status"><p className="field-error" role="alert">{resource.error.message}</p><button type="button" className="btn secondary" onClick={resource.retry}>Try again</button></div>;
}

export function Doctors() {
  const doctors = useResource('/doctors/allDoctors');
  const [department, setDepartment] = useState('');
  const entries = doctors.data || [];
  const departments = [...new Set(entries.map(specialtyOf))].sort();
  const shown = department ? entries.filter(doctor => specialtyOf(doctor) === department) : entries;
  return <div className="clinic-shell">
    <div className="page-intro"><p className="eyebrow">Doctor directory</p><h1>Find a doctor</h1><p>Browse by department and choose a time for a demo visit.</p></div>
    <Status resource={doctors} loadingText="Loading doctors…" />
    {!!entries.length && <>
      <div className="directory-toolbar"><label htmlFor="department">Department</label><select id="department" value={department} onChange={event => setDepartment(event.target.value)}><option value="">All departments</option>{departments.map(item => <option key={item}>{item}</option>)}</select><span role="status">{shown.length} {shown.length === 1 ? 'doctor' : 'doctors'}</span></div>
      <div className="doctor-grid">{shown.map(doctor => <article key={doctor._id} className="clinic-panel doctor-card"><div className="doctor-avatar" aria-hidden="true">{initials(doctor.name)}</div><p className="eyebrow">{specialtyOf(doctor)}</p><h2>{doctor.name}</h2><p>{doctor.description}</p>{Number.isFinite(doctor.experienceYears) && <p className="experience">{doctor.experienceYears} years of experience</p>}<Link className="btn primary" to={`/book/${doctor._id}`} aria-label={`Book a visit with ${doctor.name}`}>Book a visit <span aria-hidden="true">↗</span></Link></article>)}</div>
    </>}
    {doctors.data && !entries.length && <div className="clinic-panel clinic-status">No doctors are listed yet.</div>}
  </div>;
}

export function AuthForm({ onAuth, register = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const onSuccess = typeof from === 'string' && /^(\/appointments|\/book\/[a-f\d]{24})$/i.test(from) ? from : '/doctors';
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = { email: fields.get('email').trim(), password: fields.get('password') };
    if (register) body.name = fields.get('name').trim();
    setWorking(true);
    setError('');
    try {
      const { token, user } = await api(register ? '/user/register' : '/user/signin', { body });
      onAuth({ token, user });
      navigate(onSuccess, { replace: true });
    } catch (error) { setError(error.message); } finally { setWorking(false); }
  }
  return <div className="clinic-shell auth-shell"><div className="clinic-panel auth-panel">
    <p className="eyebrow">Patient account</p><h1>{register ? 'Create an account' : 'Sign in'}</h1><p>Book a demo visit and see your appointments.</p>
    <form onSubmit={submit}>
      {register && <label>Full name<input name="name" autoComplete="name" required maxLength={80} /></label>}
      <label>Email address<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
      <label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} maxLength={72} required /></label>
      {error && <p role="alert" className="field-error">{error}</p>}
      <button className="btn primary" disabled={working}>{working ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="auth-alt">{register ? 'Already have an account?' : 'New here?'} <Link state={{ from: onSuccess }} to={register ? '/signin' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
  </div></div>;
}

export function Booking({ session, signOut }) {
  const { id } = useParams();
  if (!session) return <Navigate to="/signin" state={{ from: `/book/${id}` }} replace />;
  return <BookingForm key={id} id={id} token={session.token} signOut={signOut} />;
}

function BookingForm({ id, token, signOut }) {
  const navigate = useNavigate();
  const doctor = useResource(`/doctors/${encodeURIComponent(id)}`);
  const [day, setDay] = useState(nextClinicDay);
  const [slot, chooseSlot] = useState('');
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const slots = useResource(day && doctor.data ? `/doctors/${encodeURIComponent(id)}/slots?day=${encodeURIComponent(day)}` : null);
  function changeDay(next) { setDay(next); chooseSlot(''); setError(''); }
  async function submit(event) {
    event.preventDefault();
    if (!slots.data?.slots.includes(slot) || !reason.trim() || working) return;
    setWorking(true);
    setError('');
    try {
      const booked = await api('/appointment/createAppointment', { token, body: { doctor: id, date: slot, reason: reason.trim() } });
      navigate('/appointments', { state: { bookedId: booked._id }, replace: true });
    } catch (error) {
      if (error.status === 401) { signOut(); return; }
      setError(error.message);
      if (error.status === 409 || error.status === 400) { chooseSlot(''); slots.retry(); }
    } finally { setWorking(false); }
  }
  return <div className="clinic-shell">
    <Link className="back-link" to="/doctors">‹ Back to doctors</Link>
    <div className="page-intro"><p className="eyebrow">Book a visit</p><h1>Choose a date and time</h1><p>Times are shown in Cairo local time.</p></div>
    <Status resource={doctor} loadingText="Loading doctor…" />
    {doctor.data && <div className="booking-grid">
      <aside className="clinic-panel doctor-card doctor-summary"><div className="doctor-avatar" aria-hidden="true">{initials(doctor.data.name)}</div><p className="eyebrow">{specialtyOf(doctor.data)}</p><h2>{doctor.data.name}</h2><p>{doctor.data.description}</p><p className="experience">30-minute demo visit</p></aside>
      <form className="clinic-panel booking-form" onSubmit={submit}>
        <label>Appointment date<input type="date" value={day} min={dayAt(0)} max={dayAt(30)} onChange={event => changeDay(event.target.value)} required disabled={working} /></label>
        <p className="field-hint">Demo hours: Sunday to Thursday, 9:00 AM to 3:00 PM.</p>
        <fieldset disabled={working}><legend>Available times</legend>
          <Status resource={slots} loadingText="Checking available times…" />
          {slots.data && !slots.data.slots.length && <p className="field-hint" role="status">No times available on this date. Choose another day.</p>}
          {!!slots.data?.slots.length && <div className="time-grid">{slots.data.slots.map(value => <label key={value} className="time-option"><input type="radio" name="time" value={value} checked={slot === value} onChange={() => chooseSlot(value)} /><span>{time.format(new Date(value))}</span></label>)}</div>}
        </fieldset>
        <label>Reason for visit<textarea rows="2" maxLength="180" value={reason} onChange={event => setReason(event.target.value)} placeholder="For example: Demo checkup" required disabled={working} /></label>
        <p className="field-hint">Use a sample reason, not real medical information.</p>
        {error && <p role="alert" className="field-error">{error}</p>}
        <button className="btn primary" disabled={working || !reason.trim() || !slots.data?.slots.includes(slot)}>{working ? 'Booking…' : 'Confirm appointment'}</button>
      </form>
    </div>}
  </div>;
}

export function Appointments({ session, signOut }) {
  const location = useLocation();
  const appointments = useResource(session ? '/appointment/myAppointments' : null, session?.token);
  const bookedId = location.state?.bookedId;
  if (!session) return <Navigate to="/signin" state={{ from: '/appointments' }} replace />;
  const confirmed = appointments.data?.some(item => item._id === bookedId);
  return <div className="clinic-shell appointments-shell">
    <div className="page-intro"><p className="eyebrow">Patient account</p><h1>My appointments</h1><p>Your demo appointments in Cairo local time.</p></div>
    {confirmed && <div className="confirmation" role="status"><span aria-hidden="true">✓</span><div><strong>Appointment confirmed</strong><p>Your appointment was booked and is listed below.</p></div></div>}
    {appointments.error?.status === 401 ? <div className="clinic-panel clinic-status"><p role="alert" className="field-error">Your session has expired.</p><button className="btn primary" onClick={signOut}>Sign in again</button></div> : <Status resource={appointments} loadingText="Loading your appointments…" />}
    {appointments.data?.length === 0 && <div className="clinic-panel clinic-status"><p>You don’t have any appointments yet.</p><Link to="/doctors" className="btn primary">Find a doctor</Link></div>}
    {appointments.data?.map(item => <article key={item._id} className="clinic-panel appointment-card"><div className="doctor-avatar" aria-hidden="true">{initials(item.doctor?.name) || '+'}</div><div><p className="eyebrow">{item.doctor ? specialtyOf(item.doctor) : 'Appointment'}</p><h2>{item.doctor?.name || 'Doctor no longer listed'}</h2><p><time dateTime={item.date}>{prettyDate.format(new Date(item.date))} at {time.format(new Date(item.date))}</time></p><p className="visit-reason">{item.reason}</p></div><span className="appointment-badge">{new Date(item.date) < new Date() ? 'Past visit' : 'Booked'}</span></article>)}
    {!!appointments.data?.length && <Link className="back-link appointment-return" to="/doctors">Book another visit ↗</Link>}
  </div>;
}
