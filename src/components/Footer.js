import React from 'react';
import brandMark from '../assets/brandMark.svg';
import { useAnalytics } from '../context/AnalyticsContext';
import { profile } from '../data/portfolioData';
import Icon from './Icon';

function Footer() {
  const { trackEvent, navigateToAdmin } = useAnalytics();

  return (
    <footer id="contact">
      <div className="wrap">
        <div className="foot-main">
          <div>
            <h2>Get in touch</h2>
            <p>I’m open to .NET full stack and backend roles.</p>
          </div>
          <div className="addresses">
            <a
              className="button primary"
              href={`mailto:${profile.email}`}
              onClick={() => trackEvent('contact_click')}
            >
              <Icon name="mail" />
              {profile.email}
            </a>
            <a
              href={profile.phoneHref}
              onClick={() => trackEvent('contact_click')}
            >
              {profile.phone}
            </a>
          </div>
        </div>
        <div className="foot-end">
          <span className="foot-brand">
            <a
              href="#home"
              className="foot-brand-link"
              aria-label="HRS, Hariram Shankar G, home"
            >
              <img
                className="footer-logo"
                width="38"
                height="29"
                src={brandMark}
                alt=""
              />
            </a>
            <span>© 2026 Hariram Shankar G</span>
          </span>
          <div>
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('contact_click')}
            >
              GitHub
            </a>
            <a
              href={profile.linkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('contact_click')}
            >
              LinkedIn
            </a>
            <a
              href="#/admin"
              className="foot-admin-link"
              onClick={(event) => {
                event.preventDefault();
                navigateToAdmin();
              }}
            >
              Analytics
            </a>
            <a href="#home">Back to top</a>
          </div>
        </div>
        <p className="foot-privacy">
          Analytics notice: Anonymous browser visits, referral platform, device metrics, session
          duration, and portfolio actions are recorded automatically in Indian Standard Time for up
          to 30 days without fingerprinting or personal data scraping; only aggregate counts are
          retained permanently.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
