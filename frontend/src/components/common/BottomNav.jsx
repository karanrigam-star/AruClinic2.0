import React from 'react';
import { Home, Calendar, FileText, CreditCard, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function BottomNav({ activeTab, setActiveTab, onOpenAuth }) {
  const { user, hasRole } = useAuth();

  const isStaff = hasRole('ROLE_RECEPTIONIST') || hasRole('ROLE_DOCTOR') || hasRole('ROLE_ADMIN');

  const navItems = [
    { id: 'hero', label: 'Home', icon: Home },
    ...(!isStaff ? [{ id: 'book', label: 'Book Visit', icon: Calendar }] : []),
    ...(user && activeTab !== 'hero' ? [{ id: 'dashboard', label: 'Workspace', icon: User }] : []),
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 p-3 sm:hidden pointer-events-none">
      <nav className="max-w-md mx-auto glass-panel rounded-2xl p-1.5 flex items-center justify-around shadow-2xl border border-slate-700/60 pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'dashboard' && !user) {
                  onOpenAuth();
                } else {
                  setActiveTab(item.id);
                }
              }}
              className={`flex flex-col items-center justify-center py-2 px-4 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg shadow-brand-500/25 scale-105'
                  : 'text-slate-400 hover:text-slate-200 active:scale-95'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
