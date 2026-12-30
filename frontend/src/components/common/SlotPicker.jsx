import React from 'react';
import { RefreshCw } from 'lucide-react';
import { dayLabel, clockLabel } from './clinicTime';

export function choice(selected) {
  return 'rounded-xl min-h-12 border font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 ' +
    (selected ? 'bg-teal-300 border-teal-300 text-slate-950' :
      'bg-slate-950/40 border-slate-700 text-slate-200 enabled:hover:border-teal-300 disabled:opacity-50');
}

export default function SlotPicker({days, day, time, onDay, onTime, refresh, unavailable}) {
  return <section className="space-y-3" aria-label="Available appointments">
    <div className="flex items-center justify-between">
      <h2 className="font-semibold text-base">Choose a day</h2>
      <button type="button" className="flex items-center gap-1.5 min-h-11 text-teal-200 text-sm" onClick={refresh}>
        <RefreshCw size={14}/> Refresh
      </button>
    </div>
    {unavailable ? <p role="alert" className="text-amber-200">Couldn’t load times. Tap Refresh to try again.</p>
      : !days.length ? <p role="status">Checking availability…</p> : <>
        <div className="grid grid-cols-5 gap-1 sm:gap-2">
          {days.map((d,i) => <button type="button" key={d.date} disabled={!d.times.length}
            aria-label={dayLabel(d.date) + (d.closed ? ' closed' : ', ' + d.times.length + ' available')}
            aria-pressed={day?.date === d.date} onClick={()=>onDay(d.date)}
            className={choice(day?.date===d.date) + ' py-2 text-center'}>
            <span className="block text-xs">{i===0 ? 'Today' : dayLabel(d.date,{weekday:'short'})}</span>
            <span className="block text-sm sm:text-base my-1">{dayLabel(d.date,{day:'numeric'})}</span>
            <span className="block text-[10px] sm:text-xs font-medium">{d.closed ? 'Closed' : d.times.length ? d.times.length+' free' : 'None'}</span>
          </button>)}
        </div>
        {day ? <>
          <div className="flex justify-between items-center gap-2">
            <h3 className="text-sm font-semibold">{dayLabel(day.date)}</h3>
            <span className="text-xs text-slate-300">India time</span>
          </div>
          {['Morning & noon','Afternoon & evening'].map((label,index) => {
            const slots = day.times.filter(t => index === 0 ? t < '13:00' : t >= '15:00');
            return slots.length > 0 && <div key={label}>
              <p className="text-xs text-slate-400 mb-2">{label}</p>
              <div className="grid grid-cols-3 min-[480px]:grid-cols-4 md:grid-cols-3 gap-1.5 sm:gap-2">
                {slots.map(t => <button key={t} type="button" aria-pressed={time===t}
                  className={choice(time===t)+' text-[13px] tabular-nums'} onClick={()=>onTime(t)}>
                  {clockLabel(t)}
                </button>)}
              </div>
            </div>;
          })}
        </> : <p className="text-sm text-slate-300">No available appointments in the next five days.</p>}
      </>}
  </section>;
}
