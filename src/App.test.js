import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import App, { PortfolioContent } from './App';
import AdminDashboard from './components/AdminDashboard';
import {
  AnalyticsProvider,
  resetRecordedSessionsForTest,
} from './context/AnalyticsContext';
import {
  detectReferralSource,
  formatDuration,
  formatIstDateTime,
  isOwnerGitHubUser,
  parseClientEnvironment,
} from './utils/analytics';

describe('Hariram Shankar G Portfolio', () => {
  beforeEach(() => {
    window.location.hash = '';
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.scrollTo = jest.fn();
    resetRecordedSessionsForTest();
  });

  test('renders shipping navbar, public view counter beside Chennai, certifications, and privacy notice', () => {
    const { container } = render(<App initialTotalViews={1284} />);

    expect(
      screen.getByRole('heading', { name: /Hariram Shankar\s+G/i })
    ).toBeInTheDocument();
    expect(screen.getByText('.NET Full Stack Developer')).toBeInTheDocument();
    expect(screen.getByText('Open to work')).toBeInTheDocument();

    const heroMeta = container.querySelector('#home .meta');
    expect(within(heroMeta).getByText(/Chennai,\s*India/i)).toBeInTheDocument();
    const viewCounter = within(heroMeta).getByTestId('public-view-count');
    expect(viewCounter).toHaveTextContent('1,284');
    expect(heroMeta.querySelector('.view-counter-eye')).toBeInTheDocument();

    const navbarLogo = container.querySelector('.hn-name img');
    expect(navbarLogo).toHaveAttribute('src', expect.stringMatching(/brandMark\.svg/));
    expect(navbarLogo).toHaveAttribute('alt', 'HRS');

    const vesselLogo = container.querySelector('.hn-vessel image');
    expect(vesselLogo).toHaveAttribute('href', expect.stringMatching(/brandMark\.svg/));

    const footerLogo = container.querySelector('img.footer-logo');
    expect(footerLogo).toHaveAttribute('src', expect.stringMatching(/brandMark\.svg/));

    expect(container.querySelectorAll('.hn-dock')).toHaveLength(2);
    expect(container.querySelector('#home')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Main' });
    ['Home', 'Projects', 'Experience', 'Skills', 'Credentials', 'Contact'].forEach(
      (label) => {
        expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
      }
    );

    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(nav).toHaveClass('hn-open');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(nav).not.toHaveClass('hn-open');

    const homeLink = within(nav).getByRole('link', { name: 'Home' });
    const projectsLink = within(nav).getByRole('link', { name: 'Projects' });
    const contactLink = within(nav).getByRole('link', { name: 'Contact' });
    const carrier = container.querySelector('.hn-carrier');

    fireEvent.click(homeLink);
    expect(homeLink).toHaveAttribute('aria-current', 'location');
    expect(parseFloat(carrier.style.left)).toBeCloseTo((0.5 / 6) * 100, 3);

    fireEvent.click(projectsLink);
    expect(projectsLink).toHaveAttribute('aria-current', 'location');
    expect(homeLink).not.toHaveAttribute('aria-current');
    expect(parseFloat(carrier.style.left)).toBeCloseTo((1.5 / 6) * 100, 3);

    fireEvent.focus(contactLink);
    expect(parseFloat(carrier.style.left)).toBeCloseTo((5.5 / 6) * 100, 3);
    fireEvent.blur(nav);
    expect(parseFloat(carrier.style.left)).toBeCloseTo((1.5 / 6) * 100, 3);

    const resumeLink = screen.getByRole('link', { name: /Download\s+résumé/i });
    expect(resumeLink).toHaveAttribute(
      'href',
      expect.stringContaining('Hariram_Shankar_G_Resume.pdf')
    );

    expect(
      screen.getByRole('heading', { name: /Microsoft Certified: Azure AI Fundamentals/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/E9B2890518C4C108/)).toBeInTheDocument();
    expect(screen.getByText(/299CR0-52A059/)).toBeInTheDocument();

    const certPdfLink = screen.getByRole('link', { name: /View certificate PDF/i });
    expect(certPdfLink).toHaveAttribute(
      'href',
      expect.stringContaining('Microsoft_Azure_AI_Fundamentals_AI901.pdf')
    );

    const verifyLink = screen.getByRole('link', { name: /Verify on Microsoft Learn/i });
    expect(verifyLink).toHaveAttribute(
      'href',
      expect.stringContaining('learn.microsoft.com')
    );

    expect(
      screen.getByText(/up to 30 days without fingerprinting or personal data scraping/i)
    ).toBeInTheDocument();
  });

  test('interactive project switcher and demos progress and reset cleanly', () => {
    const { container } = render(<App />);

    const warehouseSection = within(container.querySelector('#warehouse'));
    fireEvent.click(warehouseSection.getByRole('button', { name: /Scan packing tape/i }));
    expect(warehouseSection.getByText(/Sample · 1 of 2 scanned/i)).toBeInTheDocument();

    fireEvent.click(warehouseSection.getByRole('button', { name: /Scan label roll/i }));
    expect(warehouseSection.getByText(/All items scanned\./i)).toBeInTheDocument();
    expect(container.querySelector('#announce')).toHaveTextContent('All items scanned.');

    fireEvent.click(warehouseSection.getByRole('button', { name: /Create packing slip/i }));
    expect(
      warehouseSection.getByText(/2 items packed\. Ready for dispatch\./i)
    ).toBeInTheDocument();

    fireEvent.click(warehouseSection.getByRole('button', { name: /Pack again/i }));
    expect(warehouseSection.getByText(/Sample · 0 of 2 scanned/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Shipping$/i }));
    const shippingSection = within(container.querySelector('#shipping'));
    fireEvent.click(shippingSection.getByRole('button', { name: /Check EDI/i }));
    expect(shippingSection.getByText('Received')).toBeInTheDocument();
    fireEvent.click(shippingSection.getByRole('button', { name: /Inspect mapping/i }));
    expect(shippingSection.getByText('Missing ID')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Invoicing$/i }));
    const invoiceSection = within(container.querySelector('#invoice'));
    fireEvent.click(invoiceSection.getByRole('button', { name: /Add ₹4,800/i }));
    expect(invoiceSection.getByText(/Required fields complete\./i)).toBeInTheDocument();
    fireEvent.click(invoiceSection.getByRole('button', { name: /Submit invoice/i }));
    fireEvent.click(invoiceSection.getByRole('button', { name: /^Approve$/i }));
    expect(invoiceSection.getByText(/Invoice approved\./i)).toBeInTheDocument();
  });

  test('detects all supported referral platforms, client environments, and IST formatting', () => {
    expect(
      detectReferralSource({ referrer: 'https://www.linkedin.com/feed/' }).platform
    ).toBe('LinkedIn');
    expect(detectReferralSource({ search: '?utm_source=lnkd.in' }).platform).toBe(
      'LinkedIn'
    );
    expect(
      detectReferralSource({ referrer: 'https://www.naukri.com/mnjuser/homepage' })
        .platform
    ).toBe('Naukri');
    expect(
      detectReferralSource({ referrer: 'https://in.indeed.com/jobs' }).platform
    ).toBe('Indeed');
    expect(
      detectReferralSource({ referrer: 'https://github.com/hariramshankar1910' })
        .platform
    ).toBe('GitHub');
    expect(
      detectReferralSource({ referrer: 'https://www.google.co.in/' }).platform
    ).toBe('Google');
    expect(detectReferralSource({ search: '?utm_source=whatsapp' }).platform).toBe(
      'WhatsApp'
    );
    expect(
      detectReferralSource({ referrer: 'https://l.instagram.com/' }).platform
    ).toBe('Instagram');
    expect(detectReferralSource({ referrer: '', search: '' }).platform).toBe('Direct');
    expect(
      detectReferralSource({ referrer: 'https://random-blog.example.org/post' })
        .platform
    ).toBe('Unknown');

    expect(
      parseClientEnvironment(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 Edg/128.0.0.0'
      )
    ).toEqual({
      deviceType: 'Desktop',
      browser: 'Edge',
      os: 'Windows',
    });

    expect(
      parseClientEnvironment(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36'
      )
    ).toEqual({
      deviceType: 'Mobile',
      browser: 'Chrome',
      os: 'Android',
    });

    expect(formatIstDateTime('2026-08-15T12:00:00Z')).toMatch(/05:30\s*pm\s+IST$/i);
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(195)).toBe('3m 15s');
  });

  test('deduplicates StrictMode double-mounts and tracks resume, project, and contact events automatically', async () => {
    const tracker = {
      send: jest.fn(async (payload) => {
        if (payload.action === 'visit') {
          return { totalViews: 42, deduplicated: false };
        }
        return { ok: true };
      }),
      fetchCount: jest.fn(async () => 42),
    };

    render(
      <React.StrictMode>
        <App tracker={tracker} />
      </React.StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByTestId('public-view-count')).toHaveTextContent('42');
    });

    const visitCalls = tracker.send.mock.calls.filter(
      ([arg]) => arg.action === 'visit'
    );
    expect(visitCalls).toHaveLength(1);
    expect(visitCalls[0][0].visitorId).toMatch(/^v_/);
    expect(visitCalls[0][0].sessionKey).toMatch(/^s_/);

    const resumeLink = screen.getByRole('link', { name: /Download\s+résumé/i });
    const emailLink = screen.getByRole('link', { name: /Email me/i });
    const stopNav = (event) => event.preventDefault();
    resumeLink.addEventListener('click', stopNav);
    emailLink.addEventListener('click', stopNav);

    fireEvent.click(resumeLink);
    fireEvent.click(screen.getByRole('button', { name: /^Shipping$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Shipping$/i }));
    fireEvent.click(emailLink);

    await waitFor(() => {
      const eventTypes = tracker.send.mock.calls
        .filter(([arg]) => arg.action === 'event')
        .map(([arg]) => `${arg.eventType}:${arg.projectId || ''}`);

      expect(eventTypes).toEqual([
        'resume_download:',
        'project_view:shipping',
        'contact_click:',
      ]);
    });
  });

  test('protects admin vault behind GitHub OAuth sign-in when unauthenticated', () => {
    window.location.hash = '#/admin';
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Portfolio Analytics Vault/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Owner Only/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Sign in with GitHub/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to portfolio/i }));
    expect(
      screen.getByRole('heading', { name: /Hariram Shankar\s+G/i })
    ).toBeInTheDocument();
  });

  test('excludes authenticated owner visits and recognizes only verified owner GitHub identity', async () => {
    const ownerSession = {
      access_token: 'owner-session-token',
      user: {
        identities: [
          {
            provider: 'github',
            identity_data: { user_name: 'hariramshankar1910' },
          },
        ],
      },
    };
    const otherUser = {
      identities: [
        {
          provider: 'github',
          identity_data: { user_name: 'otheruser' },
        },
      ],
    };

    expect(isOwnerGitHubUser(ownerSession.user)).toBe(true);
    expect(isOwnerGitHubUser(otherUser)).toBe(false);
    expect(isOwnerGitHubUser(null)).toBe(false);

    const tracker = {
      send: jest.fn(async () => ({ totalViews: 3 })),
      fetchCount: jest.fn(async () => 3),
    };

    render(
      <AnalyticsProvider tracker={tracker} initialSession={ownerSession}>
        <PortfolioContent />
      </AnalyticsProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('public-view-count')).toHaveTextContent('3');
    });

    const emailLink = screen.getByRole('link', { name: /Email me/i });
    emailLink.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(screen.getByRole('button', { name: /^Shipping$/i }));
    fireEvent.click(emailLink);

    expect(tracker.send).not.toHaveBeenCalled();
  });

  test('renders owner dashboard KPIs, latest visitor details, interactive charts, filters, and retention notice', async () => {
    const samplePayload = {
      owner: { username: 'hariramshankar1910' },
      retention: { days: 30, todayIst: '2026-12-26' },
      overview: {
        totalViews: 89,
        estimatedUniqueVisitors: 54,
        todaysVisitors: 7,
        returningVisitors: 18,
        returningVisitsAllTime: 35,
        activeSessions: 2,
        totalResumeDownloads: 14,
        totalContactClicks: 9,
      },
      latestVisitor: {
        visitor_id: 'v_anon_1',
        first_seen_at: '2026-12-24T05:30:00Z',
        last_seen_at: '2026-12-26T09:15:00Z',
        total_visits: 3,
        last_platform: 'LinkedIn',
        last_device_type: 'Desktop',
        last_browser: 'Chrome',
        last_os: 'Windows',
        last_duration_seconds: 215,
        resume_downloads: 1,
        contact_clicks: 1,
        projects_viewed: ['warehouse', 'shipping'],
        authorized_identity: null,
      },
      platformStats: [
        { platform: 'LinkedIn', views: 41, uniqueVisitors: 26 },
        { platform: 'Naukri', views: 22, uniqueVisitors: 15 },
      ],
      dailySeries: [
        { date: '2026-12-25', views: 12, uniqueVisitors: 9, returningVisits: 3 },
        { date: '2026-12-26', views: 19, uniqueVisitors: 14, returningVisits: 5 },
      ],
      monthlySeries: [
        { month: '2026-11', views: 38, uniqueVisitors: 25, returningVisits: 10 },
        { month: '2026-12', views: 51, uniqueVisitors: 29, returningVisits: 25 },
      ],
      visitors: [
        {
          visitor_id: 'v_anon_1',
          first_seen_at: '2026-12-24T05:30:00Z',
          last_seen_at: '2026-12-26T09:15:00Z',
          total_visits: 3,
          last_platform: 'LinkedIn',
          last_device_type: 'Desktop',
          last_browser: 'Chrome',
          last_os: 'Windows',
          last_duration_seconds: 215,
          resume_downloads: 1,
          contact_clicks: 1,
          projects_viewed: ['warehouse', 'shipping'],
          authorized_identity: null,
        },
        {
          visitor_id: 'v_oauth_2',
          first_seen_at: '2026-12-26T06:00:00Z',
          last_seen_at: '2026-12-26T08:45:00Z',
          total_visits: 1,
          last_platform: 'Naukri',
          last_device_type: 'Mobile',
          last_browser: 'Safari',
          last_os: 'iOS',
          last_duration_seconds: 80,
          resume_downloads: 0,
          contact_clicks: 1,
          projects_viewed: ['invoice'],
          authorized_identity: {
            name: 'Priya Nair',
            company: 'BlueWave Logistics',
            publicProfileId: 'priyanair',
            avatarUrl: 'https://example.com/avatar.png',
          },
        },
      ],
    };

    const adminFetcher = jest.fn(async () => samplePayload);

    render(
      <AnalyticsProvider>
        <AdminDashboard adminFetcher={adminFetcher} />
      </AnalyticsProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('89')).toBeInTheDocument();
    });

    expect(screen.getByText('Total Views')).toBeInTheDocument();
    expect(screen.getByText('Estimated Unique Visitors')).toBeInTheDocument();
    expect(screen.getByText(/Today's Visitors \(IST\)/i)).toBeInTheDocument();
    expect(screen.getByText('Returning Visitors')).toBeInTheDocument();
    expect(screen.getByText('Active Sessions')).toBeInTheDocument();

    expect(screen.getAllByText('Anonymous Visitor').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();
    expect(screen.getByText(/BlueWave Logistics/)).toBeInTheDocument();

    // Switch chart from Daily to Monthly and metric to Unique Visitors
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    expect(
      screen.getByText('Monthly Historical Traffic')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Unique Visitors' }));
    expect(screen.getByRole('img', { name: /monthly uniqueVisitors bar chart/i })).toBeInTheDocument();

    // Trigger platform, search, returning-only, and date filters
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Filter by platform'), {
        target: { value: 'LinkedIn' },
      });
      fireEvent.change(screen.getByLabelText('Search visitors'), {
        target: { value: 'shipping' },
      });
      fireEvent.click(screen.getByLabelText('Returning only'));
    });

    await waitFor(() => {
      expect(adminFetcher).toHaveBeenLastCalledWith(
        expect.objectContaining({
          platform: 'LinkedIn',
          search: 'shipping',
          returningOnly: true,
        })
      );
    });

    expect(
      screen.getByText(/Individual records are retained for 30 days in PostgreSQL/i)
    ).toBeInTheDocument();
  });
});
