import React from 'react';
import brandMark from '../assets/brandMark.svg';
import { profile } from '../data/portfolioData';
import Icon from './Icon';

function Footer() {
  const handleBackToTop = (event) => {
    if (!/jsdom/i.test(window.navigator.userAgent)) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', '#home');
      }
    }
  };

  return (
    <footer id="contact">
      <div className="wrap">
        <div className="foot-main">
          <div>
            <h2>Get in touch</h2>
            <p>I’m open to .NET full stack and backend roles.</p>
          </div>
          <div className="addresses">
            <a className="button primary" href={`mailto:${profile.email}`}>
              <Icon name="mail" />
              {profile.email}
            </a>
            <a href={profile.phoneHref}>{profile.phone}</a>
          </div>
        </div>
        <div className="foot-end">
          <span className="foot-brand">
            <a
              href="#home"
              className="foot-brand-link"
              aria-label="Hariram Shankar G, home"
              onClick={handleBackToTop}
            >
              <img
                className="footer-logo"
                width="24"
                height="24"
                src={brandMark}
                alt=""
              />
            </a>
            <span>© 2026 Hariram Shankar G</span>
          </span>
          <div>
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href={profile.linkedInUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href="#home" onClick={handleBackToTop}>
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
