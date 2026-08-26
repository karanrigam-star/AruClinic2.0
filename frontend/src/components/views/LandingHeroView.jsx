import React, { useEffect, useRef } from 'react';
import { Sparkles, Calendar, ShieldCheck, HeartPulse, ArrowRight, Activity, Clock, PhoneCall, Award, Users } from 'lucide-react';
import MedicalCanvas from '../3d/MedicalCanvas';
import gsap from 'gsap';

export default function LandingHeroView({ onOpenAuth, onSelectTab }) {
  const heroRef = useRef();
  const cardContainerRef = useRef();

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.gsap-fade', {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={heroRef} className="space-y-12 pb-16">
      {/* Mobile-First Hero Section */}
      <section className="relative min-h-[85vh] flex flex-col justify-between pt-4 overflow-hidden rounded-3xl glass-panel p-6 border border-slate-800/80">
        {/* Glow Effects */}
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6 text-center sm:text-left max-w-2xl">
          <div className="gsap-fade inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-brand-400 animate-spin" />
            <span>Mobile-First Medical Ecosystem</span>
          </div>

          <h1 className="gsap-fade text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.15]">
            Next-Gen Healthcare <br />
            <span className="bg-gradient-to-r from-brand-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              Digital Portal
            </span>
          </h1>

          <p className="gsap-fade text-slate-300 text-sm sm:text-base leading-relaxed">
            Experience 100% precision healthcare. Book appointments, manage electronic prescriptions, track medical history, and access instant billing with real-time anatomical visualization.
          </p>

          <div className="gsap-fade flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => onSelectTab('book')}
              className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 font-bold text-white shadow-xl shadow-brand-500/25 hover:brightness-110 active:scale-95 transition-all"
            >
              <Calendar className="w-5 h-5" />
              <span>Book Appointment Now</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <button
              onClick={onOpenAuth}
              className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl glass-card font-semibold text-slate-200 hover:text-white border border-slate-700/60 active:scale-95 transition-all"
            >
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span>Patient & Doctor Sign In</span>
            </button>
          </div>
        </div>

        {/* Interactive Canvas Container */}
        <div className="relative z-10 w-full h-[320px] sm:h-[420px] my-4 rounded-2xl overflow-hidden glass-card border border-brand-500/20">
          <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-darkBg/80 border border-slate-700 text-[11px] font-medium text-brand-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            <span>Interactive DNA Helix (Drag to rotate)</span>
          </div>
          <MedicalCanvas />
        </div>

        {/* Quick Highlights Bar */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-2xl glass-card text-center space-y-1">
            <p className="text-2xl font-extrabold text-brand-400">99.8%</p>
            <p className="text-[11px] text-slate-400 font-medium">Diagnostic Precision</p>
          </div>
          <div className="p-3 rounded-2xl glass-card text-center space-y-1">
            <p className="text-2xl font-extrabold text-indigo-400">24 / 7</p>
            <p className="text-[11px] text-slate-400 font-medium">Express Care Desk</p>
          </div>
          <div className="p-3 rounded-2xl glass-card text-center space-y-1">
            <p className="text-2xl font-extrabold text-teal-300">15k+</p>
            <p className="text-[11px] text-slate-400 font-medium">Patients Managed</p>
          </div>
          <div className="p-3 rounded-2xl glass-card text-center space-y-1">
            <p className="text-2xl font-extrabold text-amber-400">4.9 ★</p>
            <p className="text-[11px] text-slate-400 font-medium">Patient Ratings</p>
          </div>
        </div>
      </section>

      {/* Specialty Care Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Clinical Specialties</h2>
            <p className="text-xs text-slate-400">Expert care tailored for mobile convenience</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl glass-card space-y-3">
            <div className="w-12 h-12 rounded-xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center text-brand-400">
              <HeartPulse className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base">Cardiology & Heart Care</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Comprehensive cardiovascular evaluations with ECG visualization and prescription tracking.
            </p>
          </div>

          <div className="p-5 rounded-2xl glass-card space-y-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base">General Internal Medicine</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Routine health checkups, chronic disease management, and instant digital medical history access.
            </p>
          </div>

          <div className="p-5 rounded-2xl glass-card space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base">Pediatrics & Family Care</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Dedicated healthcare for infants, children, and families with automated vaccination reminders.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
