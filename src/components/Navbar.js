import React, { useEffect, useRef, useState } from 'react';
import brandMark from '../assets/brandMark.svg';
import { profile } from '../data/portfolioData';
import Icon from './Icon';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef(null);
  const burgerRef = useRef(null);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (burgerRef.current && !burgerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
      if (
        event.key === 'Tab' &&
        event.target === burgerRef.current &&
        !event.shiftKey &&
        menuOpen
      ) {
        event.preventDefault();
        navRef.current?.querySelector('a')?.focus();
      }
    };

    const handleFocusIn = (event) => {
      if (event.target instanceof Element && !event.target.closest('header')) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleHomeScroll = (event) => {
    closeMenu();
    if (!/jsdom/i.test(window.navigator.userAgent)) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', '#home');
      }
    }
  };

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="wrap bar">
          <a
            href="#home"
            className="brand"
            aria-label="Hariram Shankar G, home"
            onClick={handleHomeScroll}
          >
            <img
              className="brand-logo"
              width="40"
              height="40"
              src={brandMark}
              alt=""
            />
            {profile.brandName}
            <span>.</span>
          </a>
          <nav
            id="menu-links"
            ref={navRef}
            className={menuOpen ? 'active' : undefined}
            aria-label="Main"
          >
            <a href="#projects" onClick={closeMenu}>
              Projects
            </a>
            <a href="#experience" onClick={closeMenu}>
              Experience
            </a>
            <a href="#skills" onClick={closeMenu}>
              Skills
            </a>
            <a href="#contact" onClick={closeMenu}>
              Contact
            </a>
          </nav>
          <a
            className="button resume"
            href={`${process.env.PUBLIC_URL}${profile.resumePath}`}
            download={profile.resumeDownloadName}
          >
            <Icon name="file" />
            Download résumé
          </a>
          <button
            id="burger"
            ref={burgerRef}
            type="button"
            aria-controls="menu-links"
            aria-label="Navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>
    </>
  );
}

export default Navbar;
