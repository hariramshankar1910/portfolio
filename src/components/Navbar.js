import React, { useEffect, useRef, useState } from 'react';
import brandMark from '../assets/brandMark.svg';
import { useAnalytics } from '../context/AnalyticsContext';
import './Navbar.css';

const standardLinks = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' }
];

// The hull's centre sits on the current section's route marker.
function Vessel() {
  return (
    <svg className="hn-vessel" viewBox="0 0 112 52" focusable="false">
      <path d="M23 31V16h15v15m-17-15v-5h19v5" fill="#effaff" />
      <path d="M24 13h5m3 0h5m-11 6h8m-8 4h8" stroke="#16406b" strokeWidth="2" />
      <path d="M29 11V4m-5 3h10" stroke="#c3eaff" strokeWidth="2" />
      <circle cx="29" cy="3" r="2.2" fill="#ff8e43" />
      <rect x="41" y="8" width="29" height="22" rx="2" fill="#082d5e" stroke="#76dfff" />
      <image href={brandMark} x="44.5" y="10.5" width="22" height="17" preserveAspectRatio="xMidYMid meet" />
      <path d="M73 18V9h15v9z" fill="#ff8b3d" />
      <path d="M73 30V20h15v10z" fill="#32d0e6" />
      <path d="M90 30V20h11v10z" fill="#ffa94e" />
      <path d="M76 10v7m4-7v7m4-7v7m-8 4v7m4-7v7m4-7v7m9-7v7m4-7v7" stroke="#082c52" strokeOpacity=".4" strokeWidth="1.5" />
      <path d="M13 29h72l8-4h16l-5 9-11 9H23z" fill="#e6f8ff" />
      <path d="M20 38h79l-6 6H24z" fill="#fa8037" />
      <path d="M31 33h7m5 0h7m5 0h7" stroke="#153959" strokeWidth="2.5" />
      <circle cx="97" cy="30" r="2" fill="#153959" />
      <path className="hn-wake" d="M4 43h13m-6 4h31m9 0h12m7 0h27" stroke="#6ee7ff" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

// A pair of small dock silhouettes frame the interactive route.
function Dock({ side }) {
  return (
    <svg className={'hn-dock hn-dock-' + side} aria-hidden="true" viewBox="0 0 312 64" focusable="false">
      <g fill="#22669b">
        <path d="M0 62V42h21v-8h13v13h19v-7h26v11h32v-6h14v-9h19v16h15V40h19v8h10V37h18v14h37V39h21v3h12v11h29v9Z" opacity=".62" />
        <path d="M0 60h312v4H0zM5 49h20v9H5zm23 0h20v9H28zm0-12h20v9H28zm53 13h22v8H81zm25 0h22v8h-22zm0-10h22v8h-22zm42 11h23v7h-23zm27 0h23v7h-23zm70 0h20v7h-20zm24 0h20v7h-20z" />
      </g>
      <g stroke="#489acc" strokeWidth="2" fill="none">
        <path d="M55 59 65 9l11 50M59 40h13M60 33h10M30 24h94M31 23 65 9l56 15M104 24v14M207 60l10-34 10 34m-17-12h14m-37-10h70m-69 0 29-12 39 12m-14 0v9" />
        <path d="M65 8V3M217 27v-6" />
      </g>
      <path d="M95 35h18v8H95zM235 45h14v6h-14z" fill="#6baada" />
      <circle cx="65" cy="3" r="2.2" fill="#ff974d" />
      <circle cx="217" cy="21" r="2" fill="#ff974d" />
    </svg>
  );
}

export default function Navbar({
  homeId = 'home',
  links = standardLinks,
  resumeUrl = './Hariram_Shankar_G_Resume.pdf'
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pointed, setPointed] = useState(null);
  const { trackEvent } = useAnalytics();
  const bar = useRef(null);
  const toggle = useRef(null);
  const stops = [{ id: homeId, label: 'Home' }, ...links];
  const selected = pointed ?? active;
  const position = (index) => ((index + 0.5) / stops.length) * 100 + '%';

  useEffect(() => {
    const sections = links.map((link) => document.getElementById(link.id));
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!bar.current) return;
      const offset = bar.current.offsetHeight + Math.min(window.innerHeight * 0.2, 145);
      let found = 0;
      let lastTop = -Infinity;
      sections.forEach((section, i) => {
        if (!section) return;
        const y = section.getBoundingClientRect().top;
        if (y <= offset && y >= lastTop) {
          found = i + 1;
          lastTop = y;
        }
      });
      const bottom =
        Math.ceil(window.scrollY + window.innerHeight) >=
        document.documentElement.scrollHeight - 2;
      if (bottom && window.scrollY > 0) {
        const target = sections.findIndex((s) => s && '#' + s.id === window.location.hash);
        const aligned =
          target >= 0 &&
          sections[target].getBoundingClientRect().top >= bar.current.offsetHeight - 3;
        if (aligned) found = target + 1;
        else {
          sections.forEach((section, i) => {
            if (!section) return;
            const y = section.getBoundingClientRect().top;
            if (y < window.innerHeight && y >= lastTop) {
              found = i + 1;
              lastTop = y;
            }
          });
        }
      }
      setActive(found);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onScroll = () => {
      setPointed(null);
      schedule();
    };
    const outside = (event) => {
      if (!bar.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (
        event.key === 'Escape' &&
        toggle.current?.getAttribute('aria-expanded') === 'true'
      ) {
        setOpen(false);
        toggle.current.focus();
      }
    };
    const onResize = () => {
      setOpen(false);
      setPointed(null);
      schedule();
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', schedule);
    window.addEventListener('load', schedule);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', schedule);
      window.removeEventListener('load', schedule);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', onKey);
    };
  }, [links]);

  const choose = (index) => {
    setOpen(false);
    setPointed(null);
    setActive(index);
  };

  return (
    <header className={'hn' + (stops.length > 5 ? ' hn-more' : '')} ref={bar}>
      <Dock side="left" />
      <Dock side="right" />
      <div className="hn-row">
        <a
          href={'#' + homeId}
          className="hn-name"
          aria-label="HRS, Hariram Shankar G, home"
          onClick={() => choose(0)}
        >
          <img src={brandMark} width="570" height="440" alt="HRS" draggable="false" />
        </a>
        <a
          className="hn-resume"
          href={resumeUrl}
          download="Hariram_Shankar_G_Resume.pdf"
          onClick={() => {
            setOpen(false);
            trackEvent('resume_download');
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6" />
          </svg>
          <span>
            <span className="hn-long">Download </span>résumé
          </span>
        </a>
        <button
          className="hn-toggle"
          type="button"
          ref={toggle}
          aria-expanded={open}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-controls="hn-links"
          onClick={() => setOpen((v) => !v)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d={open ? 'M5 5l14 14M19 5 5 19' : 'M3 5h18M3 12h18M3 19h18'} />
          </svg>
        </button>
        <div className="hn-chart">
          <nav
            aria-label="Main"
            id="hn-links"
            className={'hn-links' + (open ? ' hn-open' : '')}
            onPointerLeave={() => setPointed(null)}
            onBlur={() => setPointed(null)}
          >
            {stops.map(({ id, label }, i) => (
              <a
                key={id}
                href={'#' + id}
                aria-current={active === i ? 'location' : undefined}
                onFocus={() => setPointed(i)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setPointed(i);
                }}
                onClick={() => choose(i)}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="hn-route" aria-hidden="true">
            {stops.map(({ id }, i) => (
              <i
                key={id}
                style={{ left: position(i) }}
                className={i === selected ? 'hn-arrived' : ''}
              />
            ))}
            <div className="hn-carrier" style={{ left: position(selected) }}>
              <Vessel />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
