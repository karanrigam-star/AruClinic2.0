import { withGuestContact, withGuestAppointment, GuestContact } from '../common/GuestContact';
import React, { useState, useEffect } from 'react';
import { User, Calendar, FilePlus, CheckCircle, Clock, Users, Award, Shield, Activity, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LiquidSelect from '../common/LiquidSelect';

export default function DoctorPortal() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'queue' | 'patients' | 'rx_writer' | 'schedule' | 'profile'

  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctorData, setDoctorData] = useState(null);

  // New Prescription Form
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('');
  const [medicineName, setMedicineName] = useState('Paracetamol 500mg');
  const [dosage, setDosage] = useState('1 tab twice daily');
  const [durationDays, setDurationDays] = useState(5);
  const [rxSuccessMsg, setRxSuccessMsg] = useState('');

  useEffect(() => {
    fetchDoctorData();

    // Auto-poll database every 4 seconds for real-time appointment queue & patient updates
    const interval = setInterval(() => {
      fetchDoctorData();
    }, 4000);

    return () => clearInterval(interval);
  }, [user]);

  const fetchDoctorData = async () => {
    try {
      if (user) {
        const uId = user.userId || user.id;
        const docRes = await api.get(`/doctors/user/${uId}`);
        setDoctorData(docRes.data);

        const dId = docRes.data.id;
        const apptRes = await api.get(`/appointments/doctor/${dId}`);
        setAppointments(apptRes.data.map(withGuestAppointment));

        const ptsRes = await api.get('/patients');
        setPatients(ptsRes.data.map(withGuestContact));
      }
    } catch (err) {
      console.error('Error fetching doctor data:', err);
    }
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    if (!doctorData) return;
    try {
      await api.post('/prescriptions', {
        patientId: selectedPatientId || (patients[0]?.id || 1),
        doctorId: doctorData.id,
        symptoms,
        diagnosis,
        advice,
        items: [
          { medicineName, dosage, durationDays: Number(durationDays) }
        ]
      });
      setRxSuccessMsg('Electronic Prescription issued!');
      setSymptoms('');
      setDiagnosis('');
      setAdvice('');
      setTimeout(() => setRxSuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (apptId, status) => {
    try {
      await api.put(`/appointments/${apptId}/status`, { status });
      fetchDoctorData();
    } catch (err) {
      console.error(err);
    }
  };

  const subTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'queue', label: 'Appointment Queue' },
    { id: 'patients', label: 'My Patients' },
    { id: 'rx_writer', label: 'Write Prescription' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'profile', label: 'Doctor Profile' },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Frosted Doctor Header */}
      <div className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wide">
            Physician Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            Dr. {user?.firstName} {user?.lastName}
          </h1>
          <p className="text-xs text-slate-400">{doctorData?.department || 'General Medicine'} • {doctorData?.qualification || 'MBBS, MD'}</p>
        </div>

        {/* Mobile Sub-Tab Navigation */}
        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar pb-1">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeSubTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 scale-105'
                  : 'glass-card text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl glass-card text-center space-y-1">
              <Calendar className="w-5 h-5 text-indigo-400 mx-auto" />
              <p className="text-2xl font-extrabold text-white">{appointments.length}</p>
              <p className="text-[11px] text-slate-400">Total Consultations</p>
            </div>
            <div className="p-4 rounded-2xl glass-card text-center space-y-1">
              <Users className="w-5 h-5 text-brand-400 mx-auto" />
              <p className="text-2xl font-extrabold text-white">{patients.length}</p>
              <p className="text-[11px] text-slate-400">Patients Managed</p>
            </div>
            <div className="p-4 rounded-2xl glass-card text-center space-y-1">
              <Award className="w-5 h-5 text-amber-400 mx-auto" />
              <p className="text-2xl font-extrabold text-white">{doctorData?.experienceYears || 10}+ Yrs</p>
              <p className="text-[11px] text-slate-400">Experience</p>
            </div>
            <div className="p-4 rounded-2xl glass-card text-center space-y-1">
              <Activity className="w-5 h-5 text-emerald-400 mx-auto animate-pulse" />
              <p className="text-2xl font-extrabold text-white">Active</p>
              <p className="text-[11px] text-slate-400">Status</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. APPOINTMENT QUEUE */}
      {activeSubTab === 'queue' && (
        <div className="space-y-4">
          <h2 className="text-base font-bold">Today's Appointment Queue ({appointments.length})</h2>
          {appointments.map((appt) => (
            <div key={appt.id} className="p-4 rounded-2xl glass-card space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-white text-sm">
                  {appt.patient?.user?.firstName} {appt.patient?.user?.lastName}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  appt.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {appt.status}
                </span>
              </div>
              <p className="text-xs text-slate-400">Time: {appt.appointmentTime} • Date: {appt.appointmentDate}</p>
              {appt.reason && <p className="text-xs text-slate-300 italic">"{appt.reason}"</p>}

              {appt.status !== 'COMPLETED' && (
                <button
                  onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                  className="w-full py-2 rounded-xl bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold"
                >
                  Mark Consultation Completed
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 3. MY PATIENTS */}
      {activeSubTab === 'patients' && (
        <div className="space-y-4">
          <h2 className="text-base font-bold">Patient Records ({patients.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {patients.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl glass-card space-y-2">
                <p className="font-bold text-white text-sm">{p.user?.firstName} {p.user?.lastName}</p>
                <p className="text-xs text-slate-400">Mobile: {p.user?.mobileNumber}</p>
                <p className="text-xs text-brand-300">Blood Group: {p.bloodGroup || 'Not recorded'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. PRESCRIPTION WRITER */}
      {activeSubTab === 'rx_writer' && (
        <div className="glass-panel p-6 rounded-3xl max-w-xl mx-auto space-y-4">
          <h2 className="text-base font-bold">Issue Electronic Prescription</h2>
          {rxSuccessMsg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold text-center">{rxSuccessMsg}</div>}

          <form onSubmit={handleCreatePrescription} className="space-y-3 text-xs">
            <LiquidSelect
              label="Select Patient *"
              value={selectedPatientId}
              onChange={setSelectedPatientId}
              options={patients.map((p) => ({
                label: `${p.user?.firstName} ${p.user?.lastName} (${p.user?.mobileNumber})`,
                value: p.id
              }))}
            />

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Diagnosis</label>
              <input
                type="text"
                required
                placeholder="e.g. Acute Viral Bronchitis"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full p-2.5 rounded-xl glass-input"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Prescribed Medication</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Medicine Name"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  className="w-full p-2.5 rounded-xl glass-input"
                />
                <input
                  type="text"
                  placeholder="Dosage"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  className="w-full p-2.5 rounded-xl glass-input"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Doctor Remarks</label>
              <textarea
                rows={2}
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                placeholder="Rest and drink warm fluids."
                className="w-full p-2.5 rounded-xl glass-input"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-brand-600 text-white font-bold"
            >
              Sign & Issue Prescription
            </button>
          </form>
        </div>
      )}

      {/* 5. SCHEDULE & 6. PROFILE */}
      {activeSubTab === 'schedule' && (
        <div className="glass-panel p-6 rounded-3xl text-center text-slate-400 text-xs">
          Schedule shifts: Mon - Fri (09:00 AM - 05:00 PM). Active.
        </div>
      )}

      {activeSubTab === 'profile' && (
        <div className="glass-panel p-6 rounded-3xl max-w-md mx-auto text-xs space-y-2">
          <p className="font-bold text-white text-sm">Dr. {user?.firstName} {user?.lastName}</p>
          <p className="text-slate-300">Department: {doctorData?.department}</p>
          <p className="text-slate-300">Qualification: {doctorData?.qualification}</p>
        </div>
      )}
    </div>
  );
}
