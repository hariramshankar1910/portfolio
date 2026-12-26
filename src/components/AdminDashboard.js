import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Eye,
  Filter,
  Lock,
  LogOut,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import brandMark from '../assets/brandMark.svg';
import { useAnalytics } from '../context/AnalyticsContext';
import { getAnalyticsEndpoint, getPublishableKey, supabase } from '../lib/supabaseClient';
import {
  PLATFORMS,
  normalizeVisitorRecord,
  sortVisitorsLatestFirst,
} from '../utils/analytics';
import AnalyticsCharts from './AnalyticsCharts';
import { PlatformBadge, PlatformGlyph } from './PlatformIcon';
import './AdminDashboard.css';

function VisitorNameCell({ visitor }) {
  return (
    <div className="adm-visitor-person">
      {visitor.avatarUrl ? (
        <img
          src={visitor.avatarUrl}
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
      <strong className="adm-visitor-name">{visitor.displayName}</strong>
    </div>
  );
}

export default function AdminDashboard({ initialData = null, adminFetcher = null }) {
  const {
    session,
    authLoading,
    oauthCallbackError,
    navigateToPortfolio,
    signInWithGitHub,
    signOutOwner,
  } = useAnalytics();

  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData && Boolean(session?.access_token));
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');
  const [realtimeLive, setRealtimeLive] = useState(false);

  const [range, setRange] = useState('30d');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [returningOnly, setReturningOnly] = useState(false);

  const loadAnalytics = useCallback(
    async ({ silent = false } = {}) => {
      if (adminFetcher) {
        if (!silent) setLoading(true);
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
          if (!silent) setLoading(false);
        }
        return;
      }

      if (
        !session?.access_token ||
        (typeof process !== 'undefined' && process.env.NODE_ENV === 'test')
      ) {
        return;
      }

      if (!silent) setLoading(true);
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
        if (!silent) setLoading(false);
      }
    },
    [
      adminFetcher,
      endDate,
      platformFilter,
      range,
      returningOnly,
      searchQuery,
      session?.access_token,
      startDate,
    ]
  );

  useEffect(() => {
    if (adminFetcher || (!initialData && session?.access_token)) {
      loadAnalytics();
    } else if (!adminFetcher && !initialData && !session) {
      setData(null);
      setError('');
    }
  }, [adminFetcher, initialData, loadAnalytics, session, session?.access_token]);

  // Real-time Supabase updates triggered via aggregate table signal while individual rows stay owner-only
  useEffect(() => {
    if (
      adminFetcher ||
      !session?.access_token ||
      !supabase ||
      (typeof process !== 'undefined' && process.env.NODE_ENV === 'test')
    ) {
      return undefined;
    }

    const channel = supabase
      .channel('admin:analytics-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'analytics_summary',
          filter: 'id=eq.1',
        },
        () => {
          loadAnalytics({ silent: true });
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === 'SUBSCRIBED');
      });

    return () => {
      setRealtimeLive(false);
      supabase.removeChannel(channel);
    };
  }, [adminFetcher, loadAnalytics, session?.access_token]);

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

  const handleTogglePlatform = (platform) => {
    setPlatformFilter((prev) => (prev === platform ? 'ALL' : platform));
  };

  const resetFilters = () => {
    setRange('30d');
    setPlatformFilter('ALL');
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setReturningOnly(false);
  };

  const visitors = useMemo(
    () => sortVisitorsLatestFirst(data?.visitors ?? []).map(normalizeVisitorRecord),
    [data?.visitors]
  );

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
            Sign in with your GitHub owner account to view private portfolio analytics,
            source-wise breakdowns, and live visitor activity. Public portfolio access stays open
            without mandatory visitor login.
          </p>
          {oauthCallbackError || authError ? (
            <div className="adm-alert">{oauthCallbackError || authError}</div>
          ) : null}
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
  };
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
                Owner Verified · Your visits excluded
                {realtimeLive ? (
                  <span className="adm-realtime-pill">
                    <Radio size={12} aria-hidden="true" />
                    Realtime live
                  </span>
                ) : null}
              </p>
            </div>
          </div>
          <div className="adm-topbar-actions">
            <button
              type="button"
              className="adm-btn-outline"
              onClick={() => loadAnalytics()}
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
              <small>Real-time cumulative count</small>
            </div>
          </article>

          <article className="adm-kpi-card">
            <div className="adm-kpi-icon">
              <Users size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="adm-kpi-label">Unique Visitors</span>
              <strong className="adm-kpi-value">
                {overview.estimatedUniqueVisitors.toLocaleString('en-IN')}
              </strong>
              <small>Distinct browsers</small>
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
              <small>Active in last 3 minutes</small>
            </div>
          </article>
        </section>

        <AnalyticsCharts
          dailySeries={data?.dailySeries ?? []}
          platformStats={platformStats}
          activePlatform={platformFilter}
          onSelectPlatform={handleTogglePlatform}
        />

        <section className="adm-card" aria-label="Visitor directory">
          <div className="adm-card-head adm-history-head">
            <div>
              <h3>Recent Visitors</h3>
              <p className="adm-sub">
                Latest visitors shown first · Authorized names appear when permitted, otherwise
                Anonymous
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
                placeholder="Search visitor name or source…"
                aria-label="Search visitors"
              />
            </label>

            <label className="adm-select-box">
              <Filter size={15} aria-hidden="true" />
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                aria-label="Filter by source"
              >
                <option value="ALL">All sources</option>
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
              <table className="adm-table adm-visitor-table">
                <thead>
                  <tr>
                    <th scope="col">Visitor Name</th>
                    <th scope="col">Source / Application</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors.map((visitor, index) => (
                    <tr key={`visitor-row-${index}`}>
                      <td>
                        <VisitorNameCell visitor={visitor} />
                      </td>
                      <td>
                        <PlatformBadge platform={visitor.referralSource} />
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
            <strong>Privacy &amp; Security Notice:</strong> Visitor access requires no mandatory
            login or registration. Individual visitor records remain owner-only, hide internal
            tokens/UUIDs, keep referral sources separate from OAuth login providers, retain records
            for 30 days in PostgreSQL while preserving aggregate totals, and sync in real time over
            Supabase Realtime.
          </p>
        </footer>
      </main>
    </div>
  );
}
