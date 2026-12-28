import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TermsPage } from './TermsPage';
import { TERMS_VERSION } from './terms';
import { renderWithLang } from '../i18n/testUtils';

describe('TermsPage', () => {
  it('shows the terms with the business, the AI-concept disclaimer and the liability limit', () => {
    render(<MemoryRouter><TermsPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Terms of Use');
    expect(screen.getAllByText(/Lyssasky Design Inc\./).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /AI concept images are not a design plan/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Limitation of liability/ })).toBeInTheDocument();
    expect(screen.getByText(/All sales are final once your first look is created, except where the law gives you a right to a refund/)).toBeInTheDocument();
    expect(screen.getByText(/lyssaskydesign@gmail\.com/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Version ${TERMS_VERSION}`))).toBeInTheDocument();
    expect(screen.queryByText(/DRAFT/)).not.toBeInTheDocument();
  });

  it('includes the clauses the legal review asked for', () => {
    render(<MemoryRouter><TermsPage /></MemoryRouter>);
    expect(screen.getByText(/Effective \d{1,2} \w+ 2026/)).toBeInTheDocument();
    expect(screen.getByText(/at least 18, or the age of majority where you live/)).toBeInTheDocument();
    expect(screen.getByText(/greater of the amount you paid or \$50/)).toBeInTheDocument();
    expect(screen.getByText(/personal injury caused by our negligence/)).toBeInTheDocument();
    expect(screen.getByText(/This section also protects Marjorie/)).toBeInTheDocument();
    expect(screen.getByText(/keep the protections of that province's consumer laws/)).toBeInTheDocument();
    expect(screen.getByText(/If any part of these terms is unenforceable, the rest still applies/)).toBeInTheDocument();
    expect(screen.getByText(/All trademarks belong to their owners/)).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: /Privacy Policy/ })) expect(link).toHaveAttribute('href', '/privacy');
    // Fixes from the review: no absolute "No refunds", no blanket indemnity, no browsewrap intro.
    expect(screen.queryByText(/^No refunds\./)).not.toBeInTheDocument();
    expect(screen.queryByText(/By uploading a photo or buying a Room Pass, you agree/)).not.toBeInTheDocument();
    expect(screen.queryByText(/or because you broke these terms/)).not.toBeInTheDocument();
  });
});

describe('TermsPage in French', () => {
  it('terms render in French', () => {
    renderWithLang(<TermsPage />, 'fr', { route: '/terms' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Conditions d’utilisation');
    expect(screen.getByRole('heading', { name: /Limitation de responsabilité/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'lyssaskydesign@gmail.com' })).toHaveAttribute('href', 'mailto:lyssaskydesign@gmail.com');
    expect(screen.getByText(new RegExp(`Version ${TERMS_VERSION} · En vigueur le`))).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: /Politique de confidentialité/ })) expect(link).toHaveAttribute('href', '/privacy');
    expect(screen.queryByText(/ÉBAUCHE/)).not.toBeInTheDocument();
  });
});
