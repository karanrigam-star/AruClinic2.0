import React, { useState } from 'react';
import { Stethoscope, User, LogOut, Sparkles, Bell, Menu, X, Home, Calendar, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header({ onOpenAuth, activeTab, setActiveTab, onOpenNotifications }) {
  const { user, logout, seedDev, hasRole } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isStaff = hasRole('ROLE_RECEPTIONIST') || hasRole('ROLE_DOCTOR') || hasRole('ROLE_ADMIN');

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/80 px-3 sm:px-6 py-2.5 sm:py-3.5 transition-all">
        <div className="w-full max-w-[1680px] mx-auto flex items-center justify-between">
          {/* Mobile Menu Toggle & Logo */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl bg-slate-800/60 text-slate-300 hover:text-white border border-slate-700/50 sm:hidden transition-all active:scale-95"
              aria-label="Toggle Navigation Drawer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div 
              onClick={() => handleNavClick('hero')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-teal-500 to-indigo-600 flex items-center justify-center logo-icon-glow border border-teal-400/40 group-hover:scale-105 transition-all">
                <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-md" />
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-black text-base sm:text-xl tracking-tight brand-text-glow">
                    AruClinic
                  </span>
                </div>
                <p className="text-[9px] sm:text-[10px] font-bold -mt-0.5 tracking-wide subtitle-liquid-glow">
                  Healthcare at your fingertips
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links - Apple Style Minimalist Pills */}
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-slate-950/60 border border-slate-800/80">
            <button
              onClick={() => handleNavClick('hero')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'hero' 
                  ? 'bg-gradient-to-r from-brand-500 to-indigo-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              Home
            </button>
            {!isStaff && (
              <button
                onClick={() => handleNavClick('book')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'book' 
                    ? 'bg-gradient-to-r from-brand-500 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                }`}
              >
                Book Visit
              </button>
            )}
            {user && activeTab !== 'hero' && (
              <button
                onClick={() => handleNavClick('dashboard')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'dashboard' 
                    ? 'bg-gradient-to-r from-brand-500 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                }`}
              >
                Portal Workspace
              </button>
            )}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              onClick={seedDev}
              title="Initialize System Demo Data"
              className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/20 transition-all active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Demo System Init</span>
              <span className="sm:hidden text-[10px]">Init</span>
            </button>

            {user && (
              <button
                onClick={onOpenNotifications}
                className="p-2 rounded-xl bg-slate-800/60 text-slate-300 hover:text-white border border-slate-700/50 relative transition-all active:scale-95"
                aria-label="View Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal-400 animate-ping" />
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => handleNavClick('dashboard')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 border border-brand-500/30 hover:bg-brand-500/30 transition-all active:scale-95"
                >
                  <User className="w-3.5 h-3.5 text-brand-400" />
                  <span className="text-xs font-extrabold hidden sm:inline">{user.firstName}</span>
                </button>
                <button
                  onClick={logout}
                  className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all active:scale-95"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 via-teal-500 to-indigo-600 text-white font-extrabold text-xs shadow-lg shadow-brand-500/20 hover:brightness-110 active:scale-95 transition-all min-h-[38px]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-30 bg-slate-950/85 backdrop-blur-2xl sm:hidden pt-20 px-4 pb-6 space-y-3 animate-fade-in">
          <div className="space-y-2">
            <button
              onClick={() => handleNavClick('hero')}
              className={`w-full p-3.5 rounded-2xl text-left text-sm font-extrabold flex items-center gap-3 transition-all ${
                activeTab === 'hero' ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg' : 'text-slate-300 glass-card'
              }`}
            >
              <Home className="w-5 h-5 text-brand-400" /> Home
            </button>

            {!isStaff && (
              <button
                onClick={() => handleNavClick('book')}
                className={`w-full p-3.5 rounded-2xl text-left text-sm font-extrabold flex items-center gap-3 transition-all ${
                  activeTab === 'book' ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg' : 'text-slate-300 glass-card'
                }`}
              >
                <Calendar className="w-5 h-5 text-teal-400" /> Book Visit
              </button>
            )}

            {user && activeTab !== 'hero' && (
              <button
                onClick={() => handleNavClick('dashboard')}
                className={`w-full p-3.5 rounded-2xl text-left text-sm font-extrabold flex items-center gap-3 transition-all ${
                  activeTab === 'dashboard' ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg' : 'text-slate-300 glass-card'
                }`}
              >
                <Shield className="w-5 h-5 text-indigo-400" /> Portal Workspace
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
