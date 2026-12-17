import { useEffect, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import { Appointments, AuthForm, Booking, Doctors } from './pages/BookingPages.jsx';
import './booking.css';

const sessionKey = 'doctor-appointment-session';
function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey));
    return session?.token && session.user?.id ? session : null;
  } catch {
    return null;
  }
}

function ClinicApp() {
  const [session, setSession] = useState(readSession);
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  function updateSession(next) {
    setSession(next);
    if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next));
    else sessionStorage.removeItem(sessionKey);
  }
  return (
    <div className="clinic-app">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="clinic-header">
        <div className="clinic-nav">
          <Link className="clinic-brand" to="/"><span aria-hidden="true">+</span> Doctor Appointment</Link>
          <nav aria-label="Main navigation">
            <NavLink to="/doctors">Find a doctor</NavLink>
            <NavLink to="/appointments">My appointments</NavLink>
            {session ? <button className="text-button" onClick={() => updateSession(null)}>Sign out</button> : <NavLink className="nav-signin" to="/signin">Sign in</NavLink>}
          </nav>
        </div>
      </header>
      <main id="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/signin" element={<AuthForm key="signin" onAuth={updateSession} />} />
          <Route path="/register" element={<AuthForm key="register" onAuth={updateSession} register />} />
          <Route path="/book/:id" element={<Booking session={session} signOut={() => updateSession(null)} />} />
          <Route path="/appointments" element={<Appointments session={session} signOut={() => updateSession(null)} />} />
          <Route path="*" element={<div className="clinic-shell"><h1>Page not found</h1><Link to="/doctors">Find a doctor</Link></div>} />
        </Routes>
      </main>
      <footer className="clinic-footer"><div><strong>Doctor Appointment</strong><span>Portfolio demo. Not a real clinic. Do not enter medical information.</span></div></footer>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><ClinicApp /></BrowserRouter>;
}
