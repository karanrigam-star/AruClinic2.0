import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarCheck, CalendarDays, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import api from '../../services/api';

const empty = { firstName: '', lastName: '', age: '', phone: '', address: '', pincode: '' };
const nameOK = value => /\p{L}/u.test(value) && /^[\p{L}\p{M} .’'-]+$/u.test(value);
const pinOK = pin => /^[1-9]\d{5}$/.test(pin);
const input = 'mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-3 text-base font-normal text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400';
const primary = 'w-full flex items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-3.5 text-base font-bold text-slate-950 hover:bg-teal-200 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed';
const statusText = { unavailable: 'Unavailable', accepted: 'Accepted for sending', failed: 'Could not confirm dispatch' };

export default function GuestBooking({ onHome }) {
  const [form, setForm] = useState(empty);
  const [location, setLocation] = useState(null);
  const [city, setCity] = useState('');
  const [slot, setSlot] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    api.get('/guest/next-slot', {signal: controller.signal})
      .then(r => setSlot(r.data.slot)).catch(() => {});
    return () => controller.abort();
  }, []);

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
    && pinOK(form.pincode) && !!form.address.trim();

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
        ...form, age: Number(form.age), city, district: location?.district || '', state: location?.state || ''
      });
      setResult(response.data);
      window.scrollTo(0, 0);
    } catch (e) {
      const code = e.response?.status;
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
    <p className="text-sm text-slate-300">Save this time before leaving the page.</p>
    <div className="text-sm space-y-1 text-slate-300">
      <p>SMS · {statusText[result.sms]}</p><p>WhatsApp · {statusText[result.whatsapp]}</p>
    </div>
    <button type="button" className={primary} onClick={onHome}>Back to home</button>
  </section>;

  return <section className="max-w-xl mx-auto px-1 pt-2 pb-24 text-white">
    <button type="button" disabled={busy} onClick={onHome} className="mb-3 text-sm flex gap-2 items-center text-slate-300"><ArrowLeft size={16}/> Home</button>
    <form className="glass-panel rounded-3xl p-4 sm:p-7 space-y-5" onSubmit={submit}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Book an appointment</h1>
        <p className="text-sm text-slate-300 mt-1">No account needed. Monday to Saturday.</p>
      </div>
      <div className="rounded-2xl bg-teal-400/10 border border-teal-300/20 flex items-start gap-3 p-3.5">
        <CalendarDays className="text-teal-300 shrink-0" size={21}/>
        <div><p className="text-xs font-semibold text-teal-200 uppercase tracking-widest">Next available</p>
          <p aria-live="polite" className="font-semibold mt-1">{slot || 'First open clinic slot'}</p>
          <p className="text-xs text-slate-300 mt-1">If this time fills up, we’ll book the next opening automatically.</p>
        </div>
      </div>
      <fieldset disabled={busy} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {field('firstName','First name','First name',100,'given-name')}
          {field('lastName','Last name','Last name',100,'family-name')}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {field('age','Age (years)','24',3,'off',true)}
          <div className="col-span-2">{field('phone','Mobile number (+91)','10 digits',10,'tel-national',true)}</div>
        </div>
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
      </fieldset>
      {form.age && Number(form.age)>125 && <p role="alert">Enter age in years, from 0 to 125.</p>}
      {form.phone && !/^[6-9]/.test(form.phone) && <p role="alert">Enter an Indian mobile number without +91.</p>}
      {error && <p role="alert" className="text-rose-300 text-sm">{error}</p>}
      <p className="text-xs text-slate-300">By booking, you agree to receive appointment confirmations by SMS and WhatsApp at this number when available.</p>
      <button disabled={!valid || busy} className={primary} type="submit">
        {busy ? <Loader2 size={19} className="animate-spin"/> : <CalendarCheck size={19}/>}
        {busy ? 'Booking…' : 'Book appointment'}
      </button>
    </form>
  </section>;
}
