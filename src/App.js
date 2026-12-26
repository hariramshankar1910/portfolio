import React from 'react';
import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import './App.css';
import brandMark from './assets/brandMark.svg';
import { AnalyticsProvider, useAnalytics } from './context/AnalyticsContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Skills from './components/Skills';
import Credentials from './components/Credentials';
import Footer from './components/Footer';
import AdminDashboard from './components/AdminDashboard';
import AdminLoginModal from './components/AdminLoginModal';
import { profile } from './data/portfolioData';

const navLinks = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'certification', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
];

function ProtectedAdminRoute() {
  const {
    authLoading,
    adminCheckLoading,
    session,
    isAdmin,
    openLoginModal,
    navigateToPortfolio,
    signOutOwner,
    oauthCallbackError,
  } = useAnalytics();

  if (authLoading || adminCheckLoading) {
    return (
      <div className="adm-shell">
        <div className="adm-auth-card">
          <img src={brandMark} alt="HRS" className="adm-auth-logo" width="68" height="52" />
          <p className="adm-sub">Verifying administrator session…</p>
        </div>
      </div>
    );
  }

  const unauthorizedAccount = Boolean(session && !isAdmin);

  return (
    <div className="adm-shell">
      <div className="adm-auth-card">
        <div className="adm-auth-brand">
          <img src={brandMark} alt="HRS" className="adm-auth-logo" width="76" height="59" />
          <span className="adm-lock-pill adm-lock-error">
            <ShieldAlert size={14} aria-hidden="true" />
            Protected Route
          </span>
        </div>
        <h1>
          {unauthorizedAccount
            ? 'Administrator Access Required'
            : 'Unauthorized Direct Access Blocked'}
        </h1>
        <p className="adm-sub">
          {unauthorizedAccount
            ? 'Your signed-in account is not authorized to view individual visitor records or portfolio analytics.'
            : 'This route is protected by Supabase administrator authentication and Row Level Security. Sign in as the administrator to unlock the dashboard.'}
        </p>
        {oauthCallbackError ? <div className="adm-alert">{oauthCallbackError}</div> : null}
        <div className="adm-auth-actions">
          {unauthorizedAccount ? (
            <button type="button" className="adm-btn-primary" onClick={signOutOwner}>
              Sign out &amp; switch account
            </button>
          ) : (
            <button type="button" className="adm-btn-primary" onClick={openLoginModal}>
              <Lock size={16} aria-hidden="true" />
              Unlock Dashboard
            </button>
          )}
          <button
            type="button"
            className="adm-btn-secondary"
            onClick={navigateToPortfolio}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to portfolio
          </button>
        </div>
      </div>
    </div>
  );
}

export function PortfolioContent() {
  const { isAdminRoute, session, isAdmin, authLoading, adminCheckLoading } = useAnalytics();

  if (isAdminRoute) {
    const canViewDashboard = !authLoading && !adminCheckLoading && Boolean(session) && isAdmin;
    return (
      <>
        {canViewDashboard ? <AdminDashboard /> : <ProtectedAdminRoute />}
        <AdminLoginModal />
      </>
    );
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navbar
        homeId="home"
        links={navLinks}
        resumeUrl={`${process.env.PUBLIC_URL}${profile.resumePath}`}
      />
      <main id="main">
        <Hero />
        <Projects />
        <Experience />
        <Skills />
        <Credentials />
      </main>
      <Footer />
      <AdminLoginModal />
    </>
  );
}

function App({
  tracker,
  authAdapter = null,
  initialTotalViews = null,
  initialSession = null,
  initialIsAdmin = null,
}) {
  return (
    <AnalyticsProvider
      tracker={tracker}
      authAdapter={authAdapter}
      initialTotalViews={initialTotalViews}
      initialSession={initialSession}
      initialIsAdmin={initialIsAdmin}
    >
      <PortfolioContent />
    </AnalyticsProvider>
  );
}

export default App;
