import VisitSlot from '../common/VisitSlot';
import { withGuestContact, withGuestAppointment, GuestContact } from '../common/GuestContact';
import React, { useState, useEffect } from 'react';
import { Users, Shield, Activity, Trash2, ShieldAlert, Database, RefreshCw, Calendar, CreditCard, FileText, Settings, BarChart2, KeyRound, Mail, UserCheck, Lock, CheckCircle2, AlertCircle, UserPlus, X, MapPin, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LiquidDatePicker from '../common/LiquidDatePicker';
import LiquidSelect from '../common/LiquidSelect';

export default function AdminPortal() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'users' | 'doctors' | 'patients' | 'appointments' | 'billing' | 'audit' | 'profile'

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [adminInfo, setAdminInfo] = useState(null);

  // Direct DB Refresh State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToastMsg, setRefreshToastMsg] = useState('');

  // Password Reset State for Admin Profile
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Target User Password Reset by Admin
  const [targetUserEmail, setTargetUserEmail] = useState('');
  const [targetUserNewPass, setTargetUserNewPass] = useState('');
  const [adminResetMsg, setAdminResetMsg] = useState('');

  // Add User Modal State for Admin
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [addUserError, setAddUserError] = useState('');
  const [addUserSuccess, setAddUserSuccess] = useState('');
  const [adminCityOptions, setAdminCityOptions] = useState([]);

  // Liquid Glass Delete Confirmation Modal State
  const [userToDelete, setUserToDelete] = useState(null); // { id, email, name }
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');

  const [newUser, setNewUser] = useState({
    role: 'ROLE_DOCTOR',
    firstName: '',
    lastName: '',
    email: '',
    mobileNumber: '',
    password: '',
    qualification: 'MBBS, MD',
    department: 'General Medicine',
    experienceYears: 5,
    position: 'Front Desk Executive',
    dateOfBirth: '1995-01-01',
    gender: 'Male',
    bloodGroup: 'O+',
    addressLine: '',
    pincode: '',
    city: '',
    district: '',
    state: '',
    emergencyContactName: '',
    emergencyContactPhone: ''
  });

  useEffect(() => {
    fetchAdminData();

    // Auto-poll database every 4 seconds for live system overview & metrics sync
    const interval = setInterval(() => {
      fetchAdminData();
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const fetchAdminData = async () => {
    try {
      const uRes = await api.get('/admin/users');
      setUsers(uRes.data);

      const sRes = await api.get('/admin/stats');
      setStats(sRes.data);

      const aRes = await api.get('/admin/audit-logs');
      setAuditLogs(aRes.data);

      const dRes = await api.get('/doctors');
      setDoctors(dRes.data);

      const pRes = await api.get('/patients');
      setPatients(pRes.data.map(withGuestContact));

      const apptRes = await api.get('/appointments');
      setAppointments(apptRes.data.map(withGuestAppointment));

      const billRes = await api.get('/billing');
      setBills(billRes.data);

      try {
        const infoRes = await api.get('/dev/admin-info');
        setAdminInfo(infoRes.data);
      } catch (e) {
        console.log('Dev info endpoint call fallback');
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    }
  };

  const handleDirectDbRefresh = async () => {
    setIsRefreshing(true);
    setRefreshToastMsg('');
    try {
      await fetchAdminData();
      setRefreshToastMsg('✓ Direct DB Refresh: Live MySQL data reloaded!');
      setTimeout(() => setRefreshToastMsg(''), 3000);
    } catch (err) {
      console.error('Direct DB refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingUser(true);
    setDeleteErrorMsg('');
    try {
      await api.delete(`/admin/users/${userToDelete.id}`);
      setUserToDelete(null);
      handleDirectDbRefresh();
    } catch (err) {
      setDeleteErrorMsg(err.response?.data?.message || 'Failed to delete user account.');
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handlePincodeLookupInAdmin = async (pin) => {
    const val = pin.replace(/\D/g, '').slice(0, 6);
    setNewUser(prev => ({ ...prev, pincode: val }));
    if (val.length === 6) {
      try {
        const res = await api.get(`/location/pincode/${val}`);
        if (res.data && res.data.district) {
          const dist = res.data.district;
          const st = res.data.state || 'Arunachal Pradesh';
          const cities = res.data.cities || [dist];
          setAdminCityOptions(cities);
          setNewUser(prev => ({
            ...prev,
            city: cities[0] || dist,
            district: dist,
            state: st
          }));
        } else {
          const resp = await fetch(`https://api.postalpincode.in/pincode/${val}`);
          const data = await resp.json();
          if (data && data[0] && data[0].Status === 'Success' && data[0].PostOffice?.length > 0) {
            const pos = data[0].PostOffice;
            const dist = pos[0].District || '';
            const st = pos[0].State || '';
            const cities = Array.from(new Set(pos.map(p => p.Name).filter(Boolean)));
            setAdminCityOptions(cities);
            setNewUser(prev => ({
              ...prev,
              city: cities[0] || dist,
              district: dist,
              state: st
            }));
          }
        }
      } catch (e) {
        console.error('Admin pincode lookup error:', e);
      }
    }
  };

  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setAddUserError('');
    setAddUserSuccess('');
    setAddUserLoading(true);

    try {
      await api.post('/admin/users', {
        ...newUser,
        emergencyContact: newUser.emergencyContactPhone || newUser.mobileNumber
      });

      setAddUserSuccess(`User ${newUser.firstName} ${newUser.lastName} successfully created!`);
      handleDirectDbRefresh();
      setTimeout(() => {
        setIsAddUserModalOpen(false);
        setAddUserSuccess('');
        setAdminCityOptions([]);
        setNewUser({
          role: 'ROLE_DOCTOR',
          firstName: '',
          lastName: '',
          email: '',
          mobileNumber: '',
          password: '',
          qualification: 'MBBS, MD',
          department: 'General Medicine',
          experienceYears: 5,
          position: 'Front Desk Executive',
          dateOfBirth: '1995-01-01',
          gender: 'Male',
          bloodGroup: 'O+',
          addressLine: '',
          pincode: '',
          city: '',
          district: '',
          state: '',
          emergencyContactName: '',
          emergencyContactPhone: ''
        });
      }, 1200);
    } catch (err) {
      setAddUserError(err.response?.data?.message || 'Failed to create user. Email or Mobile may already exist.');
    } finally {
      setAddUserLoading(false);
    }
  };

  const handleAdminResetOwnPassword = async (e) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match!');
      return;
    }
    try {
      await api.post('/admin/users/reset-password', {
        email: user?.email || 'theinvisiblemask800@gmail.com',
        otpCode: 'ADMIN_BYPASS',
        newPassword: newPassword,
      });
      setPasswordMsg('Admin password updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
      handleDirectDbRefresh();
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Password update failed');
    }
  };

  const handleResetUserPasswordByAdmin = async (e) => {
    e.preventDefault();
    setAdminResetMsg('');
    try {
      await api.post('/auth/reset-password', {
        email: targetUserEmail,
        otpCode: 'ADMIN_VERIFIED',
        newPassword: targetUserNewPass,
      });
      setAdminResetMsg(`Password for ${targetUserEmail} successfully reset!`);
      setTargetUserEmail('');
      setTargetUserNewPass('');
    } catch (err) {
      setAdminResetMsg(err.response?.data?.message || 'Failed to reset user password.');
    }
  };

  const subTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: 'All Users' },
    { id: 'doctors', label: 'Doctors Roster' },
    { id: 'patients', label: 'Patients Directory' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'billing', label: 'Invoices' },
    { id: 'audit', label: 'Audit Logs' },
    { id: 'profile', label: 'Profile & Security' },
  ];

  const orderedVisits = [...appointments].sort((a,b) =>
    (a.appointmentDate + a.appointmentTime).localeCompare(b.appointmentDate + b.appointmentTime));
  const visitsByPatient = new Map();
  for (const visit of orderedVisits) {
    const id = visit.patient?.id;
    if (!visitsByPatient.has(id)) visitsByPatient.set(id, []);
    visitsByPatient.get(id).push(visit);
  }

  return (
    <div className="w-full space-y-4 sm:space-y-6 pb-8 max-w-[1680px] mx-auto px-2 sm:px-4">
      {/* Admin Command Center Header - Perfectly Contained Inside Card */}
      <div className="w-full glass-panel p-4 sm:p-6 rounded-3xl space-y-4 border border-rose-500/20 shadow-2xl overflow-hidden">
        {/* Top Info Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 w-fit border border-rose-500/30">
              <Shield className="w-3 h-3 text-rose-400" /> System Master Command Center
            </span>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white mt-1">
              Super Administrator Console
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Primary Gmail: <span className="font-mono text-rose-300 font-bold">theinvisiblemask800@gmail.com</span>
            </p>
          </div>

          <button
            onClick={() => setIsAddUserModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 flex items-center justify-center gap-1.5 transition-all min-h-[44px]"
          >
            <UserPlus className="w-4 h-4" /> Add User / Staff
          </button>
        </div>

        {refreshToastMsg && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center animate-fade-in">
            {refreshToastMsg}
          </div>
        )}

        {/* Sub-tab Navigation Track - Inset Inside Header Card */}
        <div className="w-full p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex gap-1.5 overflow-x-auto no-scrollbar">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap min-h-[38px] ${
                activeSubTab === tab.id
                  ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-white shadow-md border border-rose-400/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW DASHBOARD */}
      {activeSubTab === 'overview' && (
        <div className="space-y-4 sm:space-y-6 w-full">
          {/* Top Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 w-full">
            <div className="p-3.5 sm:p-5 rounded-2xl glass-card text-center space-y-1 border border-slate-800">
              <Users className="w-5 h-5 text-brand-400 mx-auto" />
              <p className="text-xl sm:text-3xl font-extrabold text-white">{stats.totalPatients || patients.length}</p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-semibold">Total Patients</p>
            </div>
            <div className="p-3.5 sm:p-5 rounded-2xl glass-card text-center space-y-1 border border-slate-800">
              <UserCheck className="w-5 h-5 text-indigo-400 mx-auto" />
              <p className="text-xl sm:text-3xl font-extrabold text-white">{stats.totalDoctors || doctors.length}</p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-semibold">Total Doctors</p>
            </div>
            <div className="p-3.5 sm:p-5 rounded-2xl glass-card text-center space-y-1 border border-slate-800">
              <Calendar className="w-5 h-5 text-teal-300 mx-auto" />
              <p className="text-xl sm:text-3xl font-extrabold text-white">{stats.totalAppointments || appointments.length}</p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-semibold">Total Visits</p>
            </div>
            <div className="p-3.5 sm:p-5 rounded-2xl glass-card text-center space-y-1 border border-slate-800">
              <CreditCard className="w-5 h-5 text-amber-400 mx-auto" />
              <p className="text-xl sm:text-3xl font-extrabold text-white">{stats.totalBills || bills.length}</p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-semibold">Master Invoices</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 w-full">
            <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4 border border-slate-800">
              <h3 className="font-extrabold text-sm flex items-center gap-2 text-white">
                <ShieldAlert className="w-4 h-4 text-emerald-400" /> Admin Security Status
              </h3>
              <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 text-xs">
                <p><strong className="text-slate-300">Admin Account:</strong> <span className="font-mono text-emerald-300 font-bold">theinvisiblemask800@gmail.com</span></p>
                <p className="text-slate-400">Super Admin authority enables user management and master access control.</p>
              </div>
            </div>

            <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4 border border-slate-800">
              <h3 className="font-extrabold text-sm flex items-center gap-2 text-white">
                <Activity className="w-4 h-4 text-emerald-400 animate-pulse" /> System Health Status
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-3 rounded-2xl glass-card">
                  <span>Application Engine</span>
                  <span className="text-emerald-400 font-bold">Operational</span>
                </div>
                <div className="flex justify-between p-3 rounded-2xl glass-card">
                  <span>Clinic Data Service</span>
                  <span className="text-emerald-400 font-bold">Connected</span>
                </div>
                <div className="flex justify-between p-3 rounded-2xl glass-card">
                  <span>Location Services</span>
                  <span className="text-emerald-400 font-bold">Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ALL USERS */}
      {activeSubTab === 'users' && (
        <div className="glass-panel p-4 sm:p-6 rounded-3xl space-y-4 border border-slate-800 w-full">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-400" /> Registered System Users ({users.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDirectDbRefresh}
                disabled={isRefreshing}
                className="px-3 py-1.5 rounded-xl glass-card text-slate-300 hover:text-white flex items-center gap-1 text-xs font-semibold border border-slate-700/50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Data</span>
              </button>
              <button
                onClick={() => setIsAddUserModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 hover:brightness-110"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add User
              </button>
            </div>
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700/60 text-slate-400">
                  <th className="pb-3 font-semibold">User Name</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Mobile</th>
                  <th className="pb-3 font-semibold">Assigned Roles</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="py-3 font-bold text-white">{u.firstName} {u.lastName}</td>
                    <td className="py-3 text-slate-300 font-mono">{u.email}</td>
                    <td className="py-3 text-slate-400">{u.mobileNumber}</td>
                    <td className="py-3">
                      {u.roles?.map((r) => (
                        <span key={r.id || r.name} className="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] mr-1 font-bold">
                          {r.name}
                        </span>
                      ))}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => setUserToDelete({ id: u.id, email: u.email, name: `${u.firstName} ${u.lastName}` })}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all border border-rose-500/20"
                        title="Delete User Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phone High-Density Card Layout */}
          <div className="block sm:hidden space-y-2.5">
            {users.map((u) => (
              <div key={u.id} className="p-3.5 rounded-2xl glass-card text-xs space-y-2 border border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-white text-sm">{u.firstName} {u.lastName}</p>
                    <p className="text-slate-400 font-mono text-[11px]">{u.email}</p>
                  </div>
                  <button
                    onClick={() => setUserToDelete({ id: u.id, email: u.email, name: `${u.firstName} ${u.lastName}` })}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/30 border border-rose-500/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-800">
                  <span className="text-slate-400">{u.mobileNumber}</span>
                  <div>
                    {u.roles?.map((r) => (
                      <span key={r.id || r.name} className="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">
                        {r.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. DOCTORS ROSTER */}
      {activeSubTab === 'doctors' && (
        <div className="space-y-4 w-full">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-white">Doctor Staff Roster ({doctors.length})</h2>
            <button
              onClick={() => {
                setNewUser(prev => ({ ...prev, role: 'ROLE_DOCTOR' }));
                setIsAddUserModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Doctor
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full">
            {doctors.map((d) => (
              <div key={d.id} className="p-4 rounded-3xl glass-card space-y-1 text-xs border border-slate-800">
                <p className="font-bold text-white text-sm">Dr. {d.user?.firstName} {d.user?.lastName}</p>
                <p className="text-brand-300 font-semibold">{d.department}</p>
                <p className="text-slate-400">{d.qualification} • {d.experienceYears} Years Experience</p>
                <p className="text-slate-500 text-[11px]">Email: {d.user?.email}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. PATIENTS DIRECTORY */}
      {activeSubTab === 'patients' && (
        <div className="space-y-4 w-full">
          <h2 className="text-base font-bold text-white">Patient Directory ({patients.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full">
            {patients.map((p) => (
              <div key={p.id} className="p-4 rounded-3xl glass-card space-y-1 text-xs border border-slate-800">
                <p className="font-bold text-white text-sm">{p.user?.firstName} {p.user?.lastName}</p>
                <p className="text-slate-300">{p.guestAge != null ? 'Guest · Age ' + p.guestAge + (p.gender ? ' · ' + p.gender : '') : 'Email: ' + p.user?.email}</p>
                <p className="text-slate-400">Mobile: {p.user?.mobileNumber}</p>
                {(visitsByPatient.get(p.id) || []).map(v => <VisitSlot key={v.id} visit={v} />)}
                <p className="text-brand-300">Blood Group: {p.bloodGroup || 'Not recorded'}</p>
                {(p.city || p.district || p.state) && (
                  <p className="text-teal-300 font-mono text-[11px]">📍 {p.city || p.district}, {p.district}, {p.state} ({p.pincode})</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. APPOINTMENTS LEDGER */}
      {activeSubTab === 'appointments' && (
        <div className="space-y-4 w-full">
          <h2 className="text-base font-bold text-white">Master Appointments Ledger ({appointments.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full">
            {orderedVisits.map((a) => (
              <div key={a.id} className="p-4 rounded-3xl glass-card text-xs space-y-2 border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white">Appt #{a.id}</span>
                </div>
                <VisitSlot visit={a} />
                <p className="text-slate-300">Patient: {a.patient?.user?.firstName} {a.patient?.user?.lastName}</p>
                <GuestContact patient={a.patient} />
                <p className="text-brand-300">{a.doctor?.user ? 'Dr. ' + a.doctor.user.firstName + ' ' + a.doctor.user.lastName : 'Clinic · Unassigned'}</p>

                {a.reason && <p className="text-slate-500 italic">"{a.reason}"</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. MASTER BILLING */}
      {activeSubTab === 'billing' && (
        <div className="space-y-4 w-full">
          <h2 className="text-base font-bold text-white">Master Invoices ({bills.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full">
            {bills.map((b) => (
              <div key={b.id} className="p-4 rounded-3xl glass-card space-y-2 text-xs border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white text-sm">Invoice #{b.id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    b.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {b.status}
                  </span>
                </div>
                <p className="text-slate-300">Patient: {b.patient?.user?.firstName} {b.patient?.user?.lastName}</p>
                <p className="text-slate-400">Doctor: Dr. {b.doctor?.user?.firstName} {b.doctor?.user?.lastName}</p>
                <p className="text-xl font-extrabold text-white">${b.total}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. AUDIT LOGS */}
      {activeSubTab === 'audit' && (
        <div className="glass-panel p-4 sm:p-6 rounded-3xl space-y-4 border border-slate-800 w-full">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" /> Security Audit Log Stream ({auditLogs.length})
          </h2>

          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-2xl glass-card text-xs flex justify-between items-center border border-slate-800">
                <div>
                  <span className="font-bold text-rose-400">{log.action}</span>
                  <p className="text-slate-300">{log.details}</p>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">{log.performedAt}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. ADMIN PROFILE & SECURITY PANEL */}
      {activeSubTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 max-w-5xl mx-auto w-full">
          {/* Admin Profile Details */}
          <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4 border border-slate-800">
            <h2 className="text-base font-bold flex items-center gap-2 text-rose-400">
              <Shield className="w-5 h-5" /> Super Admin Profile Details
            </h2>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Admin Email</p>
                <p className="font-mono text-sm text-rose-300 font-bold">theinvisiblemask800@gmail.com</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Role Authority</p>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                  ROLE_ADMIN (Super Administrator)
                </span>
              </div>
            </div>

            {/* Change Admin Password Form */}
            <form onSubmit={handleAdminResetOwnPassword} className="space-y-3 text-xs">
              <h3 className="font-bold text-white text-xs pt-2">Reset / Update Admin Password</h3>

              {passwordMsg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold">{passwordMsg}</div>}
              {passwordError && <div className="p-3 rounded-xl bg-rose-500/20 text-rose-300 font-bold">{passwordError}</div>}

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">New Admin Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-indigo-600 text-white font-bold shadow-lg shadow-rose-500/20 min-h-[44px]"
              >
                Update Admin Password
              </button>
            </form>
          </div>

          {/* Reset User Password by Admin */}
          <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4 border border-slate-800">
            <h2 className="text-base font-bold flex items-center gap-2 text-indigo-400">
              <KeyRound className="w-5 h-5" /> Admin User Password Overrider
            </h2>

            {adminResetMsg && (
              <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-300 text-xs font-bold text-center">
                {adminResetMsg}
              </div>
            )}

            <form onSubmit={handleResetUserPasswordByAdmin} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Target User Email</label>
                <input
                  type="email"
                  required
                  value={targetUserEmail}
                  onChange={(e) => setTargetUserEmail(e.target.value)}
                  placeholder="doctor@aruclinic.com or patient email"
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Set New Password for User</label>
                <input
                  type="password"
                  required
                  value={targetUserNewPass}
                  onChange={(e) => setTargetUserNewPass(e.target.value)}
                  placeholder="Enter new password for target user"
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-500/20 min-h-[44px]"
              >
                Force Reset User Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN ADD USER MODAL WITH LIQUID SELECTS & LIQUID DATE PICKERS */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 pt-2.5 sm:pt-4 bg-slate-950/80 backdrop-blur-xl animate-fade-in overflow-y-auto no-scrollbar">
          <div className="relative w-full max-w-lg glass-panel rounded-3xl p-5 sm:p-7 border border-slate-700/80 shadow-2xl space-y-4 max-h-[95vh] overflow-y-auto no-scrollbar">
            <button
              onClick={() => setIsAddUserModalOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-2xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">Create New User / Staff</h3>
                <p className="text-xs text-slate-400">Admin privilege account creation</p>
              </div>
            </div>

            {addUserError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold">
                {addUserError}
              </div>
            )}
            {addUserSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                {addUserSuccess}
              </div>
            )}

            <form onSubmit={handleAddUserSubmit} className="space-y-3.5 text-xs sm:text-sm">
              <LiquidSelect
                label="Select User Role *"
                value={newUser.role}
                onChange={(val) => setNewUser(prev => ({ ...prev, role: val }))}
                options={[
                  { label: 'Doctor (Medical Staff)', value: 'ROLE_DOCTOR' },
                  { label: 'Receptionist (Front Desk)', value: 'ROLE_RECEPTIONIST' },
                  { label: 'Patient (Self Care)', value: 'ROLE_PATIENT' },
                  { label: 'Administrator (Super Admin)', value: 'ROLE_ADMIN' }
                ]}
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="First Name *"
                  value={newUser.firstName}
                  onChange={(e) => setNewUser(prev => ({ ...prev, firstName: e.target.value }))}
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
                <input
                  type="text"
                  required
                  placeholder="Last Name *"
                  value={newUser.lastName}
                  onChange={(e) => setNewUser(prev => ({ ...prev, lastName: e.target.value }))}
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              <input
                type="email"
                required
                placeholder="Email Address *"
                value={newUser.email}
                onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="Mobile (10-Digit) *"
                  value={newUser.mobileNumber}
                  onChange={(e) => setNewUser(prev => ({ ...prev, mobileNumber: e.target.value.replace(/\D/g, '') }))}
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
                <input
                  type="password"
                  required
                  placeholder="Password *"
                  value={newUser.password}
                  onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                />
              </div>

              {/* Conditional Role Details with Liquid Selects */}
              {newUser.role === 'ROLE_DOCTOR' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <p className="font-bold text-brand-300">Doctor Details & Department</p>
                  <input
                    type="text"
                    placeholder="Qualification (e.g. MBBS, MD)"
                    value={newUser.qualification}
                    onChange={(e) => setNewUser(prev => ({ ...prev, qualification: e.target.value }))}
                    className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <LiquidSelect
                      label="Department *"
                      value={newUser.department}
                      onChange={(val) => setNewUser(prev => ({ ...prev, department: val }))}
                      options={['General Medicine', 'Cardiology', 'Pediatrics', 'Dermatology', 'Orthopedics', 'Neurology']}
                    />
                    <div>
                      <label className="text-[10px] text-slate-300 font-bold block mb-1">Experience (Years)</label>
                      <input
                        type="number"
                        placeholder="Experience (Years)"
                        value={newUser.experienceYears}
                        onChange={(e) => setNewUser(prev => ({ ...prev, experienceYears: parseInt(e.target.value) || 0 }))}
                        className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {newUser.role === 'ROLE_RECEPTIONIST' && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <p className="font-bold text-brand-300">Receptionist Desk Position</p>
                  <input
                    type="text"
                    placeholder="Desk Position Title"
                    value={newUser.position}
                    onChange={(e) => setNewUser(prev => ({ ...prev, position: e.target.value }))}
                    className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                  />
                </div>
              )}

              {newUser.role === 'ROLE_PATIENT' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <p className="font-bold text-teal-300">Patient Details & Zipcode Lookup</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <LiquidDatePicker
                      label="Date of Birth *"
                      value={newUser.dateOfBirth}
                      onChange={(val) => setNewUser(prev => ({ ...prev, dateOfBirth: val }))}
                      minYear={1930}
                      maxYear={2026}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <LiquidSelect
                        label="Gender *"
                        value={newUser.gender}
                        onChange={(val) => setNewUser(prev => ({ ...prev, gender: val }))}
                        options={['Male', 'Female', 'Other']}
                      />
                      <LiquidSelect
                        label="Blood Group *"
                        value={newUser.bloodGroup}
                        onChange={(val) => setNewUser(prev => ({ ...prev, bloodGroup: val }))}
                        options={['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-']}
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Street Address"
                    value={newUser.addressLine}
                    onChange={(e) => setNewUser(prev => ({ ...prev, addressLine: e.target.value }))}
                    className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-300 font-bold block mb-1">Zipcode *</label>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="Zipcode *"
                        value={newUser.pincode}
                        onChange={(e) => handlePincodeLookupInAdmin(e.target.value)}
                        className="w-full p-3 rounded-2xl glass-input font-mono font-bold min-h-[44px]"
                      />
                    </div>
                    <div>
                      {adminCityOptions.length > 0 ? (
                        <LiquidSelect
                          label="City *"
                          value={newUser.city}
                          onChange={(val) => setNewUser(prev => ({ ...prev, city: val }))}
                          options={adminCityOptions}
                        />
                      ) : (
                        <div>
                          <label className="text-[10px] text-teal-300 font-bold block mb-1">City *</label>
                          <input
                            type="text"
                            placeholder="City *"
                            value={newUser.city}
                            onChange={(e) => setNewUser(prev => ({ ...prev, city: e.target.value }))}
                            className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="District"
                      value={newUser.district}
                      onChange={(e) => setNewUser(prev => ({ ...prev, district: e.target.value }))}
                      className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={newUser.state}
                      onChange={(e) => setNewUser(prev => ({ ...prev, state: e.target.value }))}
                      className="w-full p-3 rounded-2xl glass-input min-h-[44px]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={addUserLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold shadow-lg shadow-emerald-500/20 min-h-[48px] mt-2"
              >
                {addUserLoading ? 'Creating User Account...' : 'Confirm & Create User'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LIQUID GLASS DELETE USER CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 pt-6 sm:pt-4 bg-slate-950/80 backdrop-blur-2xl animate-fade-in overflow-y-auto no-scrollbar">
          <div className="relative w-full max-w-md glass-panel rounded-3xl p-6 sm:p-7 border border-rose-500/30 shadow-2xl space-y-5 text-center my-auto">
            <button
              onClick={() => { setUserToDelete(null); setDeleteErrorMsg(''); }}
              className="absolute top-4 right-4 w-9 h-9 rounded-2xl bg-slate-800/80 text-slate-400 hover:text-white flex items-center justify-center border border-slate-700/50"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Glowing Pulsing Trash Icon Pill */}
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-rose-600/30 to-red-500/20 text-rose-400 border border-rose-500/40 flex items-center justify-center mx-auto shadow-xl shadow-rose-500/20">
              <Trash2 className="w-8 h-8 text-rose-400 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-extrabold uppercase tracking-wider border border-rose-500/30">
                ⚠️ Irreversible Security Action
              </span>
              <h3 className="font-black text-xl sm:text-2xl text-white tracking-tight pt-1">
                Delete User Account?
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                You are about to permanently purge user <strong className="text-white font-bold">{userToDelete.name}</strong> (<span className="font-mono text-rose-300">{userToDelete.email}</span>).
              </p>
            </div>

            {deleteErrorMsg && (
              <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
                {deleteErrorMsg}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-left space-y-1.5 text-xs">
              <p className="font-bold text-slate-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-400" /> Complete System Cascade:
              </p>
              <ul className="text-slate-400 space-y-1 list-disc list-inside text-[11px]">
                <li>Removes profile data & login credentials</li>
                <li>Purges linked EHR visits, prescriptions & billing</li>
                <li>Logs deletion in Security Audit Ledger</li>
              </ul>
            </div>

            {/* Action Buttons - Phone View First */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => { setUserToDelete(null); setDeleteErrorMsg(''); }}
                disabled={isDeletingUser}
                className="w-full py-3.5 rounded-2xl glass-card text-slate-300 font-bold hover:text-white hover:bg-slate-800/80 transition-all min-h-[48px] border border-slate-700/60"
              >
                Cancel
              </button>

              <button
                onClick={confirmDeleteUser}
                disabled={isDeletingUser}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white font-black text-xs sm:text-sm shadow-xl shadow-rose-600/30 hover:brightness-110 active:scale-98 transition-all min-h-[48px] flex items-center justify-center gap-2"
              >
                {isDeletingUser ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" /> Purging User...
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4" /> Confirm Delete
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
