import React from 'react';
import { profile } from '../data/portfolioData';
import Icon from './Icon';

function Footer() {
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
          <span>© 2026 Hariram Shankar G</span>
          <div>
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href={profile.linkedInUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href="#top">Back to top</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
