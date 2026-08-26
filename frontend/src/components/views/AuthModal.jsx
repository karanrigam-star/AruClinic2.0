import React, { useState } from 'react';
import { X, Lock, Mail, Phone, UserCheck, ShieldCheck, MapPin, Sparkles, AlertCircle, ArrowRight, User, KeyRound, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LiquidDatePicker from '../common/LiquidDatePicker';
import LiquidSelect from '../common/LiquidSelect';

export default function AuthModal({ isOpen, onClose }) {
  const { loginStep1, loginStep2, register } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'login-otp' | 'register' | 'otp' | 'forgot' | 'reset'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSentMsg, setOtpSentMsg] = useState('');

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Patient Extra Details
  const [dateOfBirth, setDateOfBirth] = useState('1995-08-20');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');

  // Address & Location Lookup
  const [addressLine, setAddressLine] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [cityOptions, setCityOptions] = useState([]);
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');

  // Emergency Contact
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // OTP Fields
  const [otpCode, setOtpCode] = useState('');
  const [devOtpCode, setDevOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  if (!isOpen) return null;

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

  // Step 1 Sign In Handler: Verify Password & Dispatch Real-Time Brevo Email OTP
  const handleLoginStep1Submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginStep1(email, password);
      setDevOtpCode(res.otpCodeForDev || '');
      setOtpSentMsg(`A 6-digit verification code has been sent to your email: ${email}`);
      setMode('login-otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Sign In Handler: Verify 6-digit OTP Code & Issue Token
  const handleLoginStep2Submit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpCode || otpCode.length < 6) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    setLoading(true);
    try {
      await loginStep2(email, otpCode);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (!mobileNumber || mobileNumber.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/otp/send', { email, mobileNumber });
      setDevOtpCode(res.data.otpCodeForDev || '');
      setOtpSentMsg(`A 6-digit verification code has been sent to your email: ${email}`);
      setMode('otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpCode || otpCode.length < 6) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await api.post('/auth/otp/verify', { email, otpCode });
      if (verifyRes.data.status) {
        await register({
          email,
          password,
          firstName,
          lastName,
          mobileNumber,
          role: 'ROLE_PATIENT',
          dateOfBirth,
          gender,
          bloodGroup,
          addressLine,
          pincode,
          city,
          district,
          state: stateName,
          emergencyContactName,
          emergencyContactPhone,
          emergencyContact: emergencyContactPhone || mobileNumber
        });
        onClose();
      } else {
        setError('Invalid OTP code. Please re-enter.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setDevOtpCode(res.data.otpCodeForDev);
      setOtpSentMsg(`Reset code sent to ${email}`);
      setMode('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process request');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, otpCode, newPassword });
      setMode('login');
      setError('Password successfully reset! You can now login.');
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 pt-2.5 sm:pt-4 bg-slate-950/80 backdrop-blur-xl animate-fade-in overflow-y-auto no-scrollbar">
      <div className="relative w-full max-w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl glass-panel rounded-3xl sm:rounded-[32px] p-4 sm:p-7 border border-slate-700/80 shadow-2xl space-y-3.5 sm:space-y-4 max-h-[96vh] overflow-y-auto no-scrollbar">
        {/* Mobile Pull Handle Bar */}
        <div className="w-12 h-1.5 rounded-full bg-slate-700 mx-auto sm:hidden mb-0.5" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all active:scale-95 z-10"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-0.5 pt-0.5">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-brand-500/20">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
          <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
            {mode === 'login' && 'Welcome Back to AruClinic'}
            {mode === 'login-otp' && 'OTP Verification'}
            {mode === 'register' && 'Patient Registration'}
            {mode === 'otp' && 'OTP Verification'}
            {mode === 'forgot' && 'Reset Password'}
            {mode === 'reset' && 'Enter New Password'}
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-400">
            {mode === 'login' && 'Enter your credentials to access your portal'}
            {mode === 'login-otp' && otpSentMsg}
            {mode === 'register' && 'Create your patient account to access healthcare services'}
            {mode === 'otp' && otpSentMsg}
          </p>
        </div>

        {error && (
          <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. LOGIN MODE STEP 1: PASSWORD VERIFICATION */}
        {mode === 'login' && (
          <form onSubmit={handleLoginStep1Submit} className="space-y-4 max-w-md mx-auto">
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="patient@aruclinic.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input text-xs sm:text-sm font-medium min-h-[44px]"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-slate-300 font-semibold">Password</label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs text-brand-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input text-xs sm:text-sm font-medium min-h-[44px]"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-brand-500 font-extrabold text-white shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[48px]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying Credentials...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign In to Portal <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>

            <div className="pt-2 text-center text-xs text-slate-400 border-t border-slate-800">
              Don't have a patient account?{' '}
              <button
                type="button"
                onClick={() => { setError(''); setMode('register'); }}
                className="text-brand-300 font-bold hover:underline"
              >
                Register Now
              </button>
            </div>
          </form>
        )}

        {/* 1.5. LOGIN MODE STEP 2: OTP VERIFICATION */}
        {mode === 'login-otp' && (
          <form onSubmit={handleLoginStep2Submit} className="space-y-4 max-w-md mx-auto animate-fade-in">
            <div className="p-4 rounded-3xl bg-slate-900/90 border border-teal-500/30 space-y-2.5 text-center">
              <p className="text-xs text-slate-300">
                A 6-digit verification code has been dispatched to:
              </p>
              <p className="font-mono text-sm font-black text-teal-300 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
                {email}
              </p>
              {devOtpCode && (
                <div className="mt-2 p-2.5 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-mono flex items-center justify-between">
                  <span>Demo Code: <span className="text-white font-bold font-mono tracking-widest">{devOtpCode}</span></span>
                  <button 
                    type="button" 
                    onClick={() => setOtpCode(devOtpCode)} 
                    className="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/40 text-[11px] font-bold text-white transition-all active:scale-95"
                  >
                    Auto-fill Code
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Enter 6-Digit OTP Code *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="e.g. 849204"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl glass-input text-center text-lg font-mono font-black tracking-widest min-h-[48px] border-brand-500/50"
                />
                <KeyRound className="w-5 h-5 text-brand-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 font-extrabold text-white shadow-xl shadow-emerald-500/25 hover:brightness-110 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[50px]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" /> Verify OTP
                </span>
              )}
            </button>

            <div className="pt-2 text-center text-xs">
              <button
                type="button"
                onClick={() => { setMode('login'); setOtpCode(''); setError(''); }}
                className="text-slate-400 hover:text-white underline"
              >
                ← Back to Password Login
              </button>
            </div>
          </form>
        )}

        {/* 2. REGISTER MODE */}
        {mode === 'register' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Personal Information */}
              <div className="space-y-3.5 glass-card p-4 sm:p-5 rounded-3xl border border-slate-800">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                  <User className="w-4 h-4 text-brand-400" />
                  <span className="font-extrabold text-xs text-white">Personal Information</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-300 font-semibold block mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="First Name *"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-300 font-semibold block mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Last Name *"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-300 font-semibold block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="patient@aruclinic.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-300 font-semibold block mb-1">Mobile (10-Digit) *</label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      placeholder="Mobile *"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                      className="w-full p-3 rounded-2xl glass-input text-xs font-mono min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-300 font-semibold block mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Password *"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                    />
                  </div>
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

              {/* Right Column: Location & Emergency Contact */}
              <div className="space-y-3.5 glass-card p-4 sm:p-5 rounded-3xl border border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-400" />
                    <span className="font-extrabold text-xs text-white">Address & Location Lookup</span>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-300 font-semibold block mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="House/Building No., Street Name"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-300 font-semibold block mb-1">Pin Code *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="Pin Code *"
                      value={pincode}
                      onChange={handlePincodeChange}
                      className="w-full p-3 rounded-2xl glass-input text-xs font-mono font-bold min-h-[44px]"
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
                        <label className="text-[11px] text-teal-300 font-semibold block mb-1">City *</label>
                        <input
                          type="text"
                          required
                          placeholder="City *"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="District"
                    value={district}
                    readOnly
                    className="w-full p-3 rounded-2xl glass-input text-xs bg-slate-900/60 text-slate-300 font-medium min-h-[44px]"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={stateName}
                    readOnly
                    className="w-full p-3 rounded-2xl glass-input text-xs bg-slate-900/60 text-slate-300 font-medium min-h-[44px]"
                  />
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <span className="font-extrabold text-xs text-rose-400 block">Emergency Contact Person</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Contact Name"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                    />
                    <input
                      type="text"
                      maxLength={10}
                      placeholder="Contact Phone"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full p-3 rounded-2xl glass-input text-xs font-mono min-h-[44px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-teal-600 via-brand-600 to-indigo-600 font-extrabold text-white shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[50px]"
            >
              {loading ? 'Sending Security OTP...' : 'Send Security OTP & Continue'}
            </button>

            <div className="pt-2 text-center text-xs text-slate-400 border-t border-slate-800">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setError(''); setMode('login'); }}
                className="text-brand-300 font-bold hover:underline"
              >
                Sign In Instead
              </button>
            </div>
          </form>
        )}

        {/* 3. VERIFY REGISTRATION OTP MODE */}
        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtpAndRegister} className="space-y-4 max-w-md mx-auto">
            <div className="p-4 rounded-3xl bg-slate-900/90 border border-brand-500/30 space-y-2.5 text-center">
              <p className="text-xs text-slate-300">
                A 6-digit verification code has been sent to your email:
              </p>
              <p className="font-mono text-sm font-black text-brand-300 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
                {email}
              </p>
              {devOtpCode && (
                <div className="mt-2 p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold flex items-center justify-between">
                  <span>Dev / Test OTP Code: <span className="text-white underline">{devOtpCode}</span></span>
                  <button type="button" onClick={() => setOtpCode(devOtpCode)} className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/40 text-[10px] text-amber-200">Autofill</button>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Enter 6-Digit OTP Code *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="e.g. 123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl glass-input text-center text-lg font-mono font-black tracking-widest min-h-[48px]"
                />
                <KeyRound className="w-5 h-5 text-brand-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 font-extrabold text-white shadow-xl shadow-emerald-500/25 hover:brightness-110 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2 min-h-[50px]"
            >
              {loading ? 'Verifying OTP...' : 'Verify OTP'}
            </button>
          </form>
        )}

        {/* 4. FORGOT PASSWORD MODE */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4 max-w-md mx-auto">
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Registered Email Address</label>
              <input
                type="email"
                required
                placeholder="patient@aruclinic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-brand-500 font-extrabold text-white shadow-lg text-xs sm:text-sm min-h-[48px]"
            >
              {loading ? 'Sending Reset Code...' : 'Send Password Reset Code'}
            </button>
          </form>
        )}

        {/* 5. RESET PASSWORD MODE */}
        {mode === 'reset' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4 max-w-md mx-auto">
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">6-Digit Reset Code *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="Enter 6-digit OTP code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full p-3 rounded-2xl glass-input text-center text-lg font-mono font-bold min-h-[44px]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter your new strong password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-3 rounded-2xl glass-input text-xs min-h-[44px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 font-extrabold text-white shadow-lg text-xs sm:text-sm min-h-[48px]"
            >
              {loading ? 'Resetting Password...' : 'Confirm & Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
