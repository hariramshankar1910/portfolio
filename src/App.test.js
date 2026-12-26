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
  extractOAuthCallbackError,
  hasOAuthCallbackParams,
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

  test('handles OAuth callback params, errors, and hash routing cleanly', () => {
    expect(hasOAuthCallbackParams('?code=abc123', '')).toBe(true);
    expect(hasOAuthCallbackParams('', '#access_token=tok&token_type=bearer')).toBe(
      true
    );
    expect(hasOAuthCallbackParams('', '#/admin')).toBe(false);
    expect(
      extractOAuthCallbackError('?error=access_denied&error_description=User+denied', '')
    ).toBe('User denied');

    window.history.replaceState({}, '', '/portfolio/?error_description=Access+denied');
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Portfolio Analytics Vault/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Access denied')).toBeInTheDocument();

    window.history.replaceState({}, '', '/portfolio/');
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

  test('renders owner dashboard KPIs, daily line graph, source doughnut chart, and two-column latest-first visitor grid without IDs', async () => {
    const samplePayload = {
      owner: { name: 'Hariram Shankar G' },
      retention: { days: 30, todayIst: '2026-12-26' },
      overview: {
        totalViews: 89,
        estimatedUniqueVisitors: 54,
        todaysVisitors: 7,
        returningVisitors: 18,
        returningVisitsAllTime: 35,
        activeSessions: 2,
      },
      platformStats: [
        { platform: 'LinkedIn', views: 34, visitorCount: 22 },
        { platform: 'Naukri', views: 20, visitorCount: 14 },
        { platform: 'Google', views: 12, visitorCount: 8 },
        { platform: 'GitHub', views: 10, visitorCount: 5 },
        { platform: 'WhatsApp', views: 8, visitorCount: 3 },
        { platform: 'Instagram', views: 5, visitorCount: 2 },
      ],
      dailySeries: [
        { date: '2026-12-25', views: 12 },
        { date: '2026-12-26', views: 19 },
      ],
      visitors: [
        {
          visitor_id: 'v_should_not_appear_1',
          last_seen_at: '2026-12-26T08:15:00Z',
          last_platform: 'LinkedIn',
          authorized_identity: null,
        },
        {
          visitor_id: 'v_should_not_appear_2',
          last_seen_at: '2026-12-26T09:45:00Z',
          last_platform: 'Naukri',
          authorized_identity: {
            loginProvider: 'github',
            name: 'Priya Nair',
            publicProfileId: 'priyanair_secret_handle',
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
    expect(screen.getByText('Unique Visitors')).toBeInTheDocument();
    expect(screen.getByText(/Today's Visitors \(IST\)/i)).toBeInTheDocument();
    expect(screen.getByText('Returning Visitors')).toBeInTheDocument();
    expect(screen.getByText('Active Sessions')).toBeInTheDocument();

    // Daily line graph and source doughnut chart
    expect(
      screen.getByRole('img', { name: /Daily portfolio views line graph/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Source-wise visitor counts doughnut chart/i })
    ).toBeInTheDocument();

    // Strict two-column grid ordered latest visitor first with zero visible visitor IDs or handles
    const table = screen.getByRole('table');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    expect(headers).toEqual(['Visitor Name', 'Source / Application']);

    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Priya Nair');
    expect(rows[0]).toHaveTextContent('Naukri');
    expect(rows[0]).not.toHaveTextContent('github');
    expect(rows[1]).toHaveTextContent('Anonymous');
    expect(rows[1]).toHaveTextContent('LinkedIn');

    expect(
      screen.queryByText(/v_should_not_appear|priyanair_secret_handle/i)
    ).not.toBeInTheDocument();

    // All 6 requested platform icons rendered in legend
    ['LinkedIn', 'Naukri', 'Google', 'GitHub', 'WhatsApp', 'Instagram'].forEach(
      (sourceName) => {
        expect(screen.getAllByText(sourceName).length).toBeGreaterThanOrEqual(1);
      }
    );

    // Filter by source, search, and returning only
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Filter by source'), {
        target: { value: 'LinkedIn' },
      });
      fireEvent.change(screen.getByLabelText('Search visitors'), {
        target: { value: 'Priya' },
      });
      fireEvent.click(screen.getByLabelText('Returning only'));
    });

    await waitFor(() => {
      expect(adminFetcher).toHaveBeenLastCalledWith(
        expect.objectContaining({
          platform: 'LinkedIn',
          search: 'Priya',
          returningOnly: true,
        })
      );
    });

    expect(
      screen.getByText(/hide internal tokens\/UUIDs, keep referral sources separate/i)
    ).toBeInTheDocument();
  });
});
