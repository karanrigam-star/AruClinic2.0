import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/common/Header';
import BottomNav from './components/common/BottomNav';
import NotificationModal from './components/common/NotificationModal';
import LandingHeroView from './components/views/LandingHeroView';
import GuestBooking from './components/views/GuestBooking';
import AuthModal from './components/views/AuthModal';
import PatientPortal from './components/views/PatientPortal';
import DoctorPortal from './components/views/DoctorPortal';
import ReceptionistPortal from './components/views/ReceptionistPortal';
import AdminPortal from './components/views/AdminPortal';

function MainContent() {
  const { user, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('hero'); // 'hero' | 'book' | 'dashboard'
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const isStaff = hasRole('ROLE_RECEPTIONIST') || hasRole('ROLE_DOCTOR') || hasRole('ROLE_ADMIN');

  // Route newly logged-in user to their dashboard once upon initial login
  const [hasRoutedOnLogin, setHasRoutedOnLogin] = useState(false);

  useEffect(() => {
    if (user && !hasRoutedOnLogin) {
      setActiveTab('dashboard');
      setHasRoutedOnLogin(true);
    } else if (!user && hasRoutedOnLogin) {
      setHasRoutedOnLogin(false);
      setActiveTab('hero');
    }
  }, [user, hasRoutedOnLogin]);

  const renderDashboard = () => {
    if (!user) return <LandingHeroView onOpenAuth={() => setIsAuthOpen(true)} onSelectTab={setActiveTab} />;

    if (hasRole('ROLE_ADMIN')) return <AdminPortal />;
    if (hasRole('ROLE_DOCTOR')) return <DoctorPortal />;
    if (hasRole('ROLE_RECEPTIONIST')) return <ReceptionistPortal />;
    return <PatientPortal />;
  };

  return (
    <div className="min-h-screen bg-darkBg text-slate-100 flex flex-col justify-between selection:bg-brand-500 selection:text-white">
      <div>
        <Header
          onOpenAuth={() => setIsAuthOpen(true)}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenNotifications={() => setIsNotificationOpen(true)}
        />

        <main className="w-full max-w-[1680px] mx-auto px-2 sm:px-6 lg:px-8 pt-1.5 pb-4 sm:py-6">
          {activeTab === 'hero' && (
            <LandingHeroView
              onOpenAuth={() => setIsAuthOpen(true)}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'book' && (
            <div className="w-full">
              {!user ? (
                <GuestBooking onHome={() => setActiveTab('hero')} />
              ) : (
                <PatientPortal initialSubTab="book" />
              )}
            </div>
          )}

          {activeTab === 'dashboard' && renderDashboard()}
        </main>
      </div>

      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <AuthModal onBook={() => { setIsAuthOpen(false); setActiveTab('book'); }} isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <NotificationModal isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}
