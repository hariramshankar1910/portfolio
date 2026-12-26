import React from 'react';
import './App.css';
import { AnalyticsProvider, useAnalytics } from './context/AnalyticsContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Skills from './components/Skills';
import Credentials from './components/Credentials';
import Footer from './components/Footer';
import AdminDashboard from './components/AdminDashboard';
import { profile } from './data/portfolioData';

const navLinks = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'certification', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
];

export function PortfolioContent() {
  const { isAdminRoute } = useAnalytics();

  if (isAdminRoute) {
    return <AdminDashboard />;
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
    </>
  );
}

function App({ tracker, initialTotalViews = null }) {
  return (
    <AnalyticsProvider tracker={tracker} initialTotalViews={initialTotalViews}>
      <PortfolioContent />
    </AnalyticsProvider>
  );
}

export default App;
