import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  Eye,
  FileDown,
  Filter,
  Lock,
  LogOut,
  Mail,
  Monitor,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  User,
  Users,
} from 'lucide-react';
import brandMark from '../assets/brandMark.svg';
import { useAnalytics } from '../context/AnalyticsContext';
import { getAnalyticsEndpoint, getPublishableKey } from '../lib/supabaseClient';
import {
  PLATFORMS,
  formatDuration,
  formatIstDateTime,
} from '../utils/analytics';
import AnalyticsCharts from './AnalyticsCharts';
import { PlatformBadge, PlatformGlyph } from './PlatformIcon';
import './AdminDashboard.css';

function DeviceIcon({ deviceType }) {
  if (deviceType === 'Mobile') return <Smartphone size={14} aria-hidden="true" />;
  if (deviceType === 'Tablet') return <Tablet size={14} aria-hidden="true" />;
  return <Monitor size={14} aria-hidden="true" />;
}

function VisitorIdentityCell({ visitor }) {
  const identity = visitor?.authorized_identity;
  if (identity && (identity.name || identity.avatarUrl || identity.publicProfileId)) {
    return (
      <div className="adm-visitor-person">
        {identity.avatarUrl ? (
          <img
            src={identity.avatarUrl}
            alt=""
            className="adm-avatar-img"
            width="34"
            height="34"
          />
        ) : (
          <span className="adm-avatar-anon" aria-hidden="true">
            <User size={16} />
          </span>
        )}
        <div>
          <strong>{identity.name || identity.publicProfileId}</strong>
          <small>
            {identity.company ? `${identity.company} · ` : ''}
            {identity.publicProfileId ? `@${identity.publicProfileId} · ` : ''}
            {visitor.visitor_id}
          </small>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-visitor-person">
      <span className="adm-avatar-anon" aria-hidden="true">
        <User size={16} />
      </span>
      <div>
        <strong>Anonymous Visitor</strong>
        <small className="adm-mono">{visitor.visitor_id}</small>
      </div>
    </div>
  );
}

export default function AdminDashboard({ initialData = null, adminFetcher = null }) {
  const {
    session,
    authLoading,
    navigateToPortfolio,
    signInWithGitHub,
    signOutOwner,
  } = useAnalytics();

  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData && Boolean(session?.access_token));
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');

  const [range, setRange] = useState('30d');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [returningOnly, setReturningOnly] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (adminFetcher) {
      setLoading(true);
      setError('');
      try {
        const result = await adminFetcher({
          range,
          platform: platformFilter,
          search: searchQuery,
          startDate,
          endDate,
          returningOnly,
        });
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load analytics');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!session?.access_token) return;

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        range,
        platform: platformFilter,
        search: searchQuery,
        returningOnly: String(returningOnly),
      });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const endpoint = `${getAnalyticsEndpoint('analytics-admin')}?${params.toString()}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          apikey: getPublishableKey(),
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || `Request failed (${res.status})`);
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch analytics');
    } finally {
      setLoading(false);
    }
  }, [
    adminFetcher,
    endDate,
    platformFilter,
    range,
    returningOnly,
    searchQuery,
    session?.access_token,
    startDate,
  ]);

  useEffect(() => {
    if (adminFetcher || (!initialData && session?.access_token)) {
      loadAnalytics();
    }
  }, [adminFetcher, initialData, loadAnalytics, session?.access_token]);

  const handleGitHubLogin = async () => {
    setAuthError('');
    try {
      await signInWithGitHub();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to initiate GitHub OAuth sign-in'
      );
    }
  };

  const resetFilters = () => {
    setRange('30d');
    setPlatformFilter('ALL');
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setReturningOnly(false);
  };

  const maxPlatformViews = useMemo(() => {
    if (!data?.platformStats?.length) return 1;
    return Math.max(
      1,
      ...data.platformStats.map((entry) => Number(entry.views || 0))
    );
  }, [data?.platformStats]);

  if (!adminFetcher && !initialData && (authLoading || (!session && !error))) {
    if (authLoading) {
      return (
        <div className="adm-shell">
          <div className="adm-auth-card">
            <img src={brandMark} alt="HRS" className="adm-auth-logo" width="68" height="52" />
            <p className="adm-sub">Verifying GitHub owner session…</p>
          </div>
        </div>
      );
    }

    return (
      <div className="adm-shell">
        <div className="adm-auth-card">
          <div className="adm-auth-brand">
            <img src={brandMark} alt="HRS" className="adm-auth-logo" width="76" height="59" />
            <span className="adm-lock-pill">
              <Lock size={14} aria-hidden="true" />
              Owner Only
            </span>
          </div>
          <h1>Portfolio Analytics Vault</h1>
          <p className="adm-sub">
            Sign in with your verified GitHub account (<code>hariramshankar1910</code>) to view
            individual visitor insights, active sessions, and referral charts. Authenticated owner
            visits are automatically excluded from visitor metrics.
          </p>
          {authError ? <div className="adm-alert">{authError}</div> : null}
          <div className="adm-auth-actions">
            <button type="button" className="adm-btn-primary" onClick={handleGitHubLogin}>
              <PlatformGlyph platform="GitHub" />
              Sign in with GitHub
            </button>
            <button type="button" className="adm-btn-secondary" onClick={navigateToPortfolio}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to portfolio
            </button>
          </div>
          <p className="adm-oauth-note">
            Requires GitHub OAuth Provider enabled in Supabase Authentication settings with redirect
            URL <code>{`${window.location.origin}${window.location.pathname}#/admin`}</code>.
          </p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="adm-shell">
        <div className="adm-auth-card">
          <div className="adm-auth-brand">
            <img src={brandMark} alt="HRS" className="adm-auth-logo" width="76" height="59" />
            <span className="adm-lock-pill adm-lock-error">Access Restricted</span>
          </div>
          <h1>Owner Verification Required</h1>
          <p className="adm-alert">{error}</p>
          <div className="adm-auth-actions">
            <button type="button" className="adm-btn-primary" onClick={signOutOwner}>
              <LogOut size={16} aria-hidden="true" />
              Sign out &amp; switch account
            </button>
            <button type="button" className="adm-btn-secondary" onClick={navigateToPortfolio}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to portfolio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const overview = data?.overview ?? {
    totalViews: 0,
    estimatedUniqueVisitors: 0,
    todaysVisitors: 0,
    returningVisitors: 0,
    returningVisitsAllTime: 0,
    activeSessions: 0,
    totalResumeDownloads: 0,
    totalContactClicks: 0,
  };
  const latestVisitor = data?.latestVisitor ?? null;
  const visitors = data?.visitors ?? [];
  const platformStats = data?.platformStats ?? [];

  return (
    <div className="adm-shell adm-dashboard">
      <header className="adm-topbar">
        <div className="adm-topbar-inner">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-btn-ghost"
              onClick={navigateToPortfolio}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Portfolio
            </button>
            <img src={brandMark} alt="HRS" className="adm-top-logo" width="54" height="42" />
            <div>
              <h1>Visitor Analytics Dashboard</h1>
              <p className="adm-topbar-meta">
                <ShieldCheck size={14} aria-hidden="true" />
                Owner verified ({data?.owner?.username || 'hariramshankar1910'}) · Your visits
                excluded
              </p>
            </div>
          </div>
          <div className="adm-topbar-actions">
            <button
              type="button"
              className="adm-btn-outline"
              onClick={loadAnalytics}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'adm-spin' : undefined} aria-hidden="true" />
              Refresh
            </button>
            {signOutOwner ? (
              <button type="button" className="adm-btn-outline" onClick={signOutOwner}>
                <LogOut size={15} aria-hidden="true" />
                Sign out
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="adm-main">
        {error ? <div className="adm-alert">{error}</div> : null}

        <section className="adm-kpi-grid" aria-label="Analytics overview">
          <article className="adm-kpi-card">
            <div className="adm-kpi-icon">
              <Eye size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Total Views</span>
              <strong className="adm-kpi-value">
                {overview.totalViews.toLocaleString('en-IN')}
              </strong>
              <small>Permanent cumulative count</small>
            </div>
          </article>

          <article className="adm-kpi-card">
            <div className="adm-kpi-icon">
              <Users size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Estimated Unique Visitors</span>
              <strong className="adm-kpi-value">
                {overview.estimatedUniqueVisitors.toLocaleString('en-IN')}
              </strong>
              <small>Distinct anonymous browsers</small>
            </div>
          </article>

          <article className="adm-kpi-card">
            <div className="adm-kpi-icon">
              <Calendar size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Today&apos;s Visitors (IST)</span>
              <strong className="adm-kpi-value">
                {overview.todaysVisitors.toLocaleString('en-IN')}
              </strong>
              <small>{data?.retention?.todayIst || 'Asia/Kolkata'}</small>
            </div>
          </article>

          <article className="adm-kpi-card">
            <div className="adm-kpi-icon">
              <RefreshCw size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Returning Visitors</span>
              <strong className="adm-kpi-value">
                {overview.returningVisitors.toLocaleString('en-IN')}
              </strong>
              <small>{overview.returningVisitsAllTime.toLocaleString('en-IN')} repeat visits</small>
            </div>
          </article>

          <article className="adm-kpi-card adm-kpi-live">
            <div className="adm-kpi-icon">
              <Activity size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Active Sessions</span>
              <strong className="adm-kpi-value">
                {overview.activeSessions.toLocaleString('en-IN')}
              </strong>
              <small>Heartbeat within 3 minutes</small>
            </div>
          </article>
        </section>

        <div className="adm-secondary-pills">
          <span>
            <FileDown size={15} aria-hidden="true" />
            Resume downloads: <strong>{overview.totalResumeDownloads.toLocaleString('en-IN')}</strong>
          </span>
          <span>
            <MousePointerClick size={15} aria-hidden="true" />
            Contact clicks: <strong>{overview.totalContactClicks.toLocaleString('en-IN')}</strong>
          </span>
          <span>
            <Clock size={15} aria-hidden="true" />
            Retention: <strong>30 days individual · Historical aggregates preserved</strong>
          </span>
        </div>

        <div className="adm-split-grid">
          <section className="adm-card" aria-label="Latest visitor details">
            <div className="adm-card-head">
              <div>
                <h3>Latest Visitor Details</h3>
                <p className="adm-sub">Most recent non-owner visitor session in IST</p>
              </div>
              {latestVisitor ? (
                <span
                  className={
                    latestVisitor.total_visits > 1 ? 'adm-pill adm-pill-cyan' : 'adm-pill'
                  }
                >
                  {latestVisitor.total_visits > 1 ? 'Returning' : 'New Browser'}
                </span>
              ) : null}
            </div>

            {latestVisitor ? (
              <div className="adm-latest-body">
                <div className="adm-latest-header">
                  <VisitorIdentityCell visitor={latestVisitor} />
                  <PlatformBadge platform={latestVisitor.last_platform} />
                </div>

                <div className="adm-detail-grid">
                  <div>
                    <span>Device &amp; OS</span>
                    <strong>
                      <DeviceIcon deviceType={latestVisitor.last_device_type} />
                      {latestVisitor.last_device_type} · {latestVisitor.last_os}
                    </strong>
                  </div>
                  <div>
                    <span>Browser</span>
                    <strong>{latestVisitor.last_browser}</strong>
                  </div>
                  <div>
                    <span>Total Visits</span>
                    <strong>{latestVisitor.total_visits}</strong>
                  </div>
                  <div>
                    <span>Last Duration</span>
                    <strong>{formatDuration(latestVisitor.last_duration_seconds)}</strong>
                  </div>
                  <div>
                    <span>First Visit (IST)</span>
                    <strong>{formatIstDateTime(latestVisitor.first_seen_at)}</strong>
                  </div>
                  <div>
                    <span>Last Visited (IST)</span>
                    <strong>{formatIstDateTime(latestVisitor.last_seen_at)}</strong>
                  </div>
                  <div>
                    <span>Resume Activity</span>
                    <strong>
                      <FileDown size={14} aria-hidden="true" />
                      {latestVisitor.resume_downloads} download(s)
                    </strong>
                  </div>
                  <div>
                    <span>Contact Clicks</span>
                    <strong>
                      <Mail size={14} aria-hidden="true" />
                      {latestVisitor.contact_clicks} click(s)
                    </strong>
                  </div>
                </div>

                <div className="adm-projects-row">
                  <span>Projects viewed:</span>
                  {Array.isArray(latestVisitor.projects_viewed) &&
                  latestVisitor.projects_viewed.length > 0 ? (
                    latestVisitor.projects_viewed.map((proj) => (
                      <span key={proj} className="adm-tag">
                        {proj}
                      </span>
                    ))
                  ) : (
                    <span className="adm-muted">None recorded yet</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="adm-empty">No visitor sessions recorded yet.</div>
            )}
          </section>

          <section className="adm-card" aria-label="Platform analytics">
            <div className="adm-card-head">
              <div>
                <h3>Platform-Wise Analytics</h3>
                <p className="adm-sub">Detected automatically via referrer &amp; UTM parameters</p>
              </div>
            </div>

            {platformStats.length === 0 ? (
              <div className="adm-empty">No referral platform traffic in this period.</div>
            ) : (
              <ul className="adm-platform-list">
                {platformStats.map((entry) => {
                  const pct = Math.round((Number(entry.views || 0) / maxPlatformViews) * 100);
                  const active = platformFilter === entry.platform;
                  return (
                    <li key={entry.platform}>
                      <button
                        type="button"
                        className={active ? 'adm-platform-row is-active' : 'adm-platform-row'}
                        onClick={() =>
                          setPlatformFilter((prev) =>
                            prev === entry.platform ? 'ALL' : entry.platform
                          )
                        }
                      >
                        <div className="adm-platform-top">
                          <PlatformBadge platform={entry.platform} />
                          <span className="adm-platform-nums">
                            <strong>{entry.views.toLocaleString('en-IN')}</strong> views ·{' '}
                            {entry.uniqueVisitors.toLocaleString('en-IN')} unique
                          </span>
                        </div>
                        <div className="adm-progress-track" aria-hidden="true">
                          <div className="adm-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <AnalyticsCharts
          dailySeries={data?.dailySeries ?? []}
          monthlySeries={data?.monthlySeries ?? []}
        />

        <section className="adm-card" aria-label="Individual visitor history">
          <div className="adm-card-head adm-history-head">
            <div>
              <h3>Individual Visitor History (30-Day Window)</h3>
              <p className="adm-sub">
                Filter by anonymous visitor ID, referral platform, browser, OS, or IST dates
              </p>
            </div>
            <div className="adm-range-pills" role="group" aria-label="Quick date range">
              {[
                ['7d', '7D'],
                ['30d', '30D'],
                ['90d', '90D'],
                ['all', 'All'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={range === value ? 'is-active' : undefined}
                  onClick={() => setRange(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-filters">
            <label className="adm-search-box">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search visitor ID, browser, OS, project, company…"
                aria-label="Search visitors"
              />
            </label>

            <label className="adm-select-box">
              <Filter size={15} aria-hidden="true" />
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                aria-label="Filter by platform"
              >
                <option value="ALL">All platforms</option>
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date (IST)"
              className="adm-date-input"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date (IST)"
              className="adm-date-input"
            />

            <label className="adm-check">
              <input
                type="checkbox"
                checked={returningOnly}
                onChange={(e) => setReturningOnly(e.target.checked)}
              />
              <span>Returning only</span>
            </label>

            <button type="button" className="adm-btn-ghost" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          </div>

          {visitors.length === 0 ? (
            <div className="adm-empty">No visitor records match the current filters.</div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Source</th>
                    <th>Device / Browser / OS</th>
                    <th>Visits</th>
                    <th>Duration</th>
                    <th>Last Visited (IST)</th>
                    <th>Activity</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors.map((visitor) => (
                    <tr key={visitor.visitor_id}>
                      <td>
                        <VisitorIdentityCell visitor={visitor} />
                      </td>
                      <td>
                        <PlatformBadge platform={visitor.last_platform} />
                      </td>
                      <td>
                        <div className="adm-env-cell">
                          <span>
                            <DeviceIcon deviceType={visitor.last_device_type} />
                            {visitor.last_device_type}
                          </span>
                          <small>
                            {visitor.last_browser} · {visitor.last_os}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span
                          className={
                            visitor.total_visits > 1 ? 'adm-pill adm-pill-cyan' : 'adm-pill'
                          }
                        >
                          {visitor.total_visits} ({visitor.total_visits > 1 ? 'Returning' : 'New'})
                        </span>
                      </td>
                      <td>{formatDuration(visitor.last_duration_seconds)}</td>
                      <td>
                        <div>{formatIstDateTime(visitor.last_seen_at)}</div>
                        <small className="adm-muted">
                          First: {formatIstDateTime(visitor.first_seen_at)}
                        </small>
                      </td>
                      <td>
                        <div className="adm-activity-cell">
                          <span>
                            <FileDown size={13} aria-hidden="true" /> {visitor.resume_downloads}
                          </span>
                          <span>
                            <Mail size={13} aria-hidden="true" /> {visitor.contact_clicks}
                          </span>
                          {Array.isArray(visitor.projects_viewed) &&
                          visitor.projects_viewed.length > 0 ? (
                            <div className="adm-activity-tags">
                              {visitor.projects_viewed.map((proj) => (
                                <span key={proj} className="adm-tag">
                                  {proj}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="adm-privacy-footer">
          <p>
            <strong>Privacy &amp; Retention Notice:</strong> Visitor tracking assigns a random
            anonymous browser ID without intrusive fingerprinting or mandatory login. Individual
            records are retained for 30 days in PostgreSQL and automatically pruned daily, while
            aggregate historical metrics are preserved permanently. All dates use Indian Standard
            Time (Asia/Kolkata).
          </p>
        </footer>
      </main>
    </div>
  );
}
