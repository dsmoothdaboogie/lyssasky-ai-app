import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PrivacyPage } from './PrivacyPage';
import { PRIVACY_VERSION } from './privacy';
import { renderWithLang } from '../i18n/testUtils';

describe('PrivacyPage', () => {
  it('explains what is collected, who processes it, where it is stored and how to reach the privacy contact', () => {
    render(<MemoryRouter><PrivacyPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacy Policy');
    expect(screen.getByText(new RegExp(`Version ${PRIVACY_VERSION}`))).toBeInTheDocument();
    for (const heading of [/What we collect/, /Why we use it/, /Who processes it/, /Where it is stored/, /How long we keep it/, /Your choices and rights/, /Contact/]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    }
    expect(screen.getByText(/Google Gemini/)).toBeInTheDocument();
    expect(screen.getByText(/Montréal/)).toBeInTheDocument();
    expect(screen.getByText(/outside Canada, including the United States/)).toBeInTheDocument();
    expect(screen.getAllByText(/lyssaskydesign@gmail\.com/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Office of the Privacy Commissioner of Canada/)).toBeInTheDocument();
    expect(screen.queryByText(/DRAFT/)).not.toBeInTheDocument();
  });
});

describe('PrivacyPage in French', () => {
  it('privacy renders in French', () => {
    renderWithLang(<PrivacyPage />, 'fr', { route: '/privacy' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Politique de confidentialité');
    expect(screen.getByText(/Montréal/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Commissariat à la protection de la vie privée du Canada' })).toHaveAttribute('href', 'https://www.priv.gc.ca');
    expect(screen.getByText(new RegExp(`Version ${PRIVACY_VERSION}`))).toBeInTheDocument();
  });
});
