import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function LiquidSelect({ options = [], value, onChange, placeholder = 'Select Option', label, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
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

  const selectedOption = options.find(opt => (typeof opt === 'object' ? opt.value === value : opt === value));
  const displayLabel = typeof selectedOption === 'object' ? selectedOption.label : selectedOption || value || placeholder;

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {label && <label className="text-[10px] text-slate-300 font-bold block mb-1">{label}</label>}

      {/* Trigger Button - Liquid Glass */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-2xl glass-input text-xs font-bold flex items-center justify-between min-h-[44px] cursor-pointer shadow-md border border-white/15 hover:border-teal-400/40 transition-all ${className}`}
      >
        <span className="truncate text-white">{displayLabel}</span>
        <ChevronDown className={`w-4 h-4 text-teal-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Floating Liquid Glass Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 liquid-glass-modal rounded-2xl p-1.5 shadow-[0_20px_40px_rgba(0,0,0,0.8)] border border-white/20 max-h-56 overflow-y-auto no-scrollbar animate-fade-in">
          {options.map((opt, idx) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            const isSelected = String(optVal) === String(value);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onChange(optVal);
                  setIsOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all min-h-[40px] ${
                  isSelected
                    ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-md border border-brand-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span className="truncate">{optLabel}</span>
                {isSelected && <Check className="w-4 h-4 text-emerald-300 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
