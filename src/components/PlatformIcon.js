import React from 'react';
import { Briefcase, Compass, Globe } from 'lucide-react';

export const PLATFORM_META = {
  LinkedIn: { bg: '#e8f3ff', color: '#0a66c2', label: 'LinkedIn' },
  Naukri: { bg: '#edf2ff', color: '#275df5', label: 'Naukri' },
  Indeed: { bg: '#eef4ff', color: '#0284c7', label: 'Indeed' },
  GitHub: { bg: '#f1f5f9', color: '#1e293b', label: 'GitHub' },
  Google: { bg: '#eef6ff', color: '#2563eb', label: 'Google' },
  WhatsApp: { bg: '#dcfce7', color: '#16a34a', label: 'WhatsApp' },
  Instagram: { bg: '#fce7f3', color: '#db2777', label: 'Instagram' },
  Direct: { bg: '#e0f7fa', color: '#0891b2', label: 'Direct' },
  Unknown: { bg: '#f1f5f9', color: '#64748b', label: 'Unknown' },
};

function renderPlatformGlyph(platform) {
  switch (platform) {
    case 'LinkedIn':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <path
            fill="currentColor"
            stroke="none"
            fillRule="evenodd"
            d="M4 1.5h16A2.5 2.5 0 0 1 22.5 4v16a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 20V4A2.5 2.5 0 0 1 4 1.5Zm.8 8h3V19h-3ZM6.3 4.8a1.73 1.73 0 1 0 0 3.46 1.73 1.73 0 1 0 0-3.46Zm3.5 4.7V19h3v-4.8c0-1.28.4-2.4 1.9-2.4 1.48 0 1.6 1.34 1.6 2.48V19h3v-5.3c0-2.6-.6-4.5-3.6-4.5-1.44 0-2.4.8-2.8 1.55h-.05V9.5Z"
          />
        </svg>
      );
    case 'Naukri':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <circle cx="12" cy="5.2" r="2.6" fill="currentColor" stroke="none" />
          <path
            fill="currentColor"
            stroke="none"
            d="M7.2 19.8v-6.9a4.8 4.8 0 0 1 9.6 0v6.9h-2.9v-6.6a1.9 1.9 0 0 0-3.8 0v6.6H7.2Z"
          />
        </svg>
      );
    case 'Google':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <path
            fill="#4285F4"
            stroke="none"
            d="M21.8 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.5Z"
          />
          <path
            fill="#34A853"
            stroke="none"
            d="M12 22c2.76 0 5.07-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
          />
          <path
            fill="#FBBC05"
            stroke="none"
            d="M6.3 13.74A5.97 5.97 0 0 1 5.98 12c0-.61.11-1.2.32-1.74V7.62H2.89a10 10 0 0 0 0 8.76l3.41-2.64Z"
          />
          <path
            fill="#EA4335"
            stroke="none"
            d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.98 14.75 2 12 2a10 10 0 0 0-9.11 5.62l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
          />
        </svg>
      );
    case 'GitHub':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <path
            fill="currentColor"
            stroke="none"
            d="M12 .9a11.4 11.4 0 0 0-3.6 22.2c.57.1.78-.24.78-.55l-.02-2.13c-3.17.69-3.84-1.35-3.84-1.35-.52-1.32-1.27-1.67-1.27-1.67-1.03-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.74 2.66 1.24 3.31.94.1-.74.4-1.24.72-1.52-2.53-.29-5.19-1.27-5.19-5.64 0-1.24.44-2.26 1.18-3.06-.12-.29-.51-1.45.11-3.02 0 0 .97-.31 3.14 1.17a10.81 10.81 0 0 1 5.72 0c2.18-1.48 3.13-1.17 3.13-1.17.63 1.57.24 2.73.12 3.02.73.8 1.17 1.82 1.17 3.06 0 4.38-2.66 5.34-5.2 5.63.41.35.77 1.04.77 2.12l-.01 3.14c0 .31.2.66.79.55A11.4 11.4 0 0 0 12 .9Z"
          />
        </svg>
      );
    case 'WhatsApp':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <path
            fill="currentColor"
            stroke="none"
            d="M12 2a9.93 9.93 0 0 0-8.48 15.1L2 22l5.06-1.46A9.93 9.93 0 1 0 12 2Zm5.79 14.08c-.24.68-1.41 1.3-1.95 1.38-.51.07-1.15.1-1.86-.12-.44-.14-1-.32-1.72-.63-3.02-1.3-4.99-4.33-5.14-4.53-.15-.2-1.23-1.64-1.23-3.12 0-1.48.78-2.21 1.06-2.51.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.53.25.6.86 2.11.94 2.26.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.3.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.65-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.73-.17 1.41Z"
          />
        </svg>
      );
    case 'Instagram':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="platform-glyph">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle
            cx="12"
            cy="12"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'Indeed':
      return <Briefcase size={15} aria-hidden="true" />;
    case 'Direct':
      return <Compass size={15} aria-hidden="true" />;
    default:
      return <Globe size={15} aria-hidden="true" />;
  }
}

export function PlatformBadge({ platform = 'Direct' }) {
  const key = PLATFORM_META[platform] ? platform : 'Unknown';
  const meta = PLATFORM_META[key];

  return (
    <span
      className="platform-badge"
      style={{ '--plat-bg': meta.bg, '--plat-fg': meta.color }}
    >
      <span className="platform-icon-box" aria-hidden="true">
        {renderPlatformGlyph(key)}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

export function PlatformGlyph({ platform = 'Direct' }) {
  const key = PLATFORM_META[platform] ? platform : 'Unknown';
  const meta = PLATFORM_META[key];

  return (
    <span
      className="platform-icon-box"
      style={{ backgroundColor: meta.bg, color: meta.color }}
      aria-hidden="true"
    >
      {renderPlatformGlyph(key)}
    </span>
  );
}
