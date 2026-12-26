const VISITOR_STORAGE_KEY = 'hrs_portfolio_visitor_id';
const SESSION_STORAGE_KEY = 'hrs_portfolio_session_key';

export const PLATFORMS = [
  { id: 'LinkedIn', label: 'LinkedIn', color: '#0a66c2' },
  { id: 'Naukri', label: 'Naukri', color: '#275df5' },
  { id: 'Indeed', label: 'Indeed', color: '#0284c7' },
  { id: 'GitHub', label: 'GitHub', color: '#1e293b' },
  { id: 'Google', label: 'Google', color: '#2563eb' },
  { id: 'WhatsApp', label: 'WhatsApp', color: '#16a34a' },
  { id: 'Instagram', label: 'Instagram', color: '#db2777' },
  { id: 'Direct', label: 'Direct', color: '#0891b2' },
  { id: 'Unknown', label: 'Unknown', color: '#64748b' },
];

function createRandomToken(prefix) {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `${prefix}_${window.crypto.randomUUID().replace(/-/g, '')}`;
  }
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${prefix}_${hex}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 14)}${Date.now().toString(36)}`;
}

export function getOrCreateVisitorId() {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-z0-9_-]{8,80}$/i.test(existing)) {
      return existing;
    }
    const created = createRandomToken('v');
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return createRandomToken('v');
  }
}

export function getOrCreateSessionKey() {
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-z0-9_-]{8,100}$/i.test(existing)) {
      return existing;
    }
    const created = createRandomToken('s');
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return createRandomToken('s');
  }
}

function classifySourceString(candidate) {
  const value = String(candidate || '').toLowerCase().trim();
  if (!value) return null;
  if (
    value.includes('linkedin') ||
    value.includes('lnkd.in') ||
    value.includes('com.linkedin.android')
  ) {
    return 'LinkedIn';
  }
  if (value.includes('naukri')) return 'Naukri';
  if (value.includes('indeed')) return 'Indeed';
  if (value.includes('github') || value.includes('gist.github')) return 'GitHub';
  if (
    /(^|\.)google\./.test(value) ||
    value === 'google' ||
    value.includes('com.google.android')
  ) {
    return 'Google';
  }
  if (value.includes('whatsapp') || value.includes('wa.me')) return 'WhatsApp';
  if (value.includes('instagram') || value.includes('ig.me')) return 'Instagram';
  return null;
}

export function detectReferralSource({
  referrer = typeof document !== 'undefined' ? document.referrer : '',
  search = typeof window !== 'undefined' ? window.location.search : '',
  currentHostname = typeof window !== 'undefined' ? window.location.hostname : '',
} = {}) {
  const params = new URLSearchParams(search || '');
  const utmSource = (
    params.get('utm_source') ||
    params.get('ref') ||
    params.get('source') ||
    ''
  ).trim();
  const utmMedium = (params.get('utm_medium') || '').trim();
  const utmCampaign = (params.get('utm_campaign') || '').trim();

  let referrerHost = '';
  if (referrer) {
    try {
      const parsed = new URL(referrer);
      const host = parsed.hostname.toLowerCase();
      if (host && host !== String(currentHostname || '').toLowerCase()) {
        referrerHost = host;
      }
    } catch {
      referrerHost = '';
    }
  }

  const fromUtm = classifySourceString(utmSource);
  const fromRef = classifySourceString(referrerHost);

  let platform = 'Direct';
  if (fromUtm) {
    platform = fromUtm;
  } else if (fromRef) {
    platform = fromRef;
  } else if (utmSource || referrerHost) {
    platform = 'Unknown';
  }

  return {
    platform,
    referrerHost,
    utmSource,
    utmMedium,
    utmCampaign,
  };
}

export function parseClientEnvironment(
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : ''
) {
  const ua = String(userAgent || '');

  let deviceType = 'Desktop';
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) {
    deviceType = 'Tablet';
  } else if (/Mobile|iPhone|iPod|Android.*Mobile|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    deviceType = 'Mobile';
  }

  let browser = 'Unknown';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\/|CriOS\//i.test(ua)) browser = 'Safari';

  let os = 'Unknown';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return { deviceType, browser, os };
}

export function formatIstDateTime(isoValue) {
  if (!isoValue) return '—';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '—';
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)} IST`;
}

export function formatIstShortDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00+05:30` : dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatMonthLabel(monthStr) {
  if (!monthStr || monthStr.length < 7) return monthStr || '';
  const [year, month] = monthStr.split('-');
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  if (Number.isNaN(date.getTime())) return monthStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDuration(totalSeconds) {
  const secs = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  if (mins < 60) return rem ? `${mins}m ${rem}s` : `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins ? `${hours}h ${remMins}m` : `${hours}h`;
}

export function isOwnerGitHubUser(user) {
  if (!user) return false;
  const identities = Array.isArray(user.identities) ? user.identities : [];
  const githubIdentity = identities.find((item) => item.provider === 'github');
  const username = String(
    githubIdentity?.identity_data?.user_name ??
      githubIdentity?.identity_data?.preferred_username ??
      ''
  ).toLowerCase();
  const targetOwner = (
    process.env.REACT_APP_OWNER_GITHUB_USERNAME ?? 'hariramshankar1910'
  ).toLowerCase();
  return Boolean(githubIdentity) && username === targetOwner;
}

export function normalizeVisitorRecord(visitor) {
  const rawDisplay =
    typeof visitor?.displayName === 'string'
      ? visitor.displayName.trim()
      : typeof visitor?.authorized_identity?.name === 'string'
      ? visitor.authorized_identity.name.trim()
      : '';

  const rawAvatar =
    rawDisplay && typeof visitor?.avatarUrl === 'string'
      ? visitor.avatarUrl.trim()
      : rawDisplay && typeof visitor?.authorized_identity?.avatarUrl === 'string'
      ? visitor.authorized_identity.avatarUrl.trim()
      : null;

  return {
    displayName: rawDisplay || 'Anonymous',
    avatarUrl: rawAvatar || null,
    referralSource: String(
      visitor?.referralSource || visitor?.last_platform || 'Direct'
    ),
    lastSeenAt: visitor?.lastSeenAt || visitor?.last_seen_at || null,
  };
}

export function sortVisitorsLatestFirst(visitors = []) {
  return [...visitors].sort((a, b) => {
    const aTime = Date.parse(a?.lastSeenAt || a?.last_seen_at || '') || 0;
    const bTime = Date.parse(b?.lastSeenAt || b?.last_seen_at || '') || 0;
    return bTime - aTime;
  });
}
