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

const VALID_PLATFORMS = new Set([
  'LinkedIn',
  'Naukri',
  'Indeed',
  'GitHub',
  'Google',
  'WhatsApp',
  'Instagram',
  'Direct',
  'Unknown',
]);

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

async function resolveCallerIdentity(
  supabaseAdmin: ReturnType<typeof getAdminClient>,
  req: Request
) {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return { isOwner: false, authorizedIdentity: null };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith('sb_')) {
    return { isOwner: false, authorizedIdentity: null };
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return { isOwner: false, authorizedIdentity: null };
  }

  const { data: adminUserData } = await supabaseAdmin.auth.admin.getUserById(
    userData.user.id
  );
  const fullUser = adminUserData?.user ?? userData.user;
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

  if (isOwner) {
    return { isOwner: true, authorizedIdentity: null };
  }

  // Verified consented OAuth profile (strictly separate from referral source)
  const primaryIdentity = identities[0];
  const idData = (primaryIdentity?.identity_data ?? {}) as Record<string, unknown>;
  const metadata = (fullUser.user_metadata ?? {}) as Record<string, unknown>;
  const rawNameCandidates = [
    idData.full_name,
    idData.name,
    idData.display_name,
    [idData.given_name, idData.family_name].filter(Boolean).join(' '),
    metadata.full_name,
    metadata.name,
  ];
  const resolvedName =
    rawNameCandidates
      .map((val) => (typeof val === 'string' ? val.trim() : ''))
      .find(Boolean) ?? null;

  const consentedProfile = primaryIdentity
    ? {
        loginProvider: primaryIdentity.provider ?? 'oauth',
        name: resolvedName,
        avatarUrl:
          typeof idData.avatar_url === 'string'
            ? idData.avatar_url
            : typeof idData.picture === 'string'
            ? idData.picture
            : null,
      }
    : null;

  return { isOwner: false, authorizedIdentity: consentedProfile };
}

function normalizePlatform(rawPlatform: unknown, referrerHost: string, utmSource: string) {
  if (typeof rawPlatform === 'string' && VALID_PLATFORMS.has(rawPlatform)) {
    return rawPlatform;
  }
  const source = `${utmSource} ${referrerHost}`.toLowerCase();
  if (
    source.includes('linkedin') ||
    source.includes('lnkd.in') ||
    source.includes('com.linkedin.android')
  ) {
    return 'LinkedIn';
  }
  if (source.includes('naukri')) return 'Naukri';
  if (source.includes('indeed')) return 'Indeed';
  if (source.includes('github')) return 'GitHub';
  if (
    /(^|[.\s])google\./.test(source) ||
    source.trim() === 'google' ||
    source.includes('com.google.android')
  ) {
    return 'Google';
  }
  if (source.includes('whatsapp') || source.includes('wa.me')) return 'WhatsApp';
  if (source.includes('instagram') || source.includes('ig.me')) return 'Instagram';
  if (!referrerHost && !utmSource) return 'Direct';
  return 'Unknown';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseAdmin = getAdminClient();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabaseAdmin
        .from('analytics_summary')
        .select('total_views, updated_at')
        .eq('id', 1)
        .single();

      if (error) {
        return jsonResponse({ error: error.message }, 500);
      }

      return jsonResponse({
        totalViews: Number(data?.total_views ?? 0),
        updatedAt: data?.updated_at ?? null,
      });
    }

    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === 'string' ? body.action : 'visit';
    const { isOwner, authorizedIdentity } = await resolveCallerIdentity(
      supabaseAdmin,
      req
    );

    if (isOwner) {
      const { data: summary } = await supabaseAdmin
        .from('analytics_summary')
        .select('total_views')
        .eq('id', 1)
        .single();

      return jsonResponse({
        ok: true,
        excludedOwner: true,
        totalViews: Number(summary?.total_views ?? 0),
      });
    }

    const visitorId =
      typeof body?.visitorId === 'string' ? body.visitorId.slice(0, 80).trim() : '';
    const sessionKey =
      typeof body?.sessionKey === 'string' ? body.sessionKey.slice(0, 100).trim() : '';

    if (action === 'heartbeat') {
      if (!sessionKey) {
        return jsonResponse({ error: 'sessionKey is required' }, 400);
      }
      const durationSeconds = Number.isFinite(Number(body?.durationSeconds))
        ? Math.round(Number(body.durationSeconds))
        : 0;
      const { data, error } = await supabaseAdmin.rpc('record_portfolio_heartbeat', {
        p_session_key: sessionKey,
        p_duration_seconds: durationSeconds,
      });
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse(data);
    }

    if (action === 'event') {
      if (!visitorId || !sessionKey || typeof body?.eventType !== 'string') {
        return jsonResponse(
          { error: 'visitorId, sessionKey and eventType are required' },
          400
        );
      }
      const { data, error } = await supabaseAdmin.rpc('record_portfolio_event', {
        p_visitor_id: visitorId,
        p_session_key: sessionKey,
        p_event_type: body.eventType,
        p_project_id: typeof body?.projectId === 'string' ? body.projectId : null,
      });
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse(data);
    }

    if (!visitorId || !sessionKey) {
      return jsonResponse({ error: 'visitorId and sessionKey are required' }, 400);
    }

    const referrerHost =
      typeof body?.referrerHost === 'string' ? body.referrerHost.slice(0, 120) : '';
    const utmSource =
      typeof body?.utmSource === 'string' ? body.utmSource.slice(0, 80) : '';
    const platform = normalizePlatform(body?.platform, referrerHost, utmSource);

    const { data, error } = await supabaseAdmin.rpc('record_portfolio_visit', {
      p_visitor_id: visitorId,
      p_session_key: sessionKey,
      p_platform: platform,
      p_referrer_host: referrerHost || null,
      p_utm_source: utmSource || null,
      p_utm_medium: typeof body?.utmMedium === 'string' ? body.utmMedium.slice(0, 80) : null,
      p_utm_campaign:
        typeof body?.utmCampaign === 'string' ? body.utmCampaign.slice(0, 120) : null,
      p_device_type:
        typeof body?.deviceType === 'string' ? body.deviceType.slice(0, 32) : 'Desktop',
      p_browser:
        typeof body?.browser === 'string' ? body.browser.slice(0, 40) : 'Unknown',
      p_os: typeof body?.os === 'string' ? body.os.slice(0, 40) : 'Unknown',
      p_authorized_identity: authorizedIdentity,
    });

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }

    return jsonResponse(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return jsonResponse({ error: message }, 500);
  }
});
