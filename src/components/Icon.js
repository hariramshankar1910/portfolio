import React from 'react';

const ICONS = {
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.8" />
    </>
  ),
  file: <path d="M5 2.5h9l5 5v14H5zM14 3v5h5m-11 4h8m-8 4h6" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 .9a11.4 11.4 0 0 0-3.6 22.2c.57.1.78-.24.78-.55l-.02-2.13c-3.17.69-3.84-1.35-3.84-1.35-.52-1.32-1.27-1.67-1.27-1.67-1.03-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.74 2.66 1.24 3.31.94.1-.74.4-1.24.72-1.52-2.53-.29-5.19-1.27-5.19-5.64 0-1.24.44-2.26 1.18-3.06-.12-.29-.51-1.45.11-3.02 0 0 .97-.31 3.14 1.17a10.81 10.81 0 0 1 5.72 0c2.18-1.48 3.13-1.17 3.13-1.17.63 1.57.24 2.73.12 3.02.73.8 1.17 1.82 1.17 3.06 0 4.38-2.66 5.34-5.2 5.63.41.35.77 1.04.77 2.12l-.01 3.14c0 .31.2.66.79.55A11.4 11.4 0 0 0 12 .9Z"
    />
  ),
  linkedin: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M4 1.5h16A2.5 2.5 0 0 1 22.5 4v16a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 20V4A2.5 2.5 0 0 1 4 1.5Zm.8 8h3V19h-3ZM6.3 4.8a1.73 1.73 0 1 0 0 3.46 1.73 1.73 0 1 0 0-3.46Zm3.5 4.7V19h3v-4.8c0-1.28.4-2.4 1.9-2.4 1.48 0 1.6 1.34 1.6 2.48V19h3v-5.3c0-2.6-.6-4.5-3.6-4.5-1.44 0-2.4.8-2.8 1.55h-.05V9.5Z"
    />
  ),
  box: <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5" />,
  ship: <path d="M5 18 2 12l10-4 10 4-3 6M6 10V5h12v5m-8-5V2h4v3m-2 3v10M2 20q2 2 5 0 2.5-2 5 0t5 0q2.5-2 5 0" />,
  scan: <path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8" />,
  reset: <path d="M4 4v6h6m-6 0A8.6 8.6 0 1 1 5 18" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
};

function Icon({ name, className }) {
  const shape = ICONS[name];
  if (!shape) return null;

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {shape}
    </svg>
  );
}

export default Icon;
