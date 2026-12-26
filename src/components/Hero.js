import React from 'react';
import portIllustration from '../assets/port-illustration.webp';
import { useAnalytics } from '../context/AnalyticsContext';
import { profile } from '../data/portfolioData';
import Icon from './Icon';
import ViewCounter from './ViewCounter';

function Hero() {
  const { totalViews, viewsLoaded, trackEvent } = useAnalytics();

  return (
    <section id="home" className="wrap hero" aria-labelledby="name">
      <div className="intro">
        <div className="meta">
          <span className="open">{profile.availability}</span>
          <i />
          <span>
            <Icon name="pin" />
            {profile.location}
          </span>
          <i />
          <ViewCounter count={totalViews} loading={!viewsLoaded} />
        </div>
        <h1 id="name">{profile.name}</h1>
        <p className="role">{profile.role}</p>
        <p className="lead">{profile.lead}</p>
        <div className="actions">
          <a className="button primary" href="#projects">
            <Icon name="grid" />
            View projects
          </a>
          <a
            className="button"
            href={`mailto:${profile.email}`}
            onClick={() => trackEvent('contact_click')}
          >
            <Icon name="mail" />
            Email me
          </a>
          <span className="social">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              title="GitHub"
              onClick={() => trackEvent('contact_click')}
            >
              <Icon name="github" />
            </a>
            <a
              href={profile.linkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              title="LinkedIn"
              onClick={() => trackEvent('contact_click')}
            >
              <Icon name="linkedin" />
            </a>
          </span>
        </div>
        <div className="facts">
          <span>
            <strong>{profile.experienceSummaryValue}</strong> {profile.experienceSummaryLabel}
          </span>
          <i />
          <a href="#certification">
            <b className="ms" aria-hidden="true" />
            {profile.certQuickLabel}
          </a>
        </div>
      </div>
      <div className="art">
        <img
          src={portIllustration}
          alt="Isometric illustration of port cargo shipping, containers, crane, truck, and warehouse systems"
          width="1254"
          height="1254"
        />
      </div>
    </section>
  );
}

export default Hero;
