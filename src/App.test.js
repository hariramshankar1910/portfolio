import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

describe('Hariram Shankar G Portfolio', () => {
  test('renders hero details, resume download, and Microsoft AI-901 certification attachment', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Hariram Shankar\s+G/i })
    ).toBeInTheDocument();
    expect(screen.getByText('.NET Full Stack Developer')).toBeInTheDocument();
    expect(screen.getByText('Open to work')).toBeInTheDocument();

    const homeLogos = document.querySelectorAll('img.brand-logo, img.footer-logo');
    expect(homeLogos).toHaveLength(2);
    homeLogos.forEach((logo) => {
      expect(logo).toHaveAttribute('src', expect.stringMatching(/brandMark\.svg/));
    });
    expect(document.querySelector('#home')).toBeInTheDocument();

    const resumeLink = screen.getByRole('link', { name: /Download résumé/i });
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
  });

  test('interactive project switcher and demos progress and reset cleanly', () => {
    const { container } = render(<App />);

    // Warehouse demo flow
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

    // Switch to Shipping demo
    fireEvent.click(screen.getByRole('button', { name: /^Shipping$/i }));
    const shippingSection = within(container.querySelector('#shipping'));
    fireEvent.click(shippingSection.getByRole('button', { name: /Check EDI/i }));
    expect(shippingSection.getByText('Received')).toBeInTheDocument();
    fireEvent.click(shippingSection.getByRole('button', { name: /Inspect mapping/i }));
    expect(shippingSection.getByText('Missing ID')).toBeInTheDocument();

    // Switch to Invoicing demo
    fireEvent.click(screen.getByRole('button', { name: /^Invoicing$/i }));
    const invoiceSection = within(container.querySelector('#invoice'));
    fireEvent.click(invoiceSection.getByRole('button', { name: /Add ₹4,800/i }));
    expect(invoiceSection.getByText(/Required fields complete\./i)).toBeInTheDocument();
    fireEvent.click(invoiceSection.getByRole('button', { name: /Submit invoice/i }));
    fireEvent.click(invoiceSection.getByRole('button', { name: /^Approve$/i }));
    expect(invoiceSection.getByText(/Invoice approved\./i)).toBeInTheDocument();
  });
});
