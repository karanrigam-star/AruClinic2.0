import React from 'react';
import { X, Bell, ShieldAlert, CheckCircle2, Calendar, CreditCard, Sparkles, Activity, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function NotificationModal({ isOpen, onClose }) {
  const { user } = useAuth();

  if (!isOpen) return null;

  const mockNotifications = [
    {
      id: 1,
      type: 'system',
      title: 'System Status Active',
      message: 'Clinic network active and operational. All appointment records and schedules are up to date.',
      time: 'Just now',
      icon: Activity,
      color: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/25 border-emerald-400/40'
    },
    {
      id: 2,
      type: 'security',
      title: 'Security & Account Verified',
      message: `Logged in as ${user?.email || 'User'}. Two-factor authentication active.`,
      time: '2 mins ago',
      icon: ShieldAlert,
      color: 'text-brand-400',
      badgeBg: 'bg-brand-500/25 border-brand-400/40'
    },
    {
      id: 3,
      type: 'location',
      title: 'Location Service Active',
      message: 'Automatic address and location lookup enabled for patient registration.',
      time: '10 mins ago',
      icon: Sparkles,
      color: 'text-teal-300',
      badgeBg: 'bg-teal-500/25 border-teal-400/40'
    },
    {
      id: 4,
      type: 'appointment',
      title: 'Clinic Operating Hours',
      message: 'Mon - Sat: 08:00 AM - 08:00 PM. Emergency care available 24/7.',
      time: '1 hour ago',
      icon: Calendar,
      color: 'text-indigo-400',
      badgeBg: 'bg-indigo-500/25 border-indigo-400/40'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-2xl saturate-200 animate-fade-in touch-none">
      {/* Liquid Frosted Translucent Modal Card */}
      <div className="relative w-full max-w-lg liquid-glass-modal rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-7 space-y-4 max-h-[85vh] overflow-y-auto no-scrollbar shadow-[0_30px_60px_rgba(0,0,0,0.8)]">
        {/* Mobile Pull Handle Bar */}
        <div className="w-14 h-1.5 rounded-full bg-white/30 mx-auto sm:hidden mb-2" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-600 text-white shadow-lg shadow-brand-500/30 border border-white/20">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                System Notifications
                <span className="px-2 py-0.5 rounded-full bg-brand-500/30 text-brand-300 text-[10px] font-mono border border-brand-400/40">Live</span>
              </h2>
              <p className="text-xs text-slate-300/80">Notifications & Updates</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border border-white/15 flex items-center justify-center transition-all active:scale-95 shadow-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notifications Stream */}
        <div className="space-y-3 pt-1">
          {mockNotifications.map((n) => {
            const IconComponent = n.icon;
            return (
              <div
                key={n.id}
                className="p-4 rounded-2xl liquid-glass-card space-y-2 relative overflow-hidden"
              >
                {/* Subtle Sheen Highlight */}
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-xl border ${n.badgeBg} shadow-inner`}>
                      <IconComponent className={`w-4 h-4 ${n.color}`} />
                    </div>
                    <span className="font-extrabold text-xs sm:text-sm text-white tracking-tight">{n.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" /> {n.time}
                  </span>
                </div>
                <p className="text-xs text-slate-200/90 pl-9 leading-relaxed">{n.message}</p>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-teal-600 text-white font-extrabold text-xs shadow-xl shadow-brand-500/25 border border-white/20 hover:brightness-110 active:scale-98 transition-all min-h-[48px]"
          >
            Dismiss All Notifications
          </button>
        </div>
      </div>
    </div>
  );
}
