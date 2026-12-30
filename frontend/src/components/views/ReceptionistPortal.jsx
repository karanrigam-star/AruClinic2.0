import { withGuestContact, withGuestAppointment, GuestContact } from '../common/GuestContact';
import React, { useState, useEffect } from 'react';
import { CreditCard, UserPlus, CheckCircle, Search, FileText, Calendar, DollarSign, Activity, User, Phone, ShieldCheck, Plus, Sparkles, Stethoscope, Clock, AlertCircle, CheckCircle2, UserCheck, ArrowRight, RefreshCw, ChevronRight, MapPin, X, Lock, Eye, EyeOff, Mail } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LiquidSelect from '../common/LiquidSelect';
import LiquidDatePicker from '../common/LiquidDatePicker';

export default function ReceptionistPortal() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('book'); // 'book' | 'overview' | 'checkin' | 'billing' | 'reports'

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);

  // ================= BOOK APPOINTMENT FORM STATE =================
  const [apptSelectedSpecialty, setApptSelectedSpecialty] = useState('All Specialties');
  const [apptSelectedDoctorId, setApptSelectedDoctorId] = useState('');
  const [apptSelectedPatientId, setApptSelectedPatientId] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [isSearchingDb, setIsSearchingDb] = useState(false);
  const [isRegisteringNewPatient, setIsRegisteringNewPatient] = useState(false);

  // New Patient Registration Sub-Form (Within Booking Flow)
  const [newPatientFirstName, setNewPatientFirstName] = useState('');
  const [newPatientLastName, setNewPatientLastName] = useState('');
  const [newPatientEmail, setNewPatientEmail] = useState('');
  const [newPatientMobile, setNewPatientMobile] = useState('');
  const [newPatientGender, setNewPatientGender] = useState('Male');
  const [newPatientBloodGroup, setNewPatientBloodGroup] = useState('O+');
  const [newPatientDob, setNewPatientDob] = useState('1995-08-20');
  const [regInlineMsg, setRegInlineMsg] = useState('');
  const [isRegInlineLoading, setIsRegInlineLoading] = useState(false);

  // Schedule & Reason
  const [apptDate, setApptDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [apptTime, setApptTime] = useState('10:00:00');
  const [apptReason, setApptReason] = useState('General Consultation & Checkup');

  // Booking Feedback
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState('');
  const [bookingErrorMsg, setBookingErrorMsg] = useState('');
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  // Clinic Consultation Time Slots & Today Date String
  const todayStr = new Date().toISOString().split('T')[0];
  const ALL_TIME_SLOTS = [
    { label: '09:00 AM (Morning Slot)', value: '09:00:00' },
    { label: '10:00 AM (Morning Slot)', value: '10:00:00' },
    { label: '11:30 AM (Morning Slot)', value: '11:30:00' },
    { label: '02:00 PM (Afternoon Slot)', value: '14:00:00' },
    { label: '03:30 PM (Afternoon Slot)', value: '15:30:00' },
    { label: '05:00 PM (Evening Slot)', value: '17:00:00' },
    { label: '06:30 PM (Evening Slot)', value: '18:30:00' },
  ];

  // Filter time slots for receptionist booking (hides past time slots completely when date is Today)
  const getValidRecepTimeSlots = () => {
    if (apptDate < todayStr) return [];
    
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    const selectedDoc = doctors.find((d) => String(d.id) === String(apptSelectedDoctorId));
    const docFirstName = selectedDoc?.user?.firstName || 'Doctor';

    return ALL_TIME_SLOTS
      .filter((slot) => {
        // If apptDate is Today, hide slots that have already passed
        if (apptDate === todayStr) {
          const [h, m] = slot.value.split(':').map(Number);
          const isPast = h < currentHour || (h === currentHour && m <= currentMin);
          return !isPast;
        }
        return true;
      })
      .map((slot) => {
        const isBooked = appointments.some((a) => 
          String(a.doctor?.id || a.doctorId) === String(apptSelectedDoctorId) &&
          a.appointmentDate === apptDate &&
          String(a.appointmentTime).slice(0, 5) === slot.value.slice(0, 5) &&
          a.status === 'SCHEDULED'
        );

        let label = slot.label;
        if (isBooked) {
          label = `❌ ${slot.label.split(' ')[0]} ${slot.label.split(' ')[1]} — Dr. ${docFirstName} Not Available (Already Booked)`;
        }

        return {
          ...slot,
          label,
          isBooked,
          disabled: isBooked
        };
      });
  };

  const validRecepTimeSlots = getValidRecepTimeSlots();

  // ================= WALK-IN & BILLING FORM STATE =================
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [gender, setGender] = useState('Male');
  const [dateOfBirth, setDateOfBirth] = useState('1995-08-20');

  // Password State & Validation for Walk-In Registration
  const [walkInPassword, setWalkInPassword] = useState('Patient#2026');
  const [showPassword, setShowPassword] = useState(false);

  // Real-Time Password Validation Metrics (Min 8 Chars with Mixed Case & Numbers/Symbols)
  const isPass8Chars = walkInPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(walkInPassword);
  const hasLowercase = /[a-z]/.test(walkInPassword);
  const hasNumOrSymbol = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(walkInPassword);
  const isWalkInPassValid = isPass8Chars && hasUppercase && hasLowercase && hasNumOrSymbol;

  // Address & Pincode State for Walk-In Registration
  const [addressLine, setAddressLine] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [cityOptions, setCityOptions] = useState([]);
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  const [patientCardSearch, setPatientCardSearch] = useState('');
  const [regMsg, setRegMsg] = useState('');
  const [isWalkInLoading, setIsWalkInLoading] = useState(false);

  // Popup Notification Modal State
  const [registrationPopupData, setRegistrationPopupData] = useState(null);

  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [description, setDescription] = useState('General Consultation & Checkup');
  const [amount, setAmount] = useState(150);
  const [tax, setTax] = useState(15);
  const [billMsg, setBillMsg] = useState('');

  // Automatic Pincode / Zipcode Lookup Logic
  const handlePincodeChange = async (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPincode(val);

    if (val.length === 6) {
      try {
        const res = await api.get(`/location/pincode/${val}`);
        if (res.data && res.data.district) {
          const dist = res.data.district;
          const st = res.data.state || 'Arunachal Pradesh';
          setDistrict(dist);
          setStateName(st);

          if (res.data.cities && res.data.cities.length > 0) {
            setCityOptions(res.data.cities);
            setCity(res.data.cities[0]);
          } else {
            setCityOptions([dist]);
            setCity(dist);
          }
        } else {
          const response = await fetch(`https://api.postalpincode.in/pincode/${val}`);
          const data = await response.json();
          if (data && data[0] && data[0].Status === 'Success' && data[0].PostOffice?.length > 0) {
            const pos = data[0].PostOffice;
            const dist = pos[0].District || '';
            const st = pos[0].State || '';
            const citiesList = Array.from(new Set(pos.map(p => p.Name).filter(Boolean)));
            setDistrict(dist);
            setStateName(st);
            setCityOptions(citiesList);
            setCity(citiesList[0] || dist);
          }
        }
      } catch (err) {
        console.error('Pincode fetch error:', err);
      }
    } else {
      setDistrict('');
      setStateName('');
      setCityOptions([]);
      setCity('');
    }
  };

  // Initial load and live polling interval for real-time DB data sync
  useEffect(() => {
    fetchData();

    // Auto-poll database every 4 seconds for real-time overview updates
    const interval = setInterval(() => {
      if (!patientSearchQuery.trim()) {
        fetchData();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Real-time Database Search Effect whenever receptionist types in search query
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (patientSearchQuery.trim().length > 0) {
        setIsSearchingDb(true);
        try {
          const res = await api.get(`/patients/search?query=${encodeURIComponent(patientSearchQuery.trim())}`);
          setPatients(res.data.map(withGuestContact));
          if (res.data && res.data.length > 0 && !apptSelectedPatientId) {
            setApptSelectedPatientId(res.data[0].id);
          }
        } catch (err) {
          console.error('Real-time patient database search error:', err);
        } finally {
          setIsSearchingDb(false);
        }
      } else {
        fetchData();
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [patientSearchQuery]);

  const fetchData = async () => {
    try {
      const pRes = await api.get('/patients');
      setPatients(pRes.data.map(withGuestContact));

      const dRes = await api.get('/doctors');
      setDoctors(dRes.data);
      if (dRes.data && dRes.data.length > 0 && !apptSelectedDoctorId) {
        setApptSelectedDoctorId(dRes.data[0].id);
      }

      const aRes = await api.get('/appointments');
      setAppointments(aRes.data.map(withGuestAppointment));

      const bRes = await api.get('/billing');
      setBills(bRes.data);
    } catch (err) {
      console.error('Error loading receptionist real-time data:', err);
    }
  };

  // Dynamic specialties list from DB doctors
  const specialtiesList = [
    'All Specialties',
    ...Array.from(new Set(doctors.map((d) => d.department).filter(Boolean)))
  ];

  // Filter doctors by specialty
  const filteredDoctors = apptSelectedSpecialty === 'All Specialties'
    ? doctors
    : doctors.filter((d) => d.department === apptSelectedSpecialty);

  // Helper to extract user-friendly error messages from Spring Boot response
  const extractErrorText = (err, fallback) => {
    if (err.response?.data?.errors && Array.isArray(err.response.data.errors) && err.response.data.errors.length > 0) {
      return err.response.data.errors[0].defaultMessage || fallback;
    }
    const msg = err.response?.data?.message;
    if (msg && !msg.includes('Validation failed for object')) {
      return msg;
    }
    return fallback;
  };

  // Handle Inline New Patient Registration (within booking flow)
  const handleRegisterInlinePatient = async (e) => {
    e.preventDefault();
    setRegInlineMsg('');
    setIsRegInlineLoading(true);

    const cleanEmail = newPatientEmail.trim().toLowerCase();
    const cleanMobile = newPatientMobile.trim();
    const cleanFirst = newPatientFirstName.trim();
    const cleanLast = newPatientLastName.trim();

    if (!cleanFirst || !cleanLast) {
      setRegInlineMsg('First name and last name are required.');
      setIsRegInlineLoading(false);
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setRegInlineMsg('Please enter a valid email address.');
      setIsRegInlineLoading(false);
      return;
    }

    if (!cleanMobile || cleanMobile.length < 10) {
      setRegInlineMsg('Please enter a valid 10-digit mobile number.');
      setIsRegInlineLoading(false);
      return;
    }

    try {
      await api.post('/auth/register', {
        firstName: cleanFirst,
        lastName: cleanLast,
        email: cleanEmail,
        mobileNumber: cleanMobile,
        password: 'Patient#2026Temp',
        role: 'ROLE_PATIENT',
        bloodGroup: newPatientBloodGroup || 'O+',
        gender: newPatientGender || 'Male',
        dateOfBirth: newPatientDob || '1995-08-20'
      });

      // Refetch live patient list from DB
      const updatedPtsRes = await api.get('/patients');
      const updatedPts = updatedPtsRes.data;
      setPatients(updatedPts.map(withGuestContact));

      // Find the newly registered patient by email & auto-select
      const newlyCreated = updatedPts.find(
        (p) => p.user?.email?.toLowerCase() === cleanEmail
      );

      if (newlyCreated) {
        setApptSelectedPatientId(newlyCreated.id);
      }

      setRegistrationPopupData({
        name: `${cleanFirst} ${cleanLast}`,
        email: cleanEmail,
        mobile: cleanMobile,
        city: '',
        state: '',
        pincode: ''
      });

      setBookingSuccessMsg(`Patient ${cleanFirst} ${cleanLast} registered successfully!`);
      setIsRegisteringNewPatient(false);

      // Reset inline form fields
      setNewPatientFirstName('');
      setNewPatientLastName('');
      setNewPatientEmail('');
      setNewPatientMobile('');
      setTimeout(() => setBookingSuccessMsg(''), 4000);
    } catch (err) {
      setRegInlineMsg(extractErrorText(err, 'Failed to register new patient. Email or Mobile may already exist.'));
    } finally {
      setIsRegInlineLoading(false);
    }
  };

  // Handle Confirm & Book Appointment
  const handleConfirmAppointment = async (e) => {
    e.preventDefault();
    setBookingSuccessMsg('');
    setBookingErrorMsg('');

    if (!apptSelectedPatientId) {
      setBookingErrorMsg('Please select a registered patient or register a new patient first.');
      return;
    }

    if (!apptSelectedDoctorId) {
      setBookingErrorMsg('Please select a medical specialist / doctor.');
      return;
    }

    setIsBookingLoading(true);

    try {
      const res = await api.post('/appointments', {
        patientId: Number(apptSelectedPatientId),
        doctorId: Number(apptSelectedDoctorId),
        appointmentDate: apptDate,
        appointmentTime: apptTime,
        reason: apptReason || 'General Consultation'
      });

      const selectedDoc = doctors.find((d) => String(d.id) === String(apptSelectedDoctorId));
      const selectedPt = patients.find((p) => String(p.id) === String(apptSelectedPatientId));
      const doctorName = selectedDoc?.user ? `Dr. ${selectedDoc.user.firstName} ${selectedDoc.user.lastName}` : 'Physician';
      const patientName = selectedPt?.user ? `${selectedPt.user.firstName} ${selectedPt.user.lastName}` : 'Patient';

      setBookingSuccessMsg(
        `Appointment successfully confirmed for ${patientName} with ${doctorName} on ${apptDate} at ${apptTime.slice(0, 5)}!`
      );

      fetchData();
      setTimeout(() => setBookingSuccessMsg(''), 6000);
    } catch (err) {
      setBookingErrorMsg(err.response?.data?.message || 'Failed to confirm appointment. Please try again.');
    } finally {
      setIsBookingLoading(false);
    }
  };

  const handleRegisterWalkIn = async (e) => {
    e.preventDefault();
    setRegMsg('');
    setIsWalkInLoading(true);

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = mobileNumber.trim();

    if (!cleanFirst || !cleanLast) {
      setRegMsg('First name and last name are required.');
      setIsWalkInLoading(false);
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setRegMsg('Please enter a valid email address.');
      setIsWalkInLoading(false);
      return;
    }

    if (!cleanMobile || cleanMobile.length < 10) {
      setRegMsg('Please enter a valid 10-digit mobile number.');
      setIsWalkInLoading(false);
      return;
    }

    if (walkInPassword && !isWalkInPassValid) {
      setRegMsg('Password must be at least 8 characters long and include uppercase (A-Z), lowercase (a-z), and numbers or symbols.');
      setIsWalkInLoading(false);
      return;
    }

    try {
      await api.post('/auth/register', {
        firstName: cleanFirst,
        lastName: cleanLast,
        email: cleanEmail,
        mobileNumber: cleanMobile,
        password: walkInPassword.trim() || 'Patient#2026Temp',
        role: 'ROLE_PATIENT',
        bloodGroup: bloodGroup || 'O+',
        gender: gender || 'Male',
        dateOfBirth: dateOfBirth || '1995-08-20',
        addressLine: addressLine.trim() || 'Main Street',
        pincode: pincode.trim() || '791111',
        city: city.trim() || 'Itanagar',
        district: district.trim() || 'Papum Pare',
        state: stateName.trim() || 'Arunachal Pradesh',
        emergencyContactName: emergencyContactName.trim() || `${cleanFirst} Family`,
        emergencyContactPhone: emergencyContactPhone.trim() || cleanMobile,
        emergencyContact: emergencyContactPhone.trim() || cleanMobile
      });

      setRegistrationPopupData({
        name: `${cleanFirst} ${cleanLast}`,
        email: cleanEmail,
        mobile: cleanMobile,
        city: city.trim() || 'Itanagar',
        state: stateName.trim() || 'Arunachal Pradesh',
        pincode: pincode.trim() || '791111'
      });

      setRegMsg(`✓ Patient ${cleanFirst} ${cleanLast} successfully registered!`);
      
      // Reset walk-in form fields
      setFirstName('');
      setLastName('');
      setEmail('');
      setMobileNumber('');
      setWalkInPassword('Patient#2026');
      setAddressLine('');
      setPincode('');
      setCity('');
      setCityOptions([]);
      setDistrict('');
      setStateName('');
      setEmergencyContactName('');
      setEmergencyContactPhone('');

      // Refresh live database stream immediately
      await fetchData();

      setTimeout(() => setRegMsg(''), 5000);
    } catch (err) {
      setRegMsg(extractErrorText(err, 'Failed to register walk-in patient. Email or Mobile number may already be registered.'));
    } finally {
      setIsWalkInLoading(false);
    }
  };

  const [selectedApptId, setSelectedApptId] = useState('');

  // Pending visits that do NOT have a PAID bill yet (paid visits disappear automatically)
  const pendingVisitsForBilling = appointments.filter((a) => {
    if (a.status === 'CANCELLED') return false;
    const existingBill = bills.find((b) => b.appointment?.id === a.id);
    return !existingBill || existingBill.status !== 'PAID';
  });

  const pendingCashBills = bills.filter((b) => b.status === 'CASH_PENDING_VERIFICATION');

  const handleVerifyCash = async (billId) => {
    try {
      await api.put(`/billing/${billId}/verify-cash`);
      setBillMsg('✓ Cash Payment Verified! Invoice cleared and status updated to PAID.');
      fetchData();
      setTimeout(() => setBillMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setBillMsg('Error verifying cash payment.');
    }
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    try {
      const selectedAppt = appointments.find((a) => String(a.id) === String(selectedApptId));
      const pId = selectedAppt?.patient?.id || selectedPatientId || (patients[0]?.id || 1);
      const dId = selectedAppt?.doctor?.id || selectedDoctorId || (doctors[0]?.id || 1);

      await api.post('/billing', {
        patientId: pId,
        doctorId: dId,
        appointmentId: selectedApptId ? Number(selectedApptId) : null,
        tax: Number(tax),
        items: [{ description: description || 'Medical Consultation & Treatment Fee', amount: Number(amount) }]
      });
      setBillMsg('Official Invoice Generated & Dispatched for Visit Slot!');
      fetchData();
      setTimeout(() => setBillMsg(''), 3000);
    } catch (err) {
      console.error(err);
      setBillMsg(err.response?.data?.message || 'Error creating invoice.');
    }
  };

  const subTabs = [
    { id: 'book', label: 'Book Appointment', icon: Calendar },
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'checkin', label: 'Walk-In Registration', icon: UserPlus },
    { id: 'billing', label: 'Billing & Invoices', icon: CreditCard },
    { id: 'reports', label: 'Front Desk Logs', icon: FileText },
  ];

  return (
    <div className="w-full space-y-4 sm:space-y-6 pb-20 max-w-[1680px] mx-auto px-2 sm:px-4 lg:px-6">
      {/* Receptionist Command Center Header - Phone View First */}
      <div className="w-full glass-panel p-4 sm:p-6 lg:p-8 rounded-3xl space-y-4 border border-teal-500/20 shadow-2xl overflow-hidden">
        {/* Top Info Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1.5 w-fit border border-teal-500/30">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" /> Front Desk Operations
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1.5 border border-emerald-500/30 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Live Status
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white mt-1">
              Receptionist Command Center
            </h1>
            <p className="text-xs text-slate-400">Welcome, {user?.firstName} {user?.lastName} — Patient Appointment Booking & Express Desk</p>
          </div>
        </div>

        {/* Sub-tab Navigation Track - Mobile First Scrollable */}
        <div className="w-full p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex gap-1.5 overflow-x-auto no-scrollbar">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap min-h-[44px] flex items-center gap-2 ${
                  activeSubTab === tab.id
                    ? 'bg-gradient-to-r from-teal-600 via-indigo-600 to-brand-600 text-white shadow-lg border border-teal-400/30 scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. BOOK APPOINTMENT SUB-TAB (PRIMARY FEATURE) */}
      {activeSubTab === 'book' && (
        <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-6">
          {/* Main Booking Card */}
          <div className="glass-panel p-4 sm:p-7 rounded-3xl space-y-5 border border-teal-500/30 shadow-2xl">
            <div className="border-b border-slate-800/80 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-400" /> Book Patient Appointment
                </h2>
                <p className="text-xs text-slate-400">Schedule appointments with clinical specialists.</p>
              </div>
              <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Verified Desk
              </span>
            </div>

            {/* Success Banner */}
            {bookingSuccessMsg && (
              <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold flex items-start gap-2.5 animate-fade-in shadow-lg">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
                <div className="space-y-1">
                  <span>{bookingSuccessMsg}</span>
                  <p className="text-[11px] font-normal text-emerald-200">Physician receives notification immediately.</p>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {bookingErrorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs sm:text-sm font-bold flex items-center gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bookingErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleConfirmAppointment} className="space-y-5">
              {/* STEP 1: CHOOSE MEDICAL SPECIALIST & DOCTOR */}
              <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-800 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2">
                  <span className="w-6 h-6 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 font-extrabold text-xs flex items-center justify-center">1</span>
                  <Stethoscope className="w-4 h-4 text-teal-400" />
                  <span className="font-extrabold text-xs sm:text-sm text-white">Choose Medical Specialist</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {/* Medical Specialty Selector */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Filter by Medical Specialty *</label>
                    <LiquidSelect
                      label="Select Medical Specialty"
                      value={apptSelectedSpecialty}
                      onChange={(val) => {
                        setApptSelectedSpecialty(val);
                        // Auto-select first matching doctor
                        const matches = val === 'All Specialties' ? doctors : doctors.filter((d) => d.department === val);
                        if (matches.length > 0) setApptSelectedDoctorId(matches[0].id);
                      }}
                      options={specialtiesList}
                    />
                  </div>

                  {/* Doctor Selector */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Select Physician / Specialist *</label>
                    <LiquidSelect
                      label="Choose Doctor"
                      value={apptSelectedDoctorId}
                      onChange={setApptSelectedDoctorId}
                      options={filteredDoctors.map((d) => ({
                        label: `Dr. ${d.user?.firstName || 'Doctor'} ${d.user?.lastName || ''} (${d.qualification || 'MD'}) — ${d.department || 'General'}`,
                        value: d.id
                      }))}
                    />
                  </div>
                </div>

                {/* Selected Doctor Summary Pill */}
                {apptSelectedDoctorId && (
                  <div className="p-3 rounded-2xl bg-slate-900/90 border border-teal-500/30 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-teal-600/30 border border-teal-400/40 flex items-center justify-center text-teal-300 font-black">
                        Dr
                      </div>
                      <div>
                        {(() => {
                          const doc = doctors.find((d) => String(d.id) === String(apptSelectedDoctorId));
                          return (
                            <>
                              <p className="font-bold text-white">Dr. {doc?.user?.firstName} {doc?.user?.lastName}</p>
                              <p className="text-[10px] text-teal-300 font-medium">{doc?.department} • {doc?.qualification} • {doc?.experienceYears || 5}+ Yrs Exp</p>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">Available Today</span>
                  </div>
                )}
              </div>

              {/* STEP 2: SELECT PATIENT OR REGISTER NEW PATIENT */}
              <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-extrabold text-xs flex items-center justify-center">2</span>
                    <UserCheck className="w-4 h-4 text-indigo-400" />
                    <span className="font-extrabold text-xs sm:text-sm text-white">Patient Record Lookup</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveSubTab('checkin')}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 min-h-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Register Unregistered Patient (Walk-In Registration)
                  </button>
                </div>

                {/* INLINE NEW PATIENT REGISTRATION WORKFLOW */}
                {isRegisteringNewPatient ? (
                  <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4" /> Patient Registration
                      </span>
                      <span className="text-[10px] text-slate-400">Auto-selects upon save</span>
                    </div>

                    {regInlineMsg && (
                      <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                        {regInlineMsg}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <input
                        type="text"
                        required
                        placeholder="First Name *"
                        value={newPatientFirstName}
                        onChange={(e) => setNewPatientFirstName(e.target.value)}
                        className="w-full p-3 rounded-xl glass-input min-h-[44px]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Last Name *"
                        value={newPatientLastName}
                        onChange={(e) => setNewPatientLastName(e.target.value)}
                        className="w-full p-3 rounded-xl glass-input min-h-[44px]"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email Address *"
                        value={newPatientEmail}
                        onChange={(e) => setNewPatientEmail(e.target.value)}
                        className="w-full p-3 rounded-xl glass-input min-h-[44px]"
                      />
                      <input
                        type="text"
                        required
                        maxLength={10}
                        placeholder="Mobile Number (10-Digit) *"
                        value={newPatientMobile}
                        onChange={(e) => setNewPatientMobile(e.target.value.replace(/\D/g, ''))}
                        className="w-full p-3 rounded-xl glass-input font-mono min-h-[44px]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <LiquidSelect
                          label="Gender"
                          value={newPatientGender}
                          onChange={setNewPatientGender}
                          options={['Male', 'Female', 'Other']}
                        />
                        <LiquidSelect
                          label="Blood Group"
                          value={newPatientBloodGroup}
                          onChange={setNewPatientBloodGroup}
                          options={['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-']}
                        />
                      </div>
                      <LiquidDatePicker
                        label="Date of Birth *"
                        value={newPatientDob}
                        onChange={setNewPatientDob}
                        minYear={1930}
                        maxYear={2026}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleRegisterInlinePatient}
                      disabled={isRegInlineLoading}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-brand-600 to-teal-600 text-white font-extrabold shadow-lg hover:brightness-110 active:scale-95 transition-all text-xs flex items-center justify-center gap-2 min-h-[44px]"
                    >
                      {isRegInlineLoading ? (
                        <span className="flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" /> Saving Patient Record...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" /> Save Registration & Select Patient
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  /* EXISTING REGISTERED PATIENT SELECTION */
                  <div className="space-y-3">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search patient by name, mobile, or email..."
                        value={patientSearchQuery}
                        onChange={(e) => setPatientSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-24 py-3 rounded-2xl glass-input text-xs sm:text-sm min-h-[44px]"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />

                      <div className="absolute right-3 top-2.5 flex items-center gap-1 text-[10px] font-bold text-teal-300 bg-slate-900 px-2 py-1 rounded-lg border border-teal-500/30">
                        {isSearchingDb ? (
                          <RefreshCw className="w-3 h-3 animate-spin text-teal-400" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        )}
                        <span>Live Search</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-300 block mb-1">Select Patient * ({patients.length} Found)</label>
                      <LiquidSelect
                        label="Choose Registered Patient"
                        value={apptSelectedPatientId}
                        onChange={setApptSelectedPatientId}
                        options={patients.map((p) => ({
                          label: `${p.user?.firstName || 'Patient'} ${p.user?.lastName || ''} — Mobile: ${p.user?.mobileNumber || 'N/A'} (Email: ${p.user?.email || 'N/A'})`,
                          value: p.id
                        }))}
                      />
                    </div>

                    {/* Selected Patient Details Pill */}
                    {apptSelectedPatientId && (
                      <div className="p-3 rounded-2xl bg-slate-900/90 border border-indigo-500/30 flex items-center justify-between gap-2 text-xs">
                        {(() => {
                          const pt = patients.find((p) => String(p.id) === String(apptSelectedPatientId));
                          return (
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300 font-extrabold">
                                <User className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="font-bold text-white">{pt?.user?.firstName} {pt?.user?.lastName}</p>
                                <p className="text-[10px] text-slate-400">{pt?.user?.email} • Mobile: {pt?.user?.mobileNumber} • Blood: {pt?.bloodGroup || 'O+'}</p>
                              </div>
                            </div>
                          );
                        })()}
                        <span className="px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30">Verified Record</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* STEP 3: SCHEDULE DATE, TIME & CONSULTATION REASON */}
              <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-800 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2">
                  <span className="w-6 h-6 rounded-full bg-brand-500/20 border border-brand-500/40 text-brand-300 font-extrabold text-xs flex items-center justify-center">3</span>
                  <Clock className="w-4 h-4 text-brand-400" />
                  <span className="font-extrabold text-xs sm:text-sm text-white">Appointment Schedule & Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <LiquidDatePicker
                    label="Appointment Date *"
                    value={apptDate}
                    onChange={setApptDate}
                    minYear={2026}
                    maxYear={2027}
                  />

                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Time Slot *</label>
                    {validRecepTimeSlots.length > 0 ? (
                      <LiquidSelect
                        label="Select Consultation Time"
                        value={apptTime}
                        onChange={setApptTime}
                        options={validRecepTimeSlots.map((s) => ({ label: s.label, value: s.value }))}
                      />
                    ) : (
                      <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
                        ⚠ All consultation time slots for today have passed. Please select tomorrow or a future date.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Consultation Reason / Chief Complaint</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fever & Cough, Routine Physical Checkup, Back Pain..."
                    value={apptReason}
                    onChange={(e) => setApptReason(e.target.value)}
                    className="w-full p-3.5 rounded-2xl glass-input text-xs sm:text-sm min-h-[46px]"
                  />
                </div>
              </div>

              {/* CONFIRM APPOINTMENT SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={isBookingLoading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-teal-600 via-indigo-600 to-brand-600 font-black text-white shadow-xl shadow-teal-500/25 hover:brightness-110 active:scale-98 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[52px]"
              >
                {isBookingLoading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin" /> Processing Appointment Booking...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> Confirm Appointment <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. OVERVIEW SUB-TAB */}
      {activeSubTab === 'overview' && (
        <div className="space-y-4 sm:space-y-6 w-full">
          <div className="p-3 rounded-2xl bg-slate-900/90 border border-teal-500/30 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-teal-300 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span>LIVE UPDATES ACTIVE</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Live Stream</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full">
            <div className="p-4 sm:p-5 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800 shadow-lg">
              <UserPlus className="w-6 h-6 text-teal-400 mx-auto" />
              <p className="text-2xl sm:text-3xl font-black text-white">{patients.length}</p>
              <p className="text-xs text-slate-400 font-semibold">Registered Patients</p>
            </div>
            <div className="p-4 sm:p-5 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800 shadow-lg">
              <Calendar className="w-6 h-6 text-brand-400 mx-auto" />
              <p className="text-2xl sm:text-3xl font-black text-white">{appointments.length}</p>
              <p className="text-xs text-slate-400 font-semibold">Scheduled Appointments</p>
            </div>
            <div className="p-4 sm:p-5 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800 shadow-lg">
              <CreditCard className="w-6 h-6 text-amber-400 mx-auto" />
              <p className="text-2xl sm:text-3xl font-black text-white">{bills.length}</p>
              <p className="text-xs text-slate-400 font-semibold">Invoices Dispatched</p>
            </div>
            <div className="p-4 sm:p-5 rounded-3xl glass-card text-center space-y-1.5 border border-slate-800 shadow-lg">
              <Activity className="w-6 h-6 text-indigo-400 mx-auto animate-pulse" />
              <p className="text-2xl sm:text-3xl font-black text-white">{doctors.length}</p>
              <p className="text-xs text-slate-400 font-semibold">Doctors On Duty</p>
            </div>
          </div>

          {/* DYNAMIC REGISTERED PATIENT CARDS ROSTER (REAL-TIME DATA FROM DATABASE) */}
          <div className="glass-panel p-4 sm:p-6 rounded-3xl space-y-4 border border-slate-800 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-teal-400" /> Registered Patient Roster ({patients.length})
                </h2>
                <p className="text-xs text-slate-400">Real-time patient directory synced directly from clinic database.</p>
              </div>

              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  placeholder="Filter registered patients..."
                  value={patientCardSearch}
                  onChange={(e) => setPatientCardSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl glass-input text-xs"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            {patients.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No registered patients found in clinic database.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {patients
                  .filter((pt) => {
                    const u = pt.user || {};
                    const queryStr = `${u.firstName} ${u.lastName} ${u.email} ${u.mobileNumber} ${pt.city} ${pt.pincode}`.toLowerCase();
                    return queryStr.includes(patientCardSearch.toLowerCase());
                  })
                  .map((pt) => {
                    const pId = pt.id;
                    const u = pt.user || {};
                    const fullName = `${u.firstName || 'Patient'} ${u.lastName || ''}`.trim();

                    return (
                      <div key={pId} className="glass-card p-4 rounded-2xl border border-slate-800 hover:border-teal-500/40 transition-all space-y-3 shadow-lg flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-2xl bg-teal-500/20 border border-teal-500/40 text-teal-300 font-extrabold flex items-center justify-center text-sm shadow-md">
                                {u.firstName?.[0] || 'P'}
                              </div>
                              <div>
                                <h3 className="font-extrabold text-sm text-white">{fullName}</h3>
                                <span className="text-[10px] font-mono text-teal-300">ID: #PT-{pId}</span>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                              Active
                            </span>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-300">
                            <div className="flex items-center gap-2 text-slate-400">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-mono text-slate-200 truncate">{u.email || 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-mono text-slate-200">{u.mobileNumber || 'N/A'}</span>
                            </div>
                            {pt.city && (
                              <div className="flex items-center gap-2 text-slate-400">
                                <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                                <span className="text-slate-200 truncate">{pt.city}, {pt.state || ''} ({pt.pincode})</span>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] text-center">
                            <div className="p-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
                              <span className="text-slate-400 block text-[9px]">Blood</span>
                              <span className="font-bold text-rose-300">{pt.bloodGroup || 'O+'}</span>
                            </div>
                            <div className="p-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
                              <span className="text-slate-400 block text-[9px]">Gender</span>
                              <span className="font-bold text-indigo-300">{pt.gender || 'Male'}</span>
                            </div>
                            <div className="p-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
                              <span className="text-slate-400 block text-[9px]">DOB</span>
                              <span className="font-bold text-teal-300">{pt.dateOfBirth ? String(pt.dateOfBirth).slice(0, 4) : '1995'}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setApptSelectedPatientId(pId);
                            setActiveSubTab('book');
                          }}
                          className="w-full mt-3 py-2.5 rounded-xl bg-teal-600/20 hover:bg-teal-600/40 text-teal-300 border border-teal-500/30 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 min-h-[38px]"
                        >
                          <Calendar className="w-3.5 h-3.5" /> Book Appointment for Patient
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. EXPRESS WALK-IN REGISTRATION SUB-TAB */}
      {activeSubTab === 'checkin' && (
        <div className="w-full max-w-4xl mx-auto glass-panel p-5 sm:p-8 rounded-3xl space-y-5 border border-teal-500/30 shadow-2xl">
          <div className="border-b border-slate-800/80 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-400" /> Express Walk-In Patient Registration
              </h2>
              <p className="text-xs text-slate-400">Register new walk-in patients with complete profile and address details.</p>
            </div>
            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Active System
            </span>
          </div>

          {regMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold text-center animate-fade-in">
              {regMsg}
            </div>
          )}

          <form onSubmit={handleRegisterWalkIn} className="space-y-5 text-xs sm:text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Personal Information & Vitals */}
              <div className="space-y-3.5 glass-card p-4 sm:p-5 rounded-3xl border border-slate-800">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                  <User className="w-4 h-4 text-brand-400" />
                  <span className="font-extrabold text-xs text-white">Personal Patient Details</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="First Name *"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Last Name *"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="patient@aruclinic.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                  />
                </div>

                {/* Password Section with 8-character mixed complexity UI validation */}
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-400" /> Account Password *
                    </label>
                    <span className={`text-[10px] font-mono font-bold ${isWalkInPassValid ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {isWalkInPassValid ? '✓ Password Valid' : 'Min 8 Chars + Mixed'}
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Min 8 characters (e.g. Patient#2026)"
                      value={walkInPassword}
                      onChange={(e) => setWalkInPassword(e.target.value)}
                      className={`w-full p-3 pr-10 rounded-2xl glass-input font-mono min-h-[44px] ${
                        walkInPassword ? (isWalkInPassValid ? 'border-emerald-500/50' : 'border-amber-500/50') : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-white transition-all"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Real-Time UI Validation Checklist */}
                  <div className="grid grid-cols-2 gap-1 text-[10px] pt-1 px-1">
                    <div className={`flex items-center gap-1 font-semibold ${isPass8Chars ? 'text-emerald-400' : 'text-slate-400'}`}>
                      <span>{isPass8Chars ? '✓' : '•'} 8+ Characters</span>
                    </div>
                    <div className={`flex items-center gap-1 font-semibold ${hasUppercase && hasLowercase ? 'text-emerald-400' : 'text-slate-400'}`}>
                      <span>{hasUppercase && hasLowercase ? '✓' : '•'} Uppercase & Lowercase</span>
                    </div>
                    <div className={`flex items-center gap-1 font-semibold ${hasNumOrSymbol ? 'text-emerald-400' : 'text-slate-400'}`}>
                      <span>{hasNumOrSymbol ? '✓' : '•'} Numbers / Symbols</span>
                    </div>
                    <div className={`flex items-center gap-1 font-semibold ${isWalkInPassValid ? 'text-emerald-400' : 'text-amber-400'}`}>
                      <span>{isWalkInPassValid ? '✓ Valid Password' : '• Mixed Required'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Mobile Number (10-Digit) *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="Mobile Number *"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-3 rounded-2xl glass-input font-mono min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <LiquidDatePicker
                    label="Date of Birth *"
                    value={dateOfBirth}
                    onChange={setDateOfBirth}
                    minYear={1930}
                    maxYear={2026}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <LiquidSelect
                      label="Gender *"
                      value={gender}
                      onChange={setGender}
                      options={['Male', 'Female', 'Other']}
                    />
                    <LiquidSelect
                      label="Blood Group *"
                      value={bloodGroup}
                      onChange={setBloodGroup}
                      options={['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-']}
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Address & Location Pin Code Lookup */}
              <div className="space-y-3.5 glass-card p-4 sm:p-5 rounded-3xl border border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-400" />
                    <span className="font-extrabold text-xs text-white">Address & Location</span>
                  </div>
                  <span className="text-[10px] text-teal-300 font-mono font-bold">Location Lookup</span>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="House/Building No., Street Name"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Pin Code *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="Pin Code (6-Digit) *"
                      value={pincode}
                      onChange={handlePincodeChange}
                      className="w-full p-3 rounded-2xl glass-input font-mono font-bold border-teal-500/40 min-h-[44px]"
                    />
                  </div>
                  <div>
                    {cityOptions.length > 0 ? (
                      <LiquidSelect
                        label="City *"
                        value={city}
                        onChange={setCity}
                        options={cityOptions}
                      />
                    ) : (
                      <div>
                        <label className="text-[11px] font-bold text-teal-300 block mb-1">City *</label>
                        <input
                          type="text"
                          required
                          placeholder="City *"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 font-semibold block mb-0.5">District</label>
                    <input
                      type="text"
                      placeholder="District"
                      value={district}
                      readOnly
                      className="w-full p-3 rounded-2xl glass-input text-xs bg-slate-900/60 text-slate-300 font-medium min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-semibold block mb-0.5">State</label>
                    <input
                      type="text"
                      placeholder="State"
                      value={stateName}
                      readOnly
                      className="w-full p-3 rounded-2xl glass-input text-xs bg-slate-900/60 text-slate-300 font-medium min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <span className="font-extrabold text-xs text-rose-400 block">Emergency Contact Person</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Contact Name"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                    />
                    <input
                      type="text"
                      maxLength={10}
                      placeholder="Contact Phone"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full p-3 rounded-2xl glass-input font-mono min-h-[44px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isWalkInLoading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 text-white font-extrabold shadow-xl shadow-teal-500/25 hover:brightness-110 active:scale-98 transition-all min-h-[52px] flex items-center justify-center gap-2 mt-2"
            >
              {isWalkInLoading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin" /> Completing Patient Registration...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5" /> Complete Registration <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>
        </div>
      )}

      {/* 4. EXPRESS BILLING SUB-TAB */}
      {activeSubTab === 'billing' && (
        <div className="w-full max-w-3xl mx-auto space-y-6">
          {/* Section A: Pending Cash Verification Requests */}
          {pendingCashBills.length > 0 && (
            <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4 border border-amber-500/40 shadow-2xl bg-amber-500/10">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
                <h3 className="text-base font-extrabold text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" /> Pending Cash Payment Verification Requests ({pendingCashBills.length})
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                  Action Required
                </span>
              </div>

              <div className="space-y-3">
                {pendingCashBills.map((b) => {
                  const ptName = b.patient?.user ? `${b.patient.user.firstName} ${b.patient.user.lastName}` : 'Patient';
                  const docName = b.doctor?.user ? `Dr. ${b.doctor.user.firstName} ${b.doctor.user.lastName}` : 'Doctor';

                  return (
                    <div key={b.id} className="p-4 rounded-2xl glass-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border border-amber-500/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-white text-sm">{ptName}</span>
                          <span className="text-[10px] font-mono text-slate-400">Invoice #{b.id}</span>
                        </div>
                        <p className="text-xs text-slate-300">Doctor: <span className="font-bold text-teal-300">{docName}</span></p>
                        <p className="text-xs text-amber-200 font-semibold mt-0.5">Submitted Cash Amount: <strong className="text-white font-extrabold">₹{b.total}</strong></p>
                      </div>

                      <button
                        onClick={() => handleVerifyCash(b.id)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95 min-h-[40px]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-white" /> Verify Cash Received
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section B: Express Invoice Creator */}
          <div className="glass-panel p-5 sm:p-8 rounded-3xl space-y-5 border border-slate-800 shadow-2xl">
            <div className="border-b border-slate-800/80 pb-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" /> Express Patient Billing & Invoice Creator
              </h2>
              <p className="text-xs text-slate-400">Generate digital invoice statements for consultation visit slots.</p>
            </div>

            {billMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold text-center animate-fade-in">
                {billMsg}
              </div>
            )}

            <form onSubmit={handleGenerateInvoice} className="space-y-4 text-xs sm:text-sm">
              <div>
                <LiquidSelect
                  label="Select Patient Visit Slot for Billing *"
                  value={selectedApptId}
                  onChange={(val) => {
                    setSelectedApptId(val);
                    const appt = appointments.find((a) => String(a.id) === String(val));
                    if (appt) {
                      setSelectedPatientId(appt.patient?.id || '');
                      setSelectedDoctorId(appt.doctor?.id || '');
                    }
                  }}
                  options={[
                    { label: '-- Select Visit Slot for Billing --', value: '' },
                    ...pendingVisitsForBilling.map((a) => ({
                      label: `${a.patient?.user?.firstName || 'Patient'} ${a.patient?.user?.lastName || ''} with Dr. ${a.doctor?.user?.firstName || 'Doctor'} (${a.appointmentDate} @ ${a.appointmentTime})`,
                      value: a.id
                    }))
                  ]}
                />
                <p className="text-[11px] text-slate-400 mt-1 italic">* Note: Once an invoice for a visit is paid, that visit slot automatically disappears from this list.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <LiquidSelect
                  label="Selected Patient *"
                  value={selectedPatientId}
                  onChange={setSelectedPatientId}
                  options={patients.map((p) => ({
                    label: `${p.user?.firstName} ${p.user?.lastName} (${p.user?.mobileNumber})`,
                    value: p.id
                  }))}
                />

                <LiquidSelect
                  label="Assigned Doctor *"
                  value={selectedDoctorId}
                  onChange={setSelectedDoctorId}
                  options={doctors.map((d) => ({
                    label: `Dr. ${d.user?.firstName} ${d.user?.lastName} (${d.department})`,
                    value: d.id
                  }))}
                />
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Service Description</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3.5 rounded-2xl glass-input min-h-[46px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full p-3.5 rounded-2xl glass-input font-black text-emerald-400 text-base min-h-[46px]"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-300 block mb-1">Tax Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={tax}
                    onChange={(e) => setTax(e.target.value)}
                    className="w-full p-3.5 rounded-2xl glass-input font-mono min-h-[46px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-brand-600 to-indigo-600 text-white font-extrabold shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-98 transition-all min-h-[50px] flex items-center justify-center gap-2 mt-2"
              >
                <CreditCard className="w-4 h-4" /> Issue & Dispatch Official Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 5. FRONT DESK ACTIVITY LOG STREAM */}
      {activeSubTab === 'reports' && (
        <div className="glass-panel p-5 sm:p-8 rounded-3xl space-y-4 border border-slate-800 shadow-xl w-full">
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-400" /> Front Desk Activity Log Stream
          </h2>

          <div className="space-y-2.5 text-xs sm:text-sm">
            {appointments.map((a) => (
              <div key={a.id} className="p-4 rounded-2xl glass-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border border-slate-800/80">
                <span className="font-bold text-slate-200">
                  Patient <strong className="text-white">{a.patient?.user?.firstName} {a.patient?.user?.lastName}</strong> · {a.doctor?.user ? 'Dr. ' + a.doctor.user.firstName + ' ' + a.doctor.user.lastName : 'Clinic · Unassigned'}<GuestContact patient={a.patient} />
                </span>
                <span className="text-xs text-teal-300 font-mono font-bold bg-teal-500/10 px-2.5 py-1 rounded-xl border border-teal-500/20">
                  {a.appointmentDate} • {a.appointmentTime}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REGISTRATION SUCCESS POPUP NOTIFICATION MODAL */}
      {registrationPopupData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-2xl animate-fade-in">
          <div className="relative w-full max-w-md glass-panel rounded-[32px] p-6 sm:p-8 space-y-4 border border-emerald-500/40 shadow-2xl text-center">
            <button
              onClick={() => {
                setRegistrationPopupData(null);
                fetchData();
              }}
              className="absolute top-4 right-4 w-9 h-9 rounded-2xl bg-white/10 text-slate-300 hover:text-white border border-white/15 flex items-center justify-center transition-all active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <CheckCircle2 className="w-9 h-9 text-emerald-400 animate-bounce" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-white tracking-tight">Patient Registered Successfully!</h3>
              <p className="text-xs text-slate-300">Patient profile created and saved.</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/30 text-left space-y-2 text-xs">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold">Patient Name:</span>
                <span className="font-extrabold text-white text-sm">{registrationPopupData.name}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold">Email:</span>
                <span className="font-mono text-teal-300">{registrationPopupData.email}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold">Mobile Number:</span>
                <span className="font-mono text-white">{registrationPopupData.mobile}</span>
              </div>
              {registrationPopupData.city && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Location:</span>
                  <span className="text-emerald-300 font-medium">{registrationPopupData.city}, {registrationPopupData.state} ({registrationPopupData.pincode})</span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setRegistrationPopupData(null);
                fetchData();
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 font-extrabold text-white text-xs sm:text-sm shadow-xl shadow-emerald-500/25 hover:brightness-110 active:scale-98 transition-all min-h-[48px]"
            >
              Done & Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
