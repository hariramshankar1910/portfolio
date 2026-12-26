import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getAnalyticsEndpoint,
  getPublishableKey,
  supabase,
} from '../lib/supabaseClient';
import {
  detectReferralSource,
  getOrCreateSessionKey,
  getOrCreateVisitorId,
  isOwnerGitHubUser,
  parseClientEnvironment,
} from '../utils/analytics';

const OAUTH_RETURN_KEY = 'hrs_oauth_return_admin';

const AnalyticsContext = createContext({
  totalViews: null,
  viewsLoaded: false,
  session: null,
  authLoading: false,
  oauthCallbackError: '',
  isOwner: false,
  isAdminRoute: false,
  navigateToAdmin: () => {},
  navigateToPortfolio: () => {},
  trackEvent: () => {},
  refreshTotalViews: () => {},
  signInWithGitHub: () => Promise.resolve(),
  signOutOwner: () => Promise.resolve(),
});

// Track visits recorded per browser tab session across StrictMode double-mounts
const recordedSessionKeys = new Set();

function isTestEnvironment() {
  return typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
}

export function extractOAuthCallbackError(
  search = typeof window !== 'undefined' ? window.location.search : '',
  hash = typeof window !== 'undefined' ? window.location.hash : ''
) {
  const searchParams = new URLSearchParams(search || '');
  const hashQuery = String(hash || '').replace(/^#\/?(?:admin)?\??/, '');
  const hashParams = new URLSearchParams(hashQuery);
  const rawErr =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error') ||
    '';
  return rawErr.trim();
}

export function hasOAuthCallbackParams(
  search = typeof window !== 'undefined' ? window.location.search : '',
  hash = typeof window !== 'undefined' ? window.location.hash : ''
) {
  const searchParams = new URLSearchParams(search || '');
  if (searchParams.has('code') || searchParams.has('error') || searchParams.has('error_description')) {
    return true;
  }
  const h = String(hash || '');
  if (
    h.includes('access_token=') ||
    h.includes('refresh_token=') ||
    h.includes('error_description=') ||
    h.includes('error=')
  ) {
    return true;
  }
  try {
    return window.sessionStorage.getItem(OAUTH_RETURN_KEY) === '1';
  } catch {
    return false;
  }
}

function readAdminHash() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#/admin' ||
    window.location.hash.startsWith('#/admin?') ||
    hasOAuthCallbackParams()
  );
}

export function AnalyticsProvider({
  children,
  tracker,
  initialTotalViews = null,
  initialSession = null,
}) {
  const [totalViews, setTotalViews] = useState(initialTotalViews);
  const [viewsLoaded, setViewsLoaded] = useState(initialTotalViews !== null);
  const [session, setSession] = useState(initialSession);
  const [oauthCallbackError, setOauthCallbackError] = useState(() =>
    extractOAuthCallbackError()
  );
  const [authLoading, setAuthLoading] = useState(
    !initialSession && Boolean(supabase) && !isTestEnvironment()
  );
  const [isAdminRoute, setIsAdminRoute] = useState(readAdminHash);

  const visitorIdRef = useRef('');
  const sessionKeyRef = useRef('');
  const startedAtRef = useRef(Date.now());
  const sentProjectsRef = useRef(new Set());

  const isOwner = useMemo(() => isOwnerGitHubUser(session?.user), [session]);

  useEffect(() => {
    const onHashChange = () => setIsAdminRoute(readAdminHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToAdmin = useCallback(() => {
    window.location.hash = '#/admin';
    setIsAdminRoute(true);
    window.scrollTo?.({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToPortfolio = useCallback(() => {
    window.location.hash = '#home';
    setIsAdminRoute(false);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  const invokeTrack = useCallback(
    async (payload, options = {}) => {
      if (tracker?.send) {
        return tracker.send(payload);
      }
      if (!supabase && !getAnalyticsEndpoint('analytics-track')) {
        return null;
      }
      const endpoint = getAnalyticsEndpoint('analytics-track');
      const key = getPublishableKey();
      const headers = {
        apikey: key,
        'Content-Type': 'application/json',
      };
      const accessToken = session?.access_token;
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        keepalive: Boolean(options.keepalive),
      });
      if (!res.ok) return null;
      return res.json();
    },
    [session?.access_token, tracker]
  );

  const refreshTotalViews = useCallback(async () => {
    if (tracker?.fetchCount) {
      const count = await tracker.fetchCount();
      if (typeof count === 'number') {
        setTotalViews(count);
        setViewsLoaded(true);
      }
      return;
    }

    if (isTestEnvironment() || !supabase) {
      setViewsLoaded(true);
      return;
    }

    try {
      const endpoint = getAnalyticsEndpoint('analytics-track');
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { apikey: getPublishableKey() },
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data?.totalViews === 'number') {
          setTotalViews(data.totalViews);
          setViewsLoaded(true);
          return;
        }
      }

      const { data, error } = await supabase
        .from('analytics_summary')
        .select('total_views')
        .eq('id', 1)
        .single();
      if (!error && data && typeof data.total_views === 'number') {
        setTotalViews(data.total_views);
      }
    } catch {
      // Leave count unset if network unavailable; never fabricate fake counts
    } finally {
      setViewsLoaded(true);
    }
  }, [tracker]);

  // Synchronize auth session, restore persisted PKCE session on refresh, and clean OAuth callback URLs
  useEffect(() => {
    if (isTestEnvironment() || !supabase || initialSession) {
      setAuthLoading(false);
      return undefined;
    }

    let mounted = true;

    const cleanCallbackUrl = () => {
      try {
        window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
      } catch {
        // Ignore storage restriction
      }
      if (typeof window !== 'undefined' && hasOAuthCallbackParams()) {
        window.history.replaceState?.(
          null,
          '',
          `${window.location.pathname}#/admin`
        );
        setIsAdminRoute(true);
      }
    };

    const callbackErr = extractOAuthCallbackError();
    if (callbackErr) {
      setOauthCallbackError(callbackErr);
      cleanCallbackUrl();
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setOauthCallbackError(error.message);
        }
        const activeSession = data?.session ?? null;
        setSession(activeSession);
        setAuthLoading(false);
        if (activeSession && hasOAuthCallbackParams()) {
          setOauthCallbackError('');
          cleanCallbackUrl();
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession ?? null);
        setAuthLoading(false);
        if (event === 'SIGNED_IN' && nextSession) {
          setOauthCallbackError('');
          cleanCallbackUrl();
        }
      }
    );

    return () => {
      mounted = false;
      subscriptionData?.subscription?.unsubscribe();
    };
  }, [initialSession]);

  // Automatically record visit once auth state resolves, deduplicated against StrictMode
  useEffect(() => {
    if (authLoading) return;
    if (isTestEnvironment() && !tracker) return;
    if (isAdminRoute || isOwner) {
      refreshTotalViews();
      return;
    }

    if (!visitorIdRef.current) {
      visitorIdRef.current = getOrCreateVisitorId();
    }
    if (!sessionKeyRef.current) {
      sessionKeyRef.current = getOrCreateSessionKey();
    }

    const sessionKey = sessionKeyRef.current;

    if (recordedSessionKeys.has(sessionKey)) {
      refreshTotalViews();
      return;
    }
    recordedSessionKeys.add(sessionKey);

    const referral = detectReferralSource();
    const env = parseClientEnvironment();

    invokeTrack({
      action: 'visit',
      visitorId: visitorIdRef.current,
      sessionKey,
      platform: referral.platform,
      referrerHost: referral.referrerHost,
      utmSource: referral.utmSource,
      utmMedium: referral.utmMedium,
      utmCampaign: referral.utmCampaign,
      deviceType: env.deviceType,
      browser: env.browser,
      os: env.os,
    })
      .then((res) => {
        if (res && typeof res.totalViews === 'number') {
          setTotalViews(res.totalViews);
          setViewsLoaded(true);
        } else {
          refreshTotalViews();
        }
      })
      .catch(() => {
        refreshTotalViews();
      });
  }, [authLoading, invokeTrack, isAdminRoute, isOwner, refreshTotalViews, tracker]);

  // Real-time counter subscription and session duration heartbeats
  useEffect(() => {
    if (isTestEnvironment() && !tracker) return undefined;

    let channel = null;
    if (supabase && !isTestEnvironment()) {
      channel = supabase
        .channel('public:analytics_summary')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'analytics_summary',
            filter: 'id=eq.1',
          },
          (payload) => {
            const nextCount = Number(payload?.new?.total_views);
            if (!Number.isNaN(nextCount)) {
              setTotalViews(nextCount);
              setViewsLoaded(true);
            }
          }
        )
        .subscribe();
    }

    const sendDurationHeartbeat = (keepalive = false) => {
      if (!sessionKeyRef.current || isOwner || isAdminRoute) return;
      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      invokeTrack(
        {
          action: 'heartbeat',
          sessionKey: sessionKeyRef.current,
          durationSeconds: elapsedSeconds,
        },
        { keepalive }
      ).catch(() => {});
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendDurationHeartbeat(false);
      }
    }, 30000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        sendDurationHeartbeat(true);
      }
    };
    const onPageHide = () => sendDurationHeartbeat(true);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [invokeTrack, isAdminRoute, isOwner, tracker]);

  const trackEvent = useCallback(
    (eventType, projectId = null) => {
      if (isOwner || isAdminRoute) return;
      if (isTestEnvironment() && !tracker) return;

      if (!visitorIdRef.current) visitorIdRef.current = getOrCreateVisitorId();
      if (!sessionKeyRef.current) sessionKeyRef.current = getOrCreateSessionKey();

      if (eventType === 'project_view' && projectId) {
        if (sentProjectsRef.current.has(projectId)) return;
        sentProjectsRef.current.add(projectId);
      }

      invokeTrack(
        {
          action: 'event',
          visitorId: visitorIdRef.current,
          sessionKey: sessionKeyRef.current,
          eventType,
          projectId,
        },
        { keepalive: true }
      ).catch(() => {});
    },
    [invokeTrack, isAdminRoute, isOwner, tracker]
  );

  const signInWithGitHub = useCallback(async () => {
    if (!supabase) {
      throw new Error('Supabase client is not configured');
    }
    setOauthCallbackError('');
    try {
      window.sessionStorage.setItem(OAUTH_RETURN_KEY, '1');
    } catch {
      // Ignore storage restriction
    }
    const redirectTo = `${window.location.origin}${window.location.pathname}#/admin`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo,
        scopes: 'read:user user:email',
      },
    });
    if (error) {
      try {
        window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
      } catch {
        // Ignore storage restriction
      }
      throw error;
    }
  }, []);

  const signOutOwner = useCallback(async () => {
    try {
      window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
    } catch {
      // Ignore storage restriction
    }
    setOauthCallbackError('');
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      totalViews,
      viewsLoaded,
      session,
      authLoading,
      oauthCallbackError,
      isOwner,
      isAdminRoute,
      navigateToAdmin,
      navigateToPortfolio,
      trackEvent,
      refreshTotalViews,
      signInWithGitHub,
      signOutOwner,
    }),
    [
      authLoading,
      isAdminRoute,
      isOwner,
      navigateToAdmin,
      navigateToPortfolio,
      oauthCallbackError,
      refreshTotalViews,
      session,
      signInWithGitHub,
      signOutOwner,
      totalViews,
      trackEvent,
      viewsLoaded,
    ]
  );

  return (
    <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  return useContext(AnalyticsContext);
}

export function resetRecordedSessionsForTest() {
  recordedSessionKeys.clear();
}
