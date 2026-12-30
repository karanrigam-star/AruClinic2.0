import SlotPicker, { choice } from '../common/SlotPicker';
import { dayLabel, clockLabel } from '../common/clinicTime';
import React, { useEffect, useCallback, useRef, useState } from 'react';
import { ArrowLeft, CalendarCheck, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import api from '../../services/api';

const empty = { firstName: '', lastName: '', age: '', phone: '', address: '', pincode: '', gender: '', paymentPreference: '' };
const nameOK = value => /\p{L}/u.test(value) && /^[\p{L}\p{M} .’'-]+$/u.test(value);
const pinOK = pin => /^[1-9]\d{5}$/.test(pin);
const input = 'mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-3 text-base font-normal text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400';
const primary = 'w-full flex items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-3.5 text-base font-bold text-slate-950 hover:bg-teal-200 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed';
const statusText = { unavailable: 'Unavailable', accepted: 'Accepted for sending', failed: 'Could not confirm dispatch' };

export default function GuestBooking({ onHome }) {
  const [form, setForm] = useState(empty);
  const [location, setLocation] = useState(null);
  const [city, setCity] = useState('');
  const [days, setDays] = useState([]);
  const [selection, setSelection] = useState({ date: '', time: '' });
  const [unavailable, setUnavailable] = useState(false);
  const request = useRef(null);
  const day = days.find(d => d.date === selection.date && d.times.length) || days.find(d => d.times.length);
  const time = day?.date === selection.date && day.times.includes(selection.time) ? selection.time : '';
  const slotLost = selection.time && !time && !unavailable;
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const {data} = await api.get('/guest/availability', {signal:controller.signal, timeout:15000});
      if (!controller.signal.aborted) {
        setDays(data);
        setUnavailable(false);
      }
    } catch {
      if (!controller.signal.aborted) setUnavailable(true);
    }
  }, []);

  useEffect(() => {
    if (result) return;
    refresh();
    const poll = setInterval(() => { if (!document.hidden) refresh(); }, 30000);
    window.addEventListener('focus',refresh);
    return () => {
      clearInterval(poll);
      window.removeEventListener('focus',refresh);
      request.current?.abort();
    };
  }, [refresh,result]);

  useEffect(() => { window.scrollTo(0,0); }, []);

  useEffect(() => {
    if (!pinOK(form.pincode)) return;
    const controller = new AbortController();
    api.get('/location/pincode/' + form.pincode, {signal: controller.signal, timeout: 7500})
      .then(({data}) => {
        if (controller.signal.aborted) return;
        setLocation(data || {});
        setCity(data?.cities?.[0] || data?.district || '');
      })
      .catch(() => { if (!controller.signal.aborted) setLocation({}); });
    return () => controller.abort();
  }, [form.pincode]);

  const valid = nameOK(form.firstName) && nameOK(form.lastName) && /^\d{1,3}$/.test(form.age)
    && Number(form.age) <= 125 && /^[6-9]\d{9}$/.test(form.phone)
    && pinOK(form.pincode) && !!form.address.trim() && form.gender && form.paymentPreference
    && time && !unavailable;

  function field(key, label, placeholder, maxLength, autoComplete, numeric = false) {
    return <label className="block min-w-0 text-sm font-medium text-slate-200">
      {label}
      <input required className={input} name={key} autoComplete={autoComplete} maxLength={maxLength}
        type={key === 'phone' ? 'tel' : 'text'} inputMode={numeric ? 'numeric' : 'text'}
        placeholder={placeholder} value={form[key]} onChange={event => {
          let value = event.target.value;
          if (numeric) value = value.replace(/\D/g, '');
          if (key === 'pincode') { setLocation(null); setCity(''); }
          setForm(old => ({...old, [key]: value}));
          setError('');
        }} />
    </label>;
  }

  async function submit(event) {
    event.preventDefault();
    if (!valid || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await api.post('/guest/appointments', {
        ...form, date: day.date, time, age: Number(form.age), city, district: location?.district || '', state: location?.state || ''
      });
      setResult(response.data);
      window.scrollTo(0, 0);
    } catch (e) {
      const code = e.response?.status;
      if (code === 409) refresh();
      setError([400,409].includes(code) ? e.response.data?.message || 'Check your details.' :
        'We could not confirm the booking. Please check with the clinic before trying again.');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (result) return <section role="status" className="glass-panel max-w-lg mx-auto rounded-3xl mt-6 p-6 text-center space-y-5 text-slate-100">
    <CheckCircle2 className="mx-auto text-teal-300 w-12 h-12" />
    <h1 className="text-2xl font-bold">Appointment booked</h1>
    <p>Hello, {form.firstName.trim()}! Your visit is confirmed.</p>
    <div className="bg-teal-400/10 rounded-2xl p-4 text-teal-200 font-semibold text-xl">{result.slot}</div>
    <p>₹{result.appointmentFee} · {result.paymentPreference === 'NOW' ? 'Pay now selected' : 'Pay at clinic'}</p>
    <p className="text-sm text-amber-200">No payment has been collected.</p>
    <p className="text-sm text-slate-300">Save this time before leaving the page.</p>
    <div className="text-sm space-y-1 text-slate-300">
      <p>SMS · {statusText[result.sms]}</p><p>WhatsApp · {statusText[result.whatsapp]}</p>
    </div>
    <button type="button" className={primary} onClick={onHome}>Back to home</button>
  </section>;

  return <section className="max-w-lg md:max-w-4xl mx-auto px-1 pt-2 pb-24 text-white">
    <button type="button" disabled={busy} onClick={onHome} className="mb-2 min-h-11 text-sm flex gap-2 items-center text-slate-300"><ArrowLeft size={16}/> Home</button>
    <form className="glass-panel rounded-3xl p-3 min-[375px]:p-4 sm:p-6 space-y-4" onSubmit={submit}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Book an appointment</h1>
        <p className="text-sm text-slate-300 mt-1">No account needed. Monday to Saturday.</p>
      </div>
      <fieldset disabled={busy} className="min-w-0 grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-7">
        <div className="min-w-0">
          <SlotPicker days={days} day={day} time={time} unavailable={unavailable} refresh={refresh}
            onDay={date => { if (date !== day?.date) setSelection({date,time:''}); setError(''); }}
            onTime={t => { setSelection({date:day.date,time:t}); setError(''); }} />
          {slotLost && <p role="alert" className="mt-3 text-sm text-amber-200">That time is no longer available. Select another time.</p>}
        </div>
        <div className="min-w-0 space-y-4">
        <h2 className="font-semibold border-t border-slate-700 pt-4 md:border-0 md:pt-2">Patient details</h2>
        <div className="grid grid-cols-2 gap-3">
          {field('firstName','First name','First name',100,'given-name')}
          {field('lastName','Last name','Last name',100,'family-name')}
        </div>
        <div className="grid grid-cols-3 gap-3 items-end">
          {field('age','Age (years)','24',3,'off',true)}
          <div className="col-span-2" role="group" aria-label="Gender">
            <p className="text-sm text-slate-200 mb-1">Gender</p>
            <div className="grid grid-cols-2 gap-2">
              {['M','F'].map(g => <button type="button" key={g} className={choice(form.gender===g)}
                aria-pressed={form.gender===g} onClick={()=>setForm(old=>({...old,gender:g}))}>{g}</button>)}
            </div>
          </div>
        </div>
        {field('phone','Mobile number (+91)','10 digits',10,'tel-national',true)}
        {field('address','Address','House, street or village',255,'street-address')}
        <div className="grid grid-cols-2 gap-3 items-end">
          {field('pincode','PIN code','6 digits',6,'postal-code',true)}
          {location?.cities?.length > 1 && <label className="text-sm">Locality
            <select className={input} value={city} onChange={e=>setCity(e.target.value)}>
              {location.cities.map(c=><option key={c}>{c}</option>)}
            </select>
          </label>}
        </div>
        {pinOK(form.pincode) && <div className="flex gap-2 text-sm text-teal-200" aria-live="polite">
          <MapPin size={16} className="shrink-0"/>
          {!location ? 'Looking up PIN code…' : location.district ?
            [...new Set([city, location.district, location.state].filter(Boolean))].join(', ') :
            'Location unavailable. Include your town or village in the address.'}
        </div>}
        <div className="space-y-2" role="group" aria-label="Appointment fee">
          <h2 className="font-semibold">Appointment fee</h2>
          <div className="grid grid-cols-2 gap-2">
            {[['NOW','Pay now','₹200'],['CLINIC','Pay later at clinic','₹300']].map(([key,label,fee])=>
              <button key={key} type="button" aria-pressed={form.paymentPreference===key}
                className={choice(form.paymentPreference===key)+' py-2 text-sm'}
                onClick={()=>setForm(old=>({...old,paymentPreference:key}))}>
                <span className="block text-lg font-bold">{fee}</span>{label}
              </button>)}
          </div>
          <p className="text-xs text-slate-300">Preference only. Online payments are not active yet.</p>
        </div>
        </div>
      </fieldset>
      {form.age && Number(form.age)>125 && <p role="alert">Enter age in years, from 0 to 125.</p>}
      {form.phone && !/^[6-9]/.test(form.phone) && <p role="alert">Enter an Indian mobile number without +91.</p>}
      {error && <p role="alert" className="text-rose-300 text-sm">{error}</p>}
      <p className="text-xs text-slate-300">By booking, you agree to receive appointment confirmations by SMS and WhatsApp at this number when available.</p>
      <div aria-live="polite" className="text-center text-teal-200 font-medium text-sm">
        {time ? dayLabel(day.date) + ' · ' + clockLabel(time) + ' IST' : 'Choose an available time'}
      </div>
      <button disabled={!valid || busy} className={primary} type="submit">
        {busy ? <Loader2 size={19} className="animate-spin"/> : <CalendarCheck size={19}/>}
        {busy ? 'Booking…' : 'Book appointment'}
      </button>
    </form>
  </section>;
}
