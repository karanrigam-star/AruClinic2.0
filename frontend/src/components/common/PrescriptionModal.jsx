import React from 'react';
import { X, FileText, Download, Printer, ShieldCheck, Stethoscope } from 'lucide-react';
import api from '../../services/api';

export default function PrescriptionModal({ rx, isOpen, onClose }) {
  if (!isOpen || !rx) return null;

  const handleDownloadPdf = async () => {
    try {
      const response = await api.get(`/prescriptions/${rx.id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `AruClinic_Prescription_${rx.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading prescription PDF:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
      <div className="relative w-full max-w-md glass-panel rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto no-scrollbar">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Printable Document Header */}
        <div className="text-center space-y-2 border-b border-slate-700/60 pb-4">
          <div className="flex items-center justify-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white">
              <Stethoscope className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-base tracking-tight text-white">AruClinic 2.0</span>
          </div>
          <p className="text-[11px] text-slate-400">Official Electronic Prescription Record</p>
          <p className="text-[10px] text-brand-400 font-mono">Prescription ID: #{rx.id} • Date: {rx.prescriptionDate}</p>
        </div>

        {/* Doctor & Patient Info */}
        <div className="grid grid-cols-2 gap-3 text-xs p-3 rounded-2xl glass-card">
          <div>
            <p className="text-[10px] text-slate-400 font-semibold">ATTENDING DOCTOR</p>
            <p className="font-bold text-white">Dr. {rx.doctor?.user?.firstName} {rx.doctor?.user?.lastName}</p>
            <p className="text-brand-300 text-[11px]">{rx.doctor?.department}</p>
          </div>

          <div>
            <p className="text-[10px] text-slate-400 font-semibold">PATIENT NAME</p>
            <p className="font-bold text-white">{rx.patient?.user?.firstName} {rx.patient?.user?.lastName}</p>
            <p className="text-slate-300 text-[11px]">Gender: {rx.patient?.gender || 'N/A'}</p>
          </div>
        </div>

        {/* Diagnosis & Advice */}
        {rx.diagnosis && (
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-slate-300">Clinical Diagnosis</p>
            <div className="p-3 rounded-xl bg-slate-800/40 text-slate-200 border border-slate-700/40 font-medium">
              {rx.diagnosis}
            </div>
          </div>
        )}

        {/* Prescribed Medications */}
        <div className="space-y-2 text-xs">
          <p className="font-semibold text-slate-300">Prescribed Medications</p>
          <div className="space-y-2">
            {rx.items?.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl glass-card flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">{item.medicineName}</p>
                  <p className="text-[11px] text-brand-300">{item.dosage}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                  {item.durationDays} Days
                </span>
              </div>
            ))}
          </div>
        </div>

        {rx.advice && (
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-slate-300">Doctor Advice</p>
            <p className="text-slate-400 italic">"{rx.advice}"</p>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            onClick={handleDownloadPdf}
            className="w-1/2 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 font-bold text-white text-xs flex items-center justify-center gap-2 shadow-lg"
          >
            <Download className="w-4 h-4 text-white" />
            Download PDF
          </button>

          <button
            onClick={handlePrint}
            className="w-1/2 py-3 rounded-xl glass-card font-bold text-white text-xs flex items-center justify-center gap-2 hover:bg-slate-800 border border-slate-700"
          >
            <Printer className="w-4 h-4 text-brand-400" />
            Print Record
          </button>
        </div>
      </div>
    </div>
  );
}
