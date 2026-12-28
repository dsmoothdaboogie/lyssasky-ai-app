import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TermsPage } from './TermsPage';
import { TERMS_VERSION } from './terms';

describe('TermsPage', () => {
  it('shows the terms with the business, the AI-concept disclaimer and the liability limit', () => {
    render(<MemoryRouter><TermsPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Terms of Use');
    expect(screen.getAllByText(/Lyssasky Design Inc\./).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /AI concept images are not a design plan/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Limitation of liability/ })).toBeInTheDocument();
    expect(screen.getByText(/all Room Pass sales are final/)).toBeInTheDocument();
    expect(screen.getByText(/lyssaskydesign@gmail\.com/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Version ${TERMS_VERSION}`))).toBeInTheDocument();
    expect(screen.queryByText(/DRAFT/)).not.toBeInTheDocument();
  });
});
