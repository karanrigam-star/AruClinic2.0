import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, CheckCircle2, Lock, Smartphone, Sparkles } from 'lucide-react';
import api from '../../services/api';

export default function PaymentModal({ bill, isOpen, onClose, onSuccess }) {
  const [method, setMethod] = useState('cash'); // 'upi' | 'cash'
  const [utrRef, setUtrRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [paidSuccess, setPaidSuccess] = useState(false);
  const [cashSubmitted, setCashSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !bill) return null;

  const handlePay = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (method === 'upi') {
        const cleanUtr = utrRef.trim();
        if (!/^[0-9]{12}$/.test(cleanUtr)) {
          setErrorMsg('Please enter a valid 12-digit UPI Reference / UTR Number.');
          setLoading(false);
          return;
        }
        await api.put(`/billing/${bill.id}/pay`, {
          paymentMethod: 'UPI',
          transactionRef: cleanUtr
        });
        setPaidSuccess(true);
        setTimeout(() => {
          setPaidSuccess(false);
          onSuccess();
          onClose();
        }, 2000);
      } else {
        // Cash Payment
        await api.put(`/billing/${bill.id}/pay`, {
          paymentMethod: 'CASH',
          transactionRef: 'PENDING_RECEPTION_VERIFICATION'
        });
        setCashSubmitted(true);
        setTimeout(() => {
          setCashSubmitted(false);
          onSuccess();
          onClose();
        }, 3000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const upiVpa = import.meta.env.VITE_UPI_VPA?.trim();
  const upiReady = Boolean(upiVpa);
  const upiUrl = upiReady ? `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=AruClinic%20Healthcare&am=${bill.total}&tn=Invoice_${bill.id}&cu=INR` : '';
  const qrCodeUrl = upiReady ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}` : '';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-xl animate-fade-in touch-none">
      <div className="relative w-full max-w-sm glass-panel rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-6 border border-slate-700/80 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Mobile Pull Bar */}
        <div className="w-12 h-1.5 rounded-full bg-slate-700 mx-auto sm:hidden mb-1" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-2xl bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 via-teal-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-brand-500/20">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">Express Payment Desk</h2>
          <p className="text-xs text-slate-400">Invoice #{bill.id} • Visit Date: {bill.invoiceDate || 'Today'}</p>
        </div>

        {paidSuccess ? (
          <div className="p-6 rounded-3xl bg-emerald-500/20 border border-emerald-500/40 text-center space-y-2 animate-scale-up">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
            <h3 className="font-extrabold text-white text-base">UPI Verification Pending</h3>
            <p className="text-xs text-emerald-300">Your payment reference was submitted for verification; the invoice is not yet paid.</p>
          </div>
        ) : cashSubmitted ? (
          <div className="p-6 rounded-3xl bg-amber-500/20 border border-amber-500/40 text-center space-y-2 animate-scale-up">
            <Sparkles className="w-12 h-12 text-amber-400 mx-auto animate-pulse" />
            <h3 className="font-extrabold text-white text-base">Cash Submitted at Desk</h3>
            <p className="text-xs text-amber-200">
              Please pay ₹{bill.total} cash to Front Desk Receptionist. Invoice status will update once verified.
            </p>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-4">
            {/* Invoice Total Banner */}
            <div className="p-4 rounded-2xl glass-card flex justify-between items-center border border-slate-800">
              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Total Due</p>
                <p className="text-2xl font-black text-white">₹{bill.total}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                Payment request
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold text-center animate-shake">
                {errorMsg}
              </div>
            )}

            {/* Mode Select Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => upiReady && setMethod('upi')}
                disabled={!upiReady}
                className={`p-3 rounded-2xl border text-xs font-extrabold flex flex-col items-center gap-1 transition-all ${
                  method === 'upi'
                    ? 'bg-gradient-to-r from-teal-600 to-brand-600 text-white border-teal-400 shadow-lg'
                    : 'glass-card text-slate-400 border-slate-800'
                }`}
              >
                <Smartphone className="w-5 h-5 text-teal-300" />
                {upiReady ? 'Pay via UPI (verification required)' : 'UPI temporarily unavailable'}
              </button>

              <button
                type="button"
                onClick={() => setMethod('cash')}
                className={`p-3 rounded-2xl border text-xs font-extrabold flex flex-col items-center gap-1 transition-all ${
                  method === 'cash'
                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white border-amber-400 shadow-lg'
                    : 'glass-card text-slate-400 border-slate-800'
                }`}
              >
                <CreditCard className="w-5 h-5 text-amber-300" />
                Pay Cash at Front Desk
              </button>
            </div>

            {/* UPI QR & Direct App Links View */}
            {method === 'upi' && (
              <div className="p-4 rounded-2xl glass-card border border-slate-800 space-y-3 text-center animate-fade-in">
                <p className="text-xs font-bold text-slate-200">Scan QR or Tap Direct UPI App</p>
                <div className="w-36 h-36 bg-white p-2 rounded-2xl mx-auto shadow-inner border border-slate-300">
                  <img src={qrCodeUrl} alt="UPI QR Code" className="w-full h-full object-contain" />
                </div>
                <p className="text-[11px] font-mono text-teal-300 font-semibold">VPA: {upiVpa}</p>

                {/* Direct UPI App Deep-Links */}
                <div className="pt-1 space-y-1.5 border-t border-slate-800/80">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tap to Open App Directly:</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <a
                      href={`intent://pay?pa=${encodeURIComponent(upiVpa)}&pn=AruClinic%20Healthcare&am=${bill.total}&tn=Invoice_${bill.id}&cu=INR#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-teal-300 font-bold flex items-center justify-center gap-1.5 transition-all shadow active:scale-95 min-h-[38px]"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-teal-400" />
                      GPay
                    </a>

                    <a
                      href={`intent://pay?pa=${encodeURIComponent(upiVpa)}&pn=AruClinic%20Healthcare&am=${bill.total}&tn=Invoice_${bill.id}&cu=INR#Intent;scheme=upi;package=com.phonepe.app;end`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-indigo-300 font-bold flex items-center justify-center gap-1.5 transition-all shadow active:scale-95 min-h-[38px]"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                      PhonePe
                    </a>

                    <a
                      href={`intent://pay?pa=${encodeURIComponent(upiVpa)}&pn=AruClinic%20Healthcare&am=${bill.total}&tn=Invoice_${bill.id}&cu=INR#Intent;scheme=upi;package=net.one97.paytm;end`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-cyan-300 font-bold flex items-center justify-center gap-1.5 transition-all shadow active:scale-95 min-h-[38px]"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                      Paytm
                    </a>

                    <a
                      href={upiUrl}
                      className="p-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:brightness-110 text-white font-bold flex items-center justify-center gap-1.5 transition-all shadow active:scale-95 min-h-[38px]"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-white" />
                      Any UPI App
                    </a>
                  </div>
                </div>

                <div className="space-y-1 text-left pt-2 border-t border-slate-800/80">
                  <label className="text-[11px] font-bold text-slate-300 block">12-Digit UPI Transaction UTR / Ref *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 423981049281"
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    className="w-full p-3 rounded-2xl glass-input text-xs font-mono font-bold"
                  />
                </div>
              </div>
            )}

            {/* Cash at Desk View */}
            {method === 'cash' && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2 text-slate-300 animate-fade-in">
                <p className="font-extrabold text-amber-300 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Front Desk Cash Payment Instructions
                </p>
                <p>1. Submit your cash payment request below.</p>
                <p>2. Hand ₹{bill.total} cash to Receptionist at AruClinic Front Desk.</p>
                <p>3. Receptionist will instantly verify receipt and clear your invoice.</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-teal-600 font-extrabold text-white shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {loading
                ? 'Processing Payment...'
                : method === 'upi'
                ? `Confirm UPI Payment (₹${bill.total})`
                : `Submit Cash Request (₹${bill.total})`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
