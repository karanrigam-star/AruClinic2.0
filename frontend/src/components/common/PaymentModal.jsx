import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, CheckCircle2, Lock, Smartphone, Sparkles } from 'lucide-react';
import api from '../../services/api';

export default function PaymentModal({ bill, isOpen, onClose, onSuccess }) {
  const [method, setMethod] = useState('apple'); // 'apple' | 'card' | 'upi'
  const [loading, setLoading] = useState(false);
  const [paidSuccess, setPaidSuccess] = useState(false);

  if (!isOpen || !bill) return null;

  const handlePay = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put(`/billing/${bill.id}/pay`);
      setPaidSuccess(true);
      setTimeout(() => {
        setPaidSuccess(false);
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xl animate-fade-in touch-none">
      <div className="relative w-full max-w-sm glass-panel rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-6 border border-slate-700/80 shadow-2xl space-y-5">
        {/* Mobile Pull Indicator Bar */}
        <div className="w-12 h-1.5 rounded-full bg-slate-700 mx-auto sm:hidden mb-1" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-2xl bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-brand-500/20">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">Express Checkout</h2>
          <p className="text-xs text-slate-400">Invoice #{bill.id} • AruClinic Official</p>
        </div>

        {paidSuccess ? (
          <div className="p-6 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-center space-y-2 animate-scale-up">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
            <h3 className="font-extrabold text-white text-base">Payment Verified!</h3>
            <p className="text-xs text-emerald-300">Transaction completed with 256-bit encryption.</p>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-4">
            {/* Amount Summary */}
            <div className="p-4 rounded-2xl glass-card flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-400 font-semibold">Total Amount</p>
                <p className="text-2xl font-extrabold text-white">${bill.total}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold">
                Tax Included
              </span>
            </div>

            {/* Method Select */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMethod('apple')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  method === 'apple'
                    ? 'bg-white text-black border-white shadow-lg'
                    : 'glass-card text-slate-400 border-slate-700/60'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                Mobile Pay
              </button>

              <button
                type="button"
                onClick={() => setMethod('card')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  method === 'card'
                    ? 'bg-brand-600 text-white border-brand-500 shadow-lg'
                    : 'glass-card text-slate-400 border-slate-700/60'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Card
              </button>

              <button
                type="button"
                onClick={() => setMethod('upi')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  method === 'upi'
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg'
                    : 'glass-card text-slate-400 border-slate-700/60'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Instant UPI
              </button>
            </div>

            {method === 'card' && (
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Card Number (4532 •••• •••• 8921)"
                  className="w-full px-3 py-2.5 rounded-xl glass-input min-h-[44px]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="MM / YY"
                    className="w-full px-3 py-2.5 rounded-xl glass-input min-h-[44px]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="CVC"
                    className="w-full px-3 py-2.5 rounded-xl glass-input min-h-[44px]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 font-extrabold text-white shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-95 transition-all text-xs flex items-center justify-center gap-2 min-h-[48px]"
            >
              <Lock className="w-4 h-4" />
              {loading ? 'Authorizing Payment...' : `Pay $${bill.total} Now`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
