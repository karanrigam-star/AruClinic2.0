import React from 'react';
import { CalendarDays } from 'lucide-react';
import { clockLabel, dayLabel } from './clinicTime';

export default function VisitSlot({ visit }) {
  if (!visit) return null;
  return <div className="rounded-xl bg-teal-400/10 border border-teal-300/20 px-3 py-2 space-y-1">
    <div className="flex flex-wrap items-center gap-x-2 text-teal-100">
      <CalendarDays size={16} aria-hidden="true"/>
      <span className="font-medium text-sm">{visit.appointmentDate && dayLabel(visit.appointmentDate)}</span>
      <strong className="text-base tabular-nums">{clockLabel(visit.appointmentTime)} IST</strong>
    </div>
    <div className="flex flex-wrap gap-x-2 text-xs text-slate-300">
      <span>{visit.status}</span>
      {visit.paymentPreference && <span>₹{visit.appointmentFee} · {visit.paymentPreference === 'NOW' ? 'Pay now' : 'At clinic'} (preference only)</span>}
    </div>
  </div>;
}
