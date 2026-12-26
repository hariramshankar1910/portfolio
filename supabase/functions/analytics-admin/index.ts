import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@^2/cors';

const OWNER_USER_UUID = (
  Deno.env.get('OWNER_SUPABASE_USER_ID') ??
  'd7d01948-c47d-4549-b61e-ec778db9d5ae'
).toLowerCase();
const OWNER_GITHUB_USERNAME = (
  Deno.env.get('OWNER_GITHUB_USERNAME') ?? 'hariramshankar1910'
).toLowerCase();

function getAdminClient() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  let serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!serviceKey) {
    try {
      const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
      serviceKey = secretKeys.default ?? '';
    } catch {
      serviceKey = '';
    }
  }
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeVisitorRow(row: Record<string, unknown>) {
  const identity = (row.authorized_identity ?? null) as Record<string, unknown> | null;
  const rawName = typeof identity?.name === 'string' ? identity.name.trim() : '';
  const displayName = rawName || 'Anonymous';
  const avatarUrl =
    rawName && typeof identity?.avatarUrl === 'string' && identity.avatarUrl.trim()
      ? identity.avatarUrl.trim()
      : null;

  return {
    displayName,
    avatarUrl,
    referralSource: String(row.last_platform ?? 'Direct'),
    lastSeenAt: typeof row.last_seen_at === 'string' ? row.last_seen_at : null,
    totalVisits: Number(row.total_visits ?? 1),
  };
}

function toIstDateString(date: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function addDaysIst(baseDateStr: string, offsetDays: number) {
  const dt = new Date(`${baseDateStr}T00:00:00+05:30`);
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return toIstDateString(dt);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseAdmin = getAdminClient();

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      return jsonResponse({ error: 'Authentication required' }, 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token || token.startsWith('sb_')) {
      return jsonResponse({ error: 'Owner session JWT required' }, 401);
    }

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Invalid or expired session token' }, 401);
    }

    const { data: fullUserData, error: fullUserErr } =
      await supabaseAdmin.auth.admin.getUserById(userData.user.id);
    if (fullUserErr || !fullUserData?.user) {
      return jsonResponse({ error: 'Unable to verify owner account' }, 403);
    }

    const fullUser = fullUserData.user;
    const userUuid = String(fullUser.id ?? '').toLowerCase();
    const identities = Array.isArray(fullUser.identities) ? fullUser.identities : [];
    const githubIdentity = identities.find((item) => item.provider === 'github');
    const ghData = (githubIdentity?.identity_data ?? {}) as Record<string, unknown>;
    const ghUsername = String(
      ghData.user_name ?? ghData.preferred_username ?? ''
    ).toLowerCase();

    const isOwnerMatch =
      Boolean(githubIdentity) &&
      userUuid === OWNER_USER_UUID &&
      ghUsername === OWNER_GITHUB_USERNAME;

    const { data: adminRow } = await supabaseAdmin
      .from('admin_users')
      .select('user_id')
      .eq('user_id', fullUser.id)
      .maybeSingle();

    const isOwner =
      Boolean(adminRow) ||
      isOwnerMatch ||
      fullUser.app_metadata?.role === 'admin';

    if (!isOwner) {
      return jsonResponse(
        {
          error: 'Forbidden: Only authorized administrators can access analytics',
        },
        403
      );
    }

    const url = new URL(req.url);
    const body =
      req.method === 'POST' ? await req.json().catch(() => ({})) : {};

    const range = String(url.searchParams.get('range') ?? body?.range ?? '30d');
    const startDateParam = String(
      url.searchParams.get('startDate') ?? body?.startDate ?? ''
    ).trim();
    const endDateParam = String(
      url.searchParams.get('endDate') ?? body?.endDate ?? ''
    ).trim();
    const platformFilter = String(
      url.searchParams.get('platform') ?? body?.platform ?? 'ALL'
    ).trim();
    const search = String(url.searchParams.get('search') ?? body?.search ?? '')
      .trim()
      .toLowerCase();
    const returningOnly =
      String(url.searchParams.get('returningOnly') ?? body?.returningOnly ?? 'false') ===
      'true';

    const todayIst = toIstDateString(new Date());
    const cutoff30dIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const activeCutoffIso = new Date(Date.now() - 3 * 60 * 1000).toISOString();

    const defaultDays = range === '7d' ? 6 : range === '90d' ? 89 : 29;
    const effectiveEnd = /^\d{4}-\d{2}-\d{2}$/.test(endDateParam)
      ? endDateParam
      : todayIst;
    const effectiveStart = /^\d{4}-\d{2}-\d{2}$/.test(startDateParam)
      ? startDateParam
      : range === 'all'
      ? '2020-01-01'
      : addDaysIst(effectiveEnd, -defaultDays);

    const [
      summaryRes,
      todayMarkersRes,
      activeSessionsRes,
      visitorsRes,
      dailyStatsRes,
      allDailyStatsRes,
    ] = await Promise.all([
      supabaseAdmin.from('analytics_summary').select('*').eq('id', 1).single(),
      supabaseAdmin
        .from('analytics_daily_visitors')
        .select('visitor_id', { count: 'exact', head: true })
        .eq('stat_date', todayIst),
      supabaseAdmin
        .from('analytics_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('is_owner', false)
        .gte('last_heartbeat_at', activeCutoffIso),
      supabaseAdmin
        .from('analytics_visitors')
        .select(
          'last_seen_at, total_visits, last_platform, authorized_identity, projects_viewed'
        )
        .eq('is_owner_excluded', false)
        .gte('last_seen_at', cutoff30dIso)
        .order('last_seen_at', { ascending: false })
        .limit(500),
      supabaseAdmin
        .from('analytics_daily_stats')
        .select('stat_date, platform, views, unique_visitors, returning_visits')
        .gte('stat_date', effectiveStart)
        .lte('stat_date', effectiveEnd)
        .order('stat_date', { ascending: true }),
      supabaseAdmin
        .from('analytics_daily_stats')
        .select('stat_date, platform, views, unique_visitors, returning_visits')
        .order('stat_date', { ascending: true }),
    ]);

    const summary = summaryRes.data ?? {
      total_views: 0,
      unique_visitors: 0,
      returning_visits: 0,
      total_resume_downloads: 0,
      total_contact_clicks: 0,
    };

    const allVisitors = visitorsRes.data ?? [];
    const returningVisitorsCount = allVisitors.filter(
      (v) => Number(v.total_visits) > 1
    ).length;

    const filteredVisitors = allVisitors
      .filter((v) => {
        if (platformFilter !== 'ALL' && v.last_platform !== platformFilter) return false;
        if (returningOnly && Number(v.total_visits) <= 1) return false;
        const visitIstDate = toIstDateString(new Date(v.last_seen_at));
        if (visitIstDate < effectiveStart || visitIstDate > effectiveEnd) return false;
        if (search) {
          const identity = (v.authorized_identity ?? {}) as Record<string, unknown>;
          const displayName =
            typeof identity.name === 'string' && identity.name.trim()
              ? identity.name.trim()
              : 'Anonymous';
          const haystack = [
            displayName,
            v.last_platform,
            ...(Array.isArray(v.projects_viewed) ? v.projects_viewed : []),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .map((row) => sanitizeVisitorRow(row));

    // Aggregate platform breakdown across selected range (using historical daily stats)
    const platformTotals = new Map<
      string,
      { platform: string; views: number; uniqueVisitors: number; returningVisits: number }
    >();
    const dailyMap = new Map<
      string,
      { date: string; views: number; uniqueVisitors: number; returningVisits: number }
    >();

    for (const row of dailyStatsRes.data ?? []) {
      const pName = String(row.platform ?? 'Direct');
      if (!platformTotals.has(pName)) {
        platformTotals.set(pName, {
          platform: pName,
          views: 0,
          uniqueVisitors: 0,
          returningVisits: 0,
        });
      }
      const pEntry = platformTotals.get(pName)!;
      pEntry.views += Number(row.views ?? 0);
      pEntry.uniqueVisitors += Number(row.unique_visitors ?? 0);
      pEntry.returningVisits += Number(row.returning_visits ?? 0);

      if (platformFilter === 'ALL' || platformFilter === pName) {
        const dKey = String(row.stat_date);
        if (!dailyMap.has(dKey)) {
          dailyMap.set(dKey, {
            date: dKey,
            views: 0,
            uniqueVisitors: 0,
            returningVisits: 0,
          });
        }
        const dEntry = dailyMap.get(dKey)!;
        dEntry.views += Number(row.views ?? 0);
        dEntry.uniqueVisitors += Number(row.unique_visitors ?? 0);
        dEntry.returningVisits += Number(row.returning_visits ?? 0);
      }
    }

    // Build continuous daily chart buckets for non-'all' ranges
    const dailySeries: Array<{
      date: string;
      views: number;
      uniqueVisitors: number;
      returningVisits: number;
    }> = [];
    if (range !== 'all') {
      let cursor = effectiveStart;
      let guard = 0;
      while (cursor <= effectiveEnd && guard < 120) {
        dailySeries.push(
          dailyMap.get(cursor) ?? {
            date: cursor,
            views: 0,
            uniqueVisitors: 0,
            returningVisits: 0,
          }
        );
        cursor = addDaysIst(cursor, 1);
        guard++;
      }
    } else {
      for (const entry of dailyMap.values()) {
        dailySeries.push(entry);
      }
    }

    // Aggregate monthly historical stats across ALL recorded dates (preserved >30 days)
    const monthlyMap = new Map<
      string,
      { month: string; views: number; uniqueVisitors: number; returningVisits: number }
    >();
    for (const row of allDailyStatsRes.data ?? []) {
      const pName = String(row.platform ?? 'Direct');
      if (platformFilter !== 'ALL' && platformFilter !== pName) continue;
      const monthKey = String(row.stat_date).slice(0, 7);
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          month: monthKey,
          views: 0,
          uniqueVisitors: 0,
          returningVisits: 0,
        });
      }
      const mEntry = monthlyMap.get(monthKey)!;
      mEntry.views += Number(row.views ?? 0);
      mEntry.uniqueVisitors += Number(row.unique_visitors ?? 0);
      mEntry.returningVisits += Number(row.returning_visits ?? 0);
    }

    const sourceVisitorCounts = new Map<string, number>();
    for (const v of allVisitors) {
      const visitIstDate = toIstDateString(new Date(v.last_seen_at));
      if (visitIstDate < effectiveStart || visitIstDate > effectiveEnd) continue;
      const pName = String(v.last_platform ?? 'Direct');
      sourceVisitorCounts.set(pName, (sourceVisitorCounts.get(pName) ?? 0) + 1);
    }

    const platformStats = Array.from(platformTotals.values())
      .map((entry) => ({
        ...entry,
        visitorCount: sourceVisitorCounts.get(entry.platform) ?? entry.uniqueVisitors,
      }))
      .sort((a, b) => b.visitorCount - a.visitorCount || b.views - a.views);

    return jsonResponse({
      owner: {
        name:
          (typeof ghData.name === 'string' && ghData.name) ||
          (typeof fullUser.user_metadata?.full_name === 'string' &&
            fullUser.user_metadata.full_name) ||
          fullUser.email ||
          'Hariram Shankar G',
        avatarUrl: typeof ghData.avatar_url === 'string' ? ghData.avatar_url : null,
      },
      overview: {
        totalViews: Number(summary.total_views ?? 0),
        estimatedUniqueVisitors: Number(summary.unique_visitors ?? 0),
        todaysVisitors: Number(todayMarkersRes.count ?? 0),
        returningVisitors: returningVisitorsCount,
        returningVisitsAllTime: Number(summary.returning_visits ?? 0),
        activeSessions: Number(activeSessionsRes.count ?? 0),
        totalResumeDownloads: Number(summary.total_resume_downloads ?? 0),
        totalContactClicks: Number(summary.total_contact_clicks ?? 0),
      },
      platformStats,
      dailySeries,
      monthlySeries: Array.from(monthlyMap.values()),
      visitors: filteredVisitors,
      retention: {
        retentionDays: 30,
        aggregatePreserved: true,
        timezone: 'Asia/Kolkata',
        todayIst,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected admin error';
    return jsonResponse({ error: message }, 500);
  }
});
