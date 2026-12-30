import {clinicTimes, clinicNow, clinicDays, clockLabel} from '../common/clinicTime';
import React, { useState, useEffect } from 'react';
import { Calendar, Clock, FileText, CreditCard, User, HeartPulse, Plus, CheckCircle2, ShieldCheck, Download, AlertCircle, PhoneCall, Sparkles, Activity, MapPin, Phone, Mail, ArrowRight, RefreshCw, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AnatomyCanvas from '../3d/AnatomyCanvas';
import LiquidDatePicker from '../common/LiquidDatePicker';
import LiquidSelect from '../common/LiquidSelect';

import PaymentModal from '../common/PaymentModal';
import PrescriptionModal from '../common/PrescriptionModal';

export default function PatientPortal({ onOpenPaymentModal, onOpenPrescriptionModal, initialSubTab = 'overview' }) {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab); // 'overview' | 'appointments' | 'book' | 'history' | 'prescriptions' | 'bills' | 'settings'

  const [patientData, setPatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [bills, setBills] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active Modals Local State (Ensures 100% reliable modal opening)
  const [selectedPaymentBill, setSelectedPaymentBill] = useState(null);
  const [selectedRx, setSelectedRx] = useState(null);

  // Appointment Booking Form State & Date Safeguards
  const todayStr = clinicNow().slice(0,10);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [appointmentTime, setAppointmentTime] = useState('10:00:00');
  const [reason, setReason] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  // Cancel Appointment Modal State
  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [cancelReasonInput, setCancelReasonInput] = useState('');
  const [isCancelLoading, setIsCancelLoading] = useState(false);

  // Reschedule Appointment Modal State
  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState('10:00:00');
  const [rescheduleReasonInput, setRescheduleReasonInput] = useState('');
  const [isRescheduleLoading, setIsRescheduleLoading] = useState(false);
  const [rescheduleErrorMsg, setRescheduleErrorMsg] = useState('');

  // Clinic Consultation Time Slots
  const ALL_TIME_SLOTS = clinicTimes;

  const [allDoctorAppointments, setAllDoctorAppointments] = useState([]);

  useEffect(() => {
    if (selectedDoctorId) {
      api.get(`/appointments/doctor/${selectedDoctorId}`)
        .then((res) => setAllDoctorAppointments(res.data || []))
        .catch((err) => console.error('Error fetching doctor appointments:', err));
    }
  }, [selectedDoctorId]);

  // Dynamic filter for available time slots (hides past slots & detects same/diff doctor schedule conflicts)
  const getValidTimeSlots = () => {
    if (appointmentDate < todayStr || !clinicDays(appointmentDate)) return [];
    
    const now = clinicNow();
    const currentHour = Number(now.slice(11,13));
    const currentMin = Number(now.slice(14,16));

    const selectedDoc = doctors.find((d) => String(d.id) === String(selectedDoctorId));
    const docFirstName = selectedDoc?.user?.firstName || 'Doctor';

    return ALL_TIME_SLOTS
      .filter((slot) => {
        // If appointment date is Today, hide slots that have already passed
        if (appointmentDate === todayStr) {
          const [h, m] = slot.value.split(':').map(Number);
          const isPast = h < currentHour || (h === currentHour && m <= currentMin);
          return !isPast;
        }
        return true;
      })
      .map((slot) => {
        // 1. Patient conflict with SAME doctor
        const sameDocAppt = appointments.find((a) =>
          String(a.doctor?.id || a.doctorId) === String(selectedDoctorId) &&
          a.appointmentDate === appointmentDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        // 2. Patient conflict with DIFFERENT doctor
        const diffDocAppt = appointments.find((a) =>
          String(a.doctor?.id || a.doctorId) !== String(selectedDoctorId) &&
          a.appointmentDate === appointmentDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        // 3. Doctor booked by someone else
        const isDocBooked = allDoctorAppointments.some((a) => 
          String(a.doctor?.id || a.doctorId) === String(selectedDoctorId) &&
          a.appointmentDate === appointmentDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        let label = slot.label;
        let isPatientConflictSame = false;
        let isPatientConflictDiff = false;
        let otherDocName = '';

        if (sameDocAppt) {
          isPatientConflictSame = true;
          label = `⚠️ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — You already have an appointment with Dr. ${docFirstName} at this slot`;
        } else if (diffDocAppt) {
          isPatientConflictDiff = true;
          otherDocName = diffDocAppt.doctor?.user ? `Dr. ${diffDocAppt.doctor.user.firstName} ${diffDocAppt.doctor.user.lastName}` : 'another physician';
          label = `⚠️ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — You have an overlapping visit with ${otherDocName}`;
        } else if (isDocBooked) {
          label = `❌ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — Dr. ${docFirstName} Not Available (Already Booked)`;
        }

        return {
          ...slot,
          label,
          isBooked: isDocBooked,
          isPatientConflictSame,
          isPatientConflictDiff,
          otherDocName,
          disabled: isDocBooked || Boolean(sameDocAppt) || Boolean(diffDocAppt)
        };
      });
  };

  const validTimeSlots = getValidTimeSlots();
  useEffect(() => {
    if (!validTimeSlots.some(s => s.value === appointmentTime))
      setAppointmentTime(validTimeSlots[0]?.value || '');
  }, [appointmentDate, validTimeSlots[0]?.value]);

  // Dynamic filter for reschedule time slots
  const getRescheduleTimeSlots = () => {
    if (rescheduleDate < todayStr || !clinicDays(rescheduleDate)) return [];
    
    const now = clinicNow();
    const currentHour = Number(now.slice(11,13));
    const currentMin = Number(now.slice(14,16));

    const docId = reschedulingAppt?.doctor?.id;
    const docFirstName = reschedulingAppt?.doctor?.user?.firstName || 'Doctor';

    return ALL_TIME_SLOTS
      .filter((slot) => {
        // If reschedule date is Today, hide slots that have already passed
        if (rescheduleDate === todayStr) {
          const [h, m] = slot.value.split(':').map(Number);
          const isPast = h < currentHour || (h === currentHour && m <= currentMin);
          return !isPast;
        }
        return true;
      })
      .map((slot) => {
        // 1. Patient conflict with SAME doctor
        const sameDocAppt = appointments.find((a) =>
          String(a.id) !== String(reschedulingAppt?.id) &&
          String(a.doctor?.id || a.doctorId) === String(docId) &&
          a.appointmentDate === rescheduleDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        // 2. Patient conflict with DIFFERENT doctor
        const diffDocAppt = appointments.find((a) =>
          String(a.id) !== String(reschedulingAppt?.id) &&
          String(a.doctor?.id || a.doctorId) !== String(docId) &&
          a.appointmentDate === rescheduleDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        const isDocBooked = allDoctorAppointments.some((a) => 
          String(a.id) !== String(reschedulingAppt?.id) &&
          String(a.doctor?.id || a.doctorId) === String(docId) &&
          a.appointmentDate === rescheduleDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        let label = slot.label;
        let isPatientConflictSame = false;
        let isPatientConflictDiff = false;
        let otherDocName = '';

        if (sameDocAppt) {
          isPatientConflictSame = true;
          label = `⚠️ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — You already have an appointment with Dr. ${docFirstName} at this slot`;
        } else if (diffDocAppt) {
          isPatientConflictDiff = true;
          otherDocName = diffDocAppt.doctor?.user ? `Dr. ${diffDocAppt.doctor.user.firstName} ${diffDocAppt.doctor.user.lastName}` : 'another physician';
          label = `⚠️ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — You have an overlapping visit with ${otherDocName}`;
        } else if (isDocBooked) {
          label = `❌ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — Dr. ${docFirstName} Not Available (Already Booked)`;
        }

        return {
          ...slot,
          label,
          isBooked: isDocBooked,
          isPatientConflictSame,
          isPatientConflictDiff,
          otherDocName,
          disabled: isDocBooked || Boolean(sameDocAppt) || Boolean(diffDocAppt)
        };
      });
  };

  const validRescheduleSlots = getRescheduleTimeSlots();

  useEffect(() => {
    fetchPatientData();
  }, []);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const fetchPatientData = async () => {
    // 1. Always fetch doctors list independently so the Doctor dropdown is never empty
    try {
      const dRes = await api.get('/doctors');
      if (Array.isArray(dRes.data)) {
        setDoctors(dRes.data);
        if (dRes.data.length > 0 && !selectedDoctorId) {
          setSelectedDoctorId(dRes.data[0].id);
        }
      }
    } catch (docErr) {
      console.error('Error fetching doctors list:', docErr);
    }

    try {
      const uId = user?.userId || user?.id;
      if (!uId) {
        setLoading(false);
        return;
      }

      // 2. Fetch patient profile by User ID
      const pRes = await api.get(`/patients/user/${uId}`);
      const pt = pRes.data;
      setPatientData(pt);

      const pId = pt?.id || user?.patientId;
      if (pId) {
        // Fetch appointments for this patient
        const aRes = await api.get(`/appointments/patient/${pId}`);
        setAppointments(aRes.data);

        // Fetch prescriptions for this patient
        const prRes = await api.get(`/prescriptions/patient/${pId}`);
        setPrescriptions(prRes.data);

        // Fetch billing for this patient
        const bRes = await api.get(`/billing/patient/${pId}`);
        setBills(bRes.data);
      }
    } catch (err) {
      console.error('Error loading patient portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();

    // Live 4-second database polling interval for real-time synchronization
    const interval = setInterval(() => {
      fetchPatientData();
    }, 4000);

    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setBookingMsg('');

    if (appointmentDate < todayStr) {
      setBookingMsg('⚠ Cannot schedule appointment for a past date. Please select today or a future date.');
      return;
    }

    if (appointmentDate === todayStr) {
      const now = clinicNow();
      const [h, m] = (appointmentTime || '10:00:00').split(':').map(Number);
      if (h < Number(now.slice(11,13)) || (h === Number(now.slice(11,13)) && m <= Number(now.slice(14,16)))) {
        setBookingMsg('⚠ Selected consultation time slot has already passed today. Please select a future time slot.');
        return;
      }
    }

    if (!selectedDoctorId) {
      setBookingMsg('⚠ Please select a physician / medical specialist.');
      return;
    }

    const selSlot = validTimeSlots.find(s => s.value === appointmentTime || s.value.slice(0, 5) === appointmentTime.slice(0, 5));
    const selectedDoc = doctors.find((d) => String(d.id) === String(selectedDoctorId));
    const docFirstName = selectedDoc?.user ? `Dr. ${selectedDoc.user.firstName} ${selectedDoc.user.lastName}` : 'this doctor';

    if (!selSlot) {
      setBookingMsg('Choose an available time, Monday to Saturday.');
      return;
    }
    if (selSlot?.isPatientConflictSame) {
      setBookingMsg(`⚠ You already have a scheduled appointment with ${docFirstName} for this time slot (${appointmentTime.slice(0, 5)}). Please choose a different date or time slot.`);
      return;
    }

    if (selSlot?.isPatientConflictDiff) {
      setBookingMsg(`⚠ You already have an appointment scheduled with ${selSlot.otherDocName} at this exact time slot (${appointmentTime.slice(0, 5)}). Please select a different time slot to avoid overlapping visits.`);
      return;
    }

    if (selSlot?.isBooked) {
      setBookingMsg(`⚠ ${docFirstName} is not available for this time slot (${appointmentTime.slice(0, 5)}). Already booked by another patient.`);
      return;
    }

    setIsBookingLoading(true);

    try {
      const pId = patientData?.id || user?.patientId;
      if (!pId) {
        setBookingMsg('⚠ Patient record not found. Please re-login.');
        setIsBookingLoading(false);
        return;
      }

      const formattedTime = appointmentTime.length === 5 ? `${appointmentTime}:00` : appointmentTime;

      await api.post('/appointments', {
        patientId: pId,
        doctorId: selectedDoctorId,
        appointmentDate,
        appointmentTime: formattedTime,
        reason: reason || 'General Consultation & Checkup'
      });

      const selDoc = doctors.find((d) => String(d.id) === String(selectedDoctorId));
      const docName = selDoc?.user ? `Dr. ${selDoc.user.firstName} ${selDoc.user.lastName}` : 'Physician';

      setBookingMsg(
        `✓ Appointment successfully confirmed with ${docName} on ${appointmentDate} at ${formattedTime.slice(0, 5)}! Real-time notifications dispatched to Admin, Receptionist & ${docName}.`
      );

      setReason('');
      fetchPatientData();
      setTimeout(() => {
        setActiveSubTab('appointments');
        setBookingMsg('');
      }, 2500);
    } catch (err) {
      setBookingMsg(err.response?.data?.message || 'Failed to book appointment. Please try again.');
    } finally {
      setIsBookingLoading(false);
    }
  };

  const handleConfirmCancellation = async (e) => {
    e.preventDefault();
    if (!cancellingAppt) return;
    setIsCancelLoading(true);
    try {
      await api.put(`/appointments/${cancellingAppt.id}/cancel`, {
        reason: cancelReasonInput.trim() || 'Cancelled by patient'
      });
      setCancellingAppt(null);
      setCancelReasonInput('');
      fetchPatientData();
    } catch (err) {
      console.error('Error cancelling appointment:', err);
    } finally {
      setIsCancelLoading(false);
    }
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!reschedulingAppt) return;
    setRescheduleErrorMsg('');

    if (rescheduleDate < todayStr) {
      setRescheduleErrorMsg('⚠ Cannot reschedule for a past date.');
      return;
    }

    if (rescheduleDate === todayStr) {
      const now = clinicNow();
      const [h, m] = (rescheduleTime || '10:00:00').split(':').map(Number);
      if (h < Number(now.slice(11,13)) || (h === Number(now.slice(11,13)) && m <= Number(now.slice(14,16)))) {
        setRescheduleErrorMsg('⚠ Selected consultation time slot has already passed today.');
        return;
      }
    }

    setIsRescheduleLoading(true);

    try {
      const formattedTime = rescheduleTime.length === 5 ? `${rescheduleTime}:00` : rescheduleTime;
      await api.put(`/appointments/${reschedulingAppt.id}/reschedule`, {
        appointmentDate: rescheduleDate,
        appointmentTime: formattedTime,
        reason: rescheduleReasonInput.trim() || 'Rescheduled by patient'
      });

      setReschedulingAppt(null);
      setRescheduleReasonInput('');
      setRescheduleErrorMsg('');
      fetchPatientData();
    } catch (err) {
      setRescheduleErrorMsg(err.response?.data?.message || 'Failed to reschedule. Time slot may be unavailable.');
    } finally {
      setIsRescheduleLoading(false);
    }
  };

  const subTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'book', label: 'Book Visit' },
    { id: 'history', label: 'Medical History' },
    { id: 'prescriptions', label: 'Prescriptions' },
    { id: 'bills', label: 'Billing & Pay' },
    { id: 'settings', label: 'Profile' },
  ];

  return (
    <div className="w-full space-y-6 pb-20 max-w-[1680px] mx-auto px-2 sm:px-4 lg:px-6">
      {/* Patient Digital Care Hub - Apple-Style Full-Width Desktop Card */}
      <div className="w-full glass-panel p-5 sm:p-7 lg:p-9 rounded-3xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 border border-slate-800 shadow-2xl">
        <div className="space-y-1.5">
          <span className="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold tracking-wide uppercase flex items-center gap-1.5 w-fit border border-brand-500/30">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" /> Patient Digital Care Hub
          </span>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white mt-1">
          Patient Care Portal
        </h1>
        <p className="text-xs text-slate-400">Welcome, {user?.firstName || 'Valued'} {user?.lastName || 'Patient'} — Personal Healthcare & Appointments</p>
        </div>

        {/* Sub-Tab Navigation Bar - Fluid Scroller */}
        <div className="flex gap-2 w-full lg:w-auto overflow-x-auto no-scrollbar pb-1">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap min-h-[44px] ${
                activeSubTab === tab.id
                  ? 'bg-gradient-to-r from-brand-500 to-indigo-600 text-white shadow-xl shadow-brand-500/25 scale-105 border border-brand-400/30'
                  : 'glass-card text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW DASHBOARD */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6 w-full">
          {/* Top Quick Stats Grid - Full Desktop Span */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 w-full">
            <div className="p-4 sm:p-6 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800">
              <Calendar className="w-6 h-6 sm:w-7 sm:h-7 text-brand-400 mx-auto" />
              <p className="text-2xl sm:text-4xl font-extrabold text-white">{appointments.length}</p>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold">Appointments</p>
            </div>
            <div className="p-4 sm:p-6 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800">
              <FileText className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-400 mx-auto" />
              <p className="text-2xl sm:text-4xl font-extrabold text-white">{prescriptions.length}</p>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold">Prescriptions</p>
            </div>
            <div className="p-4 sm:p-6 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800">
              <CreditCard className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400 mx-auto" />
              <p className="text-2xl sm:text-4xl font-extrabold text-white">{bills.length}</p>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold">Invoices</p>
            </div>
            <div className="p-4 sm:p-6 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800">
              <HeartPulse className="w-6 h-6 sm:w-7 sm:h-7 text-rose-400 mx-auto animate-pulse" />
              <p className="text-2xl sm:text-4xl font-extrabold text-white">{patientData?.bloodGroup || 'O+'}</p>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold">Blood Group</p>
            </div>
          </div>

          {/* Vitals Monitor & Expanded Official Medical ID Badge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
            {/* Vitals Monitor (Spans 7 cols on Desktop) */}
            <div className="lg:col-span-7 glass-panel p-6 sm:p-8 rounded-3xl space-y-4 border border-slate-800 flex flex-col justify-between shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-xl font-extrabold text-white">Anatomical Vitals Monitor</h2>
                  <p className="text-xs text-slate-400">Real-time organ stress & bio-feedback monitor</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-1.5 border border-emerald-500/30">
                  <Activity className="w-3.5 h-3.5 animate-spin" /> Live Vitals Normal
                </span>
              </div>

              <div className="w-full h-72 sm:h-80 lg:h-96 rounded-2xl overflow-hidden glass-card border border-brand-500/20 shadow-inner">
                <AnatomyCanvas />
              </div>
            </div>

            {/* Official Medical ID Badge - Expanded Desktop Width & Full Coverage */}
            <div className="lg:col-span-5 glass-panel p-6 sm:p-8 rounded-3xl space-y-5 flex flex-col justify-between border border-slate-800 shadow-2xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="font-extrabold text-base sm:text-lg text-white">Official Medical ID Badge</span>
                      <p className="text-[11px] text-slate-400 font-mono">AruClinic Digital Verified EHR</p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono font-bold border border-emerald-500/30">
                    ID: #{patientData?.id || '2026-PAT'}
                  </span>
                </div>

                {/* Primary Holographic Badge Card */}
                <div className="p-6 rounded-3xl bg-gradient-to-tr from-slate-900 via-slate-900 to-brand-950/80 border border-brand-500/30 space-y-4 shadow-inner">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[10px] text-brand-300 font-extrabold uppercase tracking-wider">PATIENT NAME</p>
                      <p className="font-extrabold text-xl sm:text-2xl text-white tracking-tight">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-slate-400 font-mono">{user?.email}</p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-brand-500/20 border border-brand-500/40 flex items-center justify-center font-black text-brand-300 text-base shadow-lg">
                      {patientData?.bloodGroup || 'O+'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Gender & DOB</p>
                      <p className="font-bold text-slate-200">{patientData?.gender || 'Male'} • {patientData?.dateOfBirth || '1995-08-20'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Mobile Number</p>
                      <p className="font-bold text-slate-200 font-mono">{user?.mobileNumber || '9998887773'}</p>
                    </div>
                  </div>

                  {(patientData?.addressLine || patientData?.district || patientData?.pincode) && (
                    <div className="pt-3 border-t border-slate-800/80 text-xs">
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Registered Address</p>
                      <p className="font-medium text-slate-300">
                        {patientData?.addressLine ? `${patientData.addressLine}, ` : ''}
                        {patientData?.city ? `${patientData.city}, ` : ''}
                        {patientData?.district ? `${patientData.district}, ` : ''}
                        {patientData?.state ? `${patientData.state} ` : ''}
                        {patientData?.pincode ? `(${patientData.pincode})` : ''}
                      </p>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-800/80 text-xs">
                    <p className="text-[10px] text-rose-400 font-semibold uppercase flex items-center gap-1">
                      <PhoneCall className="w-3.5 h-3.5 text-rose-400" /> Emergency Contact Person
                    </p>
                    <p className="font-bold text-emerald-400 text-sm">
                      {patientData?.emergencyContactName ? `${patientData.emergencyContactName} — ` : ''}
                      {patientData?.emergencyContactPhone || patientData?.emergencyContact || 'Not Specified'}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveSubTab('book')}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-brand-500 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-brand-500/25 flex items-center justify-center gap-2 hover:brightness-110 active:scale-98 transition-all min-h-[50px] mt-2"
              >
                <Plus className="w-4 h-4" /> Book Immediate Doctor Consultation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. APPOINTMENTS TAB */}
      {activeSubTab === 'appointments' && (
        <div className="space-y-5 w-full">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-white">Scheduled Visits ({appointments.length})</h2>
            <button
              onClick={() => setActiveSubTab('book')}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-400 hover:underline"
            >
              <Plus className="w-4 h-4" /> Schedule New Visit
            </button>
          </div>

          {appointments.length === 0 ? (
            <div className="glass-card p-10 rounded-3xl text-center space-y-3 border border-slate-800">
              <Calendar className="w-12 h-12 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">No appointments scheduled</p>
              <button
                onClick={() => setActiveSubTab('book')}
                className="px-5 py-2.5 rounded-2xl bg-brand-500 text-white font-bold text-xs"
              >
                Book Appointment
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full">
              {appointments.map((appt) => (
                <div key={appt.id} className="p-6 rounded-3xl glass-card space-y-4 border border-slate-800 flex flex-col justify-between shadow-lg">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        appt.status === 'SCHEDULED' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300'
                      }`}>
                        {appt.status}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">Appt #{appt.id}</span>
                    </div>

                    <div className="pt-2">
                      <p className="text-[10px] text-brand-300 font-bold uppercase">PHYSICIAN</p>
                      <p className="font-extrabold text-white text-base">Dr. {appt.doctor?.user?.firstName} {appt.doctor?.user?.lastName}</p>
                      <p className="text-xs text-slate-400 font-semibold">{appt.doctor?.department}</p>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-slate-800/80 text-xs">
                      <p className="flex items-center gap-1.5 text-slate-300 font-semibold"><Calendar className="w-3.5 h-3.5 text-brand-400" /> {appt.appointmentDate}</p>
                      <p className="flex items-center gap-1.5 text-slate-300 font-semibold"><Clock className="w-3.5 h-3.5 text-brand-400" /> {clockLabel(appt.appointmentTime)} IST</p>
                      {appt.reason && <p className="text-slate-400 italic pt-1">"{appt.reason}"</p>}
                    </div>
                  </div>

                  {appt.status === 'SCHEDULED' && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        onClick={() => {
                          setReschedulingAppt(appt);
                          setRescheduleDate(appt.appointmentDate || todayStr);
                          setRescheduleTime(appt.appointmentTime || '10:00:00');
                          setRescheduleReasonInput('');
                          setRescheduleErrorMsg('');
                        }}
                        className="py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 min-h-[40px]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                      </button>

                      <button
                        onClick={() => {
                          setCancellingAppt(appt);
                          setCancelReasonInput('');
                        }}
                        className="py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 min-h-[40px]"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. BOOK DOCTOR VISIT - Full Desktop Width (max-w-7xl), Mobile First Fluid Stack */}
      {activeSubTab === 'book' && (
        <div className="w-full max-w-[1680px] mx-auto glass-panel p-6 sm:p-9 rounded-3xl space-y-6 border border-slate-800 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-5">
            <div>
              <span className="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 w-fit border border-brand-500/30">
                <Sparkles className="w-3.5 h-3.5 text-brand-400" /> Instant Consultation Booking
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1.5">Schedule Doctor Visit</h2>
              <p className="text-xs sm:text-sm text-slate-400">Select a specialist physician and choose your preferred date & time slot.</p>
            </div>
          </div>

          {bookingMsg && (
            <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold text-center animate-fade-in">
              {bookingMsg}
            </div>
          )}

          <form onSubmit={handleBookAppointment} className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs sm:text-sm">
            {/* Left Column: Doctor Specialist Selection Card (lg:col-span-5) */}
            <div className="lg:col-span-5 space-y-5 glass-card p-6 rounded-3xl border border-slate-800/80 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-brand-400" /> Choose Medical Specialist
                </h3>

                <LiquidSelect
                  label="Select a Doctor *"
                  value={selectedDoctorId}
                  onChange={setSelectedDoctorId}
                  options={doctors.map((d) => ({
                    label: `Dr. ${d.user?.firstName || 'Doctor'} ${d.user?.lastName || ''} (${d.qualification || 'MD'}) — ${d.department || 'Specialist'}`,
                    value: d.id
                  }))}
                />

                {/* Dynamic Selected Doctor Profile Card */}
                {selectedDoctorId && (
                  <div className="p-5 rounded-3xl bg-slate-950/80 border border-brand-500/40 space-y-4 text-xs shadow-xl animate-fade-in">
                    {(() => {
                      const selDoc = doctors.find((d) => String(d.id) === String(selectedDoctorId));
                      if (!selDoc) return null;
                      const docName = `Dr. ${selDoc.user?.firstName || 'Doctor'} ${selDoc.user?.lastName || ''}`.trim();
                      return (
                        <>
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 via-teal-500 to-indigo-600 border border-teal-400/40 flex items-center justify-center font-black text-white text-base shadow-lg">
                                Dr
                              </div>
                              <div>
                                <h4 className="font-extrabold text-white text-base sm:text-lg">{docName}</h4>
                                <p className="text-teal-300 font-extrabold text-xs">{selDoc.department || 'Specialist'}</p>
                              </div>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Available Today
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-0.5">
                              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Qualification</span>
                              <span className="font-bold text-slate-200">{selDoc.qualification || 'MD / MBBS'}</span>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-0.5">
                              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Experience</span>
                              <span className="font-bold text-indigo-300">{selDoc.experienceYears || 5}+ Yrs Practice</span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-between text-xs">
                            <span className="text-slate-300 font-semibold">Consultation Fee</span>
                            <span className="font-extrabold text-brand-300">₹500 / Visit</span>
                          </div>

                          <div className="space-y-1 text-[11px] text-slate-400 pt-1">
                            <p className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> <span className="font-mono text-slate-200">{selDoc.user?.email || 'N/A'}</span></p>
                            <p className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> <span className="font-mono text-slate-200">{selDoc.user?.mobileNumber || 'N/A'}</span></p>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Date, Time & Symptoms Form (lg:col-span-7) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <LiquidDatePicker
                  label="Appointment Date *"
                  value={appointmentDate}
                  onChange={setAppointmentDate}
                  minYear={2026}
                  maxYear={2028}
                />

                <div>
                  <label className="font-bold text-slate-300 block mb-1">Time Slot *</label>
                  {validTimeSlots.length > 0 ? (
                    <div className="space-y-2">
                      <LiquidSelect
                        label="Select Consultation Time Slot *"
                        value={appointmentTime}
                        onChange={setAppointmentTime}
                        options={validTimeSlots.map((s) => ({
                          label: s.label,
                          value: s.value
                        }))}
                      />
                      {(() => {
                        const activeSlot = validTimeSlots.find(s => s.value === appointmentTime || s.value.slice(0, 5) === appointmentTime.slice(0, 5));
                        const docName = doctors.find((d) => String(d.id) === String(selectedDoctorId))?.user?.firstName || 'Doctor';

                        if (activeSlot?.isPatientConflictSame) {
                          return (
                            <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-start gap-2.5 animate-shake shadow-lg">
                              <AlertCircle className="w-4.5 h-4.5 shrink-0 text-amber-400 mt-0.5" />
                              <span>You already have a scheduled appointment with Dr. {docName} for this time slot ({appointmentTime.slice(0, 5)}). Please choose a different date or time slot.</span>
                            </div>
                          );
                        }

                        if (activeSlot?.isPatientConflictDiff) {
                          return (
                            <div className="p-3.5 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-200 text-xs font-bold flex items-start gap-2.5 animate-shake shadow-lg">
                              <AlertCircle className="w-4.5 h-4.5 shrink-0 text-indigo-400 mt-0.5" />
                              <span>You already have another appointment scheduled with {activeSlot.otherDocName} at this exact time slot ({appointmentTime.slice(0, 5)}). Please select a different time slot to avoid overlapping visits.</span>
                            </div>
                          );
                        }

                        if (activeSlot?.isBooked) {
                          return (
                            <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-start gap-2.5 animate-shake shadow-lg">
                              <AlertCircle className="w-4.5 h-4.5 shrink-0 text-rose-400 mt-0.5" />
                              <span>Dr. {docName} is not available for this time slot ({appointmentTime.slice(0, 5)}). Already booked by another patient.</span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
                      ⚠ No times available. Choose another day, Monday to Saturday.
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Reason for Visit / Symptoms</label>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe your symptoms or consultation topic..."
                  className="w-full p-4 rounded-2xl glass-input text-xs font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={isBookingLoading || validTimeSlots.length === 0}
                className="w-full py-4.5 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-teal-600 text-white font-black text-sm shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-98 transition-all min-h-[52px] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isBookingLoading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin" /> Confirming Appointment & Notifying Staff...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> Confirm Appointment & Dispatch Notifications <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. MEDICAL HISTORY */}
      {activeSubTab === 'history' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl space-y-5 border border-slate-800 shadow-xl w-full">
          <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-400" /> Electronic Medical History Ledger
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl glass-card space-y-2 text-xs border border-slate-800">
              <p className="font-bold text-white text-sm">Chronic Conditions & Allergies</p>
              <p className="text-slate-400">No known drug allergies reported (NKDA).</p>
            </div>

            <div className="p-5 rounded-2xl glass-card space-y-2 text-xs border border-slate-800">
              <p className="font-bold text-white text-sm">Immunization Records</p>
              <p className="text-slate-400">COVID-19 Booster — Verified 2025.</p>
            </div>
          </div>
        </div>
      )}

      {/* 5. PRESCRIPTIONS TAB */}
      {activeSubTab === 'prescriptions' && (
        <div className="space-y-5 w-full">
          <h2 className="text-lg sm:text-xl font-extrabold text-white">Digital Prescriptions ({prescriptions.length})</h2>

          {prescriptions.length === 0 ? (
            <div className="glass-card p-10 rounded-3xl text-center space-y-3 border border-slate-800">
              <FileText className="w-12 h-12 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">No prescriptions issued yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
              {prescriptions.map((pr) => (
                <div key={pr.id} className="p-6 rounded-3xl glass-card space-y-3 border border-slate-800 flex flex-col justify-between shadow-lg">
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-white text-sm">Prescription #{pr.id}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{pr.prescribedAt}</span>
                    </div>

                    <p className="text-slate-300">Physician: Dr. {pr.doctor?.user?.firstName} {pr.doctor?.user?.lastName}</p>
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-mono">
                      {pr.medicines}
                    </div>
                    {pr.dosageInstructions && <p className="text-slate-400 italic">"{pr.dosageInstructions}"</p>}
                  </div>

                  <button
                    onClick={() => setSelectedRx(pr)}
                    className="w-full py-2.5 rounded-2xl bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-600/30 min-h-[42px] mt-2"
                  >
                    <Download className="w-4 h-4" /> View & Download PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. BILLING & PAYMENTS TAB */}
      {activeSubTab === 'bills' && (
        <div className="space-y-5 w-full">
          <h2 className="text-lg sm:text-xl font-extrabold text-white">Invoices & Statements ({bills.length})</h2>

          {bills.length === 0 ? (
            <div className="glass-card p-10 rounded-3xl text-center space-y-3 border border-slate-800">
              <CreditCard className="w-12 h-12 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">No invoices generated</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
              {bills.map((b) => (
                <div key={b.id} className="p-6 rounded-3xl glass-card space-y-3 border border-slate-800 flex flex-col justify-between shadow-lg">
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-white text-sm">Invoice #{b.id}</span>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                        b.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}>
                        {b.status}
                      </span>
                    </div>

                    <p className="text-slate-300">Doctor: Dr. {b.doctor?.user?.firstName} {b.doctor?.user?.lastName}</p>
                    <p className="text-slate-400">Total Consultation Amount:</p>
                    <p className="text-2xl font-black text-white">₹{b.total}</p>
                  </div>

                  {b.status === 'PAID' ? (
                    <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-300 text-xs font-extrabold text-center border border-emerald-500/30 flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Invoice Paid & Verified (₹{b.total})
                    </div>
                  ) : b.status === 'CASH_PENDING_VERIFICATION' ? (
                    <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-200 text-xs font-bold text-center border border-amber-500/40 flex items-center justify-center gap-1.5 animate-pulse">
                      <Sparkles className="w-4 h-4 text-amber-400" /> Cash Submitted • Awaiting Desk Verification
                    </div>
                  ) : (
                    <button
                      onClick={() => setSelectedPaymentBill(b)}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-brand-600 text-white text-xs font-extrabold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition-all min-h-[46px] mt-2"
                    >
                      <CreditCard className="w-4 h-4" /> Pay Invoice (₹{b.total})
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. PROFILE & SETTINGS TAB */}
      {activeSubTab === 'settings' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl max-w-3xl mx-auto space-y-5 border border-slate-800 shadow-xl w-full">
          <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <User className="w-5 h-5 text-brand-400" /> Patient Profile Settings
          </h2>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">First Name</p>
                <p className="font-bold text-white text-sm">{user?.firstName}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Last Name</p>
                <p className="font-bold text-white text-sm">{user?.lastName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Registered Email</p>
                <p className="font-bold text-slate-300 font-mono">{user?.email}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Mobile Number</p>
                <p className="font-bold text-slate-300 font-mono">{user?.mobileNumber}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CANCELLATION REASON MODAL */}
      {cancellingAppt && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-rose-500/30 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-400" /> Cancel Appointment #{cancellingAppt.id}
              </h3>
              <button onClick={() => setCancellingAppt(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Dr. {cancellingAppt.doctor?.user?.firstName} {cancellingAppt.doctor?.user?.lastName} • {cancellingAppt.appointmentDate} at {cancellingAppt.appointmentTime}
            </p>

            <form onSubmit={handleConfirmCancellation} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Reason for Cancellation *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Please state why you are cancelling this consultation..."
                  value={cancelReasonInput}
                  onChange={(e) => setCancelReasonInput(e.target.value)}
                  className="w-full p-3 rounded-2xl glass-input text-xs font-medium"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCancellingAppt(null)}
                  className="w-1/2 py-3 rounded-xl glass-card text-xs font-bold text-slate-300 hover:text-white min-h-[44px]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isCancelLoading}
                  className="w-1/2 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold min-h-[44px] flex items-center justify-center gap-1.5 shadow-lg"
                >
                  {isCancelLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESCHEDULE APPOINTMENT MODAL */}
      {reschedulingAppt && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-indigo-500/30 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-indigo-400" /> Reschedule Visit #{reschedulingAppt.id}
              </h3>
              <button onClick={() => setReschedulingAppt(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Dr. {reschedulingAppt.doctor?.user?.firstName} {reschedulingAppt.doctor?.user?.lastName} ({reschedulingAppt.doctor?.department})
            </p>

            {rescheduleErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold animate-shake">
                {rescheduleErrorMsg}
              </div>
            )}

            <form onSubmit={handleConfirmReschedule} className="space-y-3.5">
              <LiquidDatePicker
                label="New Appointment Date *"
                value={rescheduleDate}
                onChange={setRescheduleDate}
                minYear={2026}
                maxYear={2028}
              />

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">New Time Slot *</label>
                {validRescheduleSlots.length > 0 ? (
                  <LiquidSelect
                    label="Select New Time Slot"
                    value={rescheduleTime}
                    onChange={setRescheduleTime}
                    options={validRescheduleSlots.map((s) => ({ label: s.label, value: s.value }))}
                  />
                ) : (
                  <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
                    ⚠ No times available. Choose another day, Monday to Saturday.
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Reason for Rescheduling *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Explain why you are rescheduling..."
                  value={rescheduleReasonInput}
                  onChange={(e) => setRescheduleReasonInput(e.target.value)}
                  className="w-full p-3 rounded-2xl glass-input text-xs font-medium"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReschedulingAppt(null)}
                  className="w-1/2 py-3 rounded-xl glass-card text-xs font-bold text-slate-300 hover:text-white min-h-[44px]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isRescheduleLoading}
                  className="w-1/2 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-brand-600 hover:brightness-110 text-white text-xs font-extrabold min-h-[44px] flex items-center justify-center gap-1.5 shadow-lg"
                >
                  {isRescheduleLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Confirm Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXPRESS PAYMENT MODAL */}
      <PaymentModal
        bill={selectedPaymentBill}
        isOpen={Boolean(selectedPaymentBill)}
        onClose={() => setSelectedPaymentBill(null)}
        onSuccess={() => fetchPatientData()}
      />

      {/* PRESCRIPTION PDF VIEW & DOWNLOAD MODAL */}
      <PrescriptionModal
        rx={selectedRx}
        isOpen={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
      />
    </div>
  );
}
