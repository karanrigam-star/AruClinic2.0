import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ChevronDown, Check } from 'lucide-react';

export default function LiquidDatePicker({ value, onChange, label, className = '', minYear = 1930, maxYear = 2026 }) {
  const [isOpen, setIsOpen] = useState(false);
  const datePickerRef = useRef(null);

  // Parse current value (YYYY-MM-DD)
  const initialDate = value ? new Date(value) : new Date();
  const validDate = isNaN(initialDate.getTime()) ? new Date() : initialDate;

  const [currentYear, setCurrentYear] = useState(validDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(validDate.getMonth()); // 0-11
  const [selectedDate, setSelectedDate] = useState(validDate);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setSelectedDate(d);
        setCurrentYear(d.getFullYear());
        setCurrentMonth(d.getMonth());
      }
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => Math.max(minYear, prev - 1));
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => Math.min(maxYear, prev + 1));
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleSelectDay = (day) => {
    const newD = new Date(currentYear, currentMonth, day);
    setSelectedDate(newD);
    const yyyy = newD.getFullYear();
    const mm = String(newD.getMonth() + 1).padStart(2, '0');
    const dd = String(newD.getDate()).padStart(2, '0');
    const formatted = `${yyyy}-${mm}-${dd}`;
    onChange(formatted);
    setIsOpen(false);
  };

  // Generate Days Grid for Current Month & Year
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const daysArray = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  for (let day = 1; day <= totalDaysInMonth; day++) {
    daysArray.push(day);
  }

  // Generate Years list
  const yearsList = [];
  for (let y = maxYear; y >= minYear; y--) {
    yearsList.push(y);
  }

  const formattedDisplay = selectedDate ? selectedDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : (value || 'Select Date');

  return (
    <div className="relative w-full" ref={datePickerRef}>
      {label && <label className="text-[10px] text-slate-300 font-bold block mb-1">{label}</label>}

      {/* Trigger Button - Liquid Glass Calendar */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-2xl glass-input text-xs font-bold flex items-center justify-between min-h-[44px] cursor-pointer shadow-md border border-white/15 hover:border-teal-400/40 transition-all ${className}`}
      >
        <span className="truncate text-white font-mono">{formattedDisplay}</span>
        <CalendarIcon className="w-4 h-4 text-teal-400 shrink-0 ml-1" />
      </button>

      {/* Floating Liquid Glass Calendar Picker Popup */}
      {isOpen && (
        <div className="absolute left-0 right-0 sm:right-auto sm:w-80 top-full mt-1.5 z-50 liquid-glass-modal rounded-3xl p-4 shadow-[0_30px_60px_rgba(0,0,0,0.9)] border border-white/20 space-y-3 animate-fade-in touch-none">
          {/* Header Navigation (Month & Year Selector) */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5 gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xs sm:text-sm text-white tracking-tight">{months[currentMonth]}</span>
              
              {/* Year Select Dropdown - Compact Height & Expanded Width for Phone View */}
              <div className="relative inline-block">
                <select
                  value={currentYear}
                  onChange={(e) => setCurrentYear(Number(e.target.value))}
                  className="min-w-[86px] px-2.5 py-0.5 rounded-xl bg-slate-900/95 text-teal-300 font-mono font-extrabold text-[11px] sm:text-xs border border-teal-400/40 shadow-inner flex items-center justify-center cursor-pointer hover:border-teal-400 focus:outline-none appearance-none pr-5 leading-tight"
                  style={{ height: '28px' }}
                >
                  {yearsList.map(y => (
                    <option key={y} value={y} className="bg-slate-900 text-white font-mono">{y}</option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-teal-400 absolute right-1.5 top-2 pointer-events-none" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 text-center gap-1">
            {daysOfWeek.map((d) => (
              <span key={d} className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{d}</span>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1 text-xs font-bold">
            {daysArray.map((day, index) => {
              if (day === null) {
                return <div key={`empty-${index}`} className="h-8" />;
              }

              const isSelected = selectedDate &&
                selectedDate.getDate() === day &&
                selectedDate.getMonth() === currentMonth &&
                selectedDate.getFullYear() === currentYear;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 rounded-xl flex items-center justify-center font-mono text-xs transition-all ${
                    isSelected
                      ? 'bg-gradient-to-r from-brand-500 to-indigo-600 text-white font-extrabold shadow-lg shadow-brand-500/30 scale-105 border border-white/30'
                      : 'text-slate-200 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions */}
          <div className="pt-2 border-t border-white/10 flex justify-between items-center text-[10px]">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setSelectedDate(now);
                setCurrentYear(now.getFullYear());
                setCurrentMonth(now.getMonth());
                const yyyy = now.getFullYear();
                const mm = String(now.getMonth() + 1).padStart(2, '0');
                const dd = String(now.getDate()).padStart(2, '0');
                onChange(`${yyyy}-${mm}-${dd}`);
                setIsOpen(false);
              }}
              className="px-2.5 py-1 rounded-xl bg-brand-500/20 text-brand-300 font-bold border border-brand-400/30 hover:bg-brand-500/30"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2.5 py-1 rounded-xl bg-slate-800 text-slate-300 font-bold hover:text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
