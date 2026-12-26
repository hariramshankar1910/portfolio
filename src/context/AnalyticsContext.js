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
  adminCheckLoading: false,
  oauthCallbackError: '',
  isAdmin: false,
  isOwner: false,
  isAdminRoute: false,
  isLoginModalOpen: false,
  openLoginModal: () => {},
  closeLoginModal: () => {},
  navigateToAdmin: () => {},
  navigateToPortfolio: () => {},
  trackEvent: () => {},
  refreshTotalViews: () => {},
  signInWithAdminPassword: () => Promise.resolve(),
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
  if (
    searchParams.has('code') ||
    searchParams.has('error') ||
    searchParams.has('error_description')
  ) {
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
  authAdapter = null,
  initialTotalViews = null,
  initialSession = null,
  initialIsAdmin = null,
}) {
  const [totalViews, setTotalViews] = useState(initialTotalViews);
  const [viewsLoaded, setViewsLoaded] = useState(initialTotalViews !== null);
  const [session, setSession] = useState(initialSession);
  const [oauthCallbackError, setOauthCallbackError] = useState(() =>
    extractOAuthCallbackError()
  );
  const [isAdmin, setIsAdmin] = useState(() => {
    if (initialIsAdmin !== null) return Boolean(initialIsAdmin);
    if (initialSession?.user) {
      return (
        isOwnerGitHubUser(initialSession.user) ||
        initialSession.user.app_metadata?.role === 'admin'
      );
    }
    return false;
  });
  const [authLoading, setAuthLoading] = useState(
    !initialSession &&
      Boolean(authAdapter?.getSession || (supabase && !isTestEnvironment()))
  );
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(readAdminHash);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const visitorIdRef = useRef('');
  const sessionKeyRef = useRef('');
  const startedAtRef = useRef(Date.now());
  const sentProjectsRef = useRef(new Set());

  const isOwner = useMemo(
    () => Boolean(isAdmin || isOwnerGitHubUser(session?.user)),
    [isAdmin, session]
  );

  useEffect(() => {
    const onHashChange = () => setIsAdminRoute(readAdminHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openLoginModal = useCallback(() => {
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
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

  const verifyAdminSession = useCallback(
    async (candidateSession) => {
      if (!candidateSession?.user) {
        setIsAdmin(false);
        return false;
      }

      if (authAdapter?.verifyAdmin) {
        const ok = await authAdapter.verifyAdmin(candidateSession);
        setIsAdmin(Boolean(ok));
        return Boolean(ok);
      }

      if (isTestEnvironment() || !supabase) {
        const testOk =
          isOwnerGitHubUser(candidateSession.user) ||
          candidateSession.user.app_metadata?.role === 'admin';
        setIsAdmin(testOk);
        return testOk;
      }

      setAdminCheckLoading(true);
      try {
        // RLS guarantees authenticated users can only read their own row in public.admin_users
        const { data, error } = await supabase
          .from('admin_users')
          .select('user_id, role')
          .eq('user_id', candidateSession.user.id)
          .maybeSingle();

        const authorized =
          (!error && Boolean(data?.user_id)) ||
          isOwnerGitHubUser(candidateSession.user) ||
          candidateSession.user.app_metadata?.role === 'admin';
        setIsAdmin(authorized);
        return authorized;
      } catch {
        const fallback =
          isOwnerGitHubUser(candidateSession.user) ||
          candidateSession.user.app_metadata?.role === 'admin';
        setIsAdmin(fallback);
        return fallback;
      } finally {
        setAdminCheckLoading(false);
      }
    },
    [authAdapter]
  );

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

  // Synchronize auth session, restore persisted session on refresh, and clean OAuth callback URLs
  useEffect(() => {
    if (initialSession) {
      setAuthLoading(false);
      return undefined;
    }

    if (authAdapter?.getSession) {
      let active = true;
      setAuthLoading(true);
      authAdapter
        .getSession()
        .then(async (nextSession) => {
          if (!active) return;
          setSession(nextSession ?? null);
          if (nextSession) {
            await verifyAdminSession(nextSession);
          } else {
            setIsAdmin(false);
          }
          setAuthLoading(false);
        })
        .catch(() => {
          if (active) {
            setIsAdmin(false);
            setAuthLoading(false);
          }
        });
      return () => {
        active = false;
      };
    }

    if (isTestEnvironment() || !supabase) {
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
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setOauthCallbackError(error.message);
        }
        const activeSession = data?.session ?? null;
        setSession(activeSession);
        if (activeSession) {
          await verifyAdminSession(activeSession);
          if (hasOAuthCallbackParams()) {
            setOauthCallbackError('');
            cleanCallbackUrl();
          }
        } else {
          setIsAdmin(false);
        }
        if (mounted) setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) {
          setIsAdmin(false);
          setAuthLoading(false);
        }
      });

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession ?? null);
        if (nextSession) {
          await verifyAdminSession(nextSession);
          if (event === 'SIGNED_IN') {
            setOauthCallbackError('');
            cleanCallbackUrl();
          }
        } else {
          setIsAdmin(false);
        }
        if (mounted) setAuthLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscriptionData?.subscription?.unsubscribe();
    };
  }, [authAdapter, initialSession, verifyAdminSession]);

  // Automatically record visit once auth state resolves, deduplicated against StrictMode
  useEffect(() => {
    if (authLoading || adminCheckLoading) return;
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
  }, [
    adminCheckLoading,
    authLoading,
    invokeTrack,
    isAdminRoute,
    isOwner,
    refreshTotalViews,
    tracker,
  ]);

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

  const signInWithAdminPassword = useCallback(
    async ({ email, password }) => {
      if (authAdapter?.signInWithPassword) {
        const resultSession = await authAdapter.signInWithPassword({ email, password });
        const authorized = await verifyAdminSession(resultSession);
        if (!authorized) {
          if (authAdapter.signOut) await authAdapter.signOut();
          setSession(null);
          setIsAdmin(false);
          throw new Error(
            'Access denied: This account does not have administrator privileges.'
          );
        }
        setSession(resultSession);
        setOauthCallbackError('');
        setIsLoginModalOpen(false);
        navigateToAdmin();
        return;
      }

      if (!supabase) {
        throw new Error('Supabase client is not configured');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data?.session) {
        const rawMsg = error?.message || '';
        if (/invalid login credentials/i.test(rawMsg)) {
          throw new Error('Invalid administrator credentials. Please try again.');
        }
        throw new Error(rawMsg || 'Unable to authenticate administrator.');
      }

      const authorized = await verifyAdminSession(data.session);
      if (!authorized) {
        await supabase.auth.signOut();
        setSession(null);
        setIsAdmin(false);
        throw new Error(
          'Access denied: This account does not have administrator privileges.'
        );
      }

      setSession(data.session);
      setOauthCallbackError('');
      setIsLoginModalOpen(false);
      navigateToAdmin();
    },
    [authAdapter, navigateToAdmin, verifyAdminSession]
  );

  const signInWithGitHub = useCallback(async () => {
    if (authAdapter?.signInWithGitHub) {
      return authAdapter.signInWithGitHub();
    }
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
  }, [authAdapter]);

  const signOutOwner = useCallback(async () => {
    try {
      window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
    } catch {
      // Ignore storage restriction
    }
    setOauthCallbackError('');
    if (authAdapter?.signOut) {
      await authAdapter.signOut();
    } else if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setIsAdmin(false);
    setIsLoginModalOpen(false);
    window.location.hash = '#home';
    setIsAdminRoute(false);
  }, [authAdapter]);

  const value = useMemo(
    () => ({
      totalViews,
      viewsLoaded,
      session,
      authLoading,
      adminCheckLoading,
      oauthCallbackError,
      isAdmin,
      isOwner,
      isAdminRoute,
      isLoginModalOpen,
      openLoginModal,
      closeLoginModal,
      navigateToAdmin,
      navigateToPortfolio,
      trackEvent,
      refreshTotalViews,
      signInWithAdminPassword,
      signInWithGitHub,
      signOutOwner,
    }),
    [
      adminCheckLoading,
      authLoading,
      closeLoginModal,
      isAdmin,
      isAdminRoute,
      isLoginModalOpen,
      isOwner,
      navigateToAdmin,
      navigateToPortfolio,
      oauthCallbackError,
      openLoginModal,
      refreshTotalViews,
      session,
      signInWithAdminPassword,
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
