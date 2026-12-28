import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FunnelProvider, useFunnelState } from './useFunnelState';
import { EmailStep } from './EmailStep';
import { apiUpdateLeadAnswers, apiStartCheckout } from '../firebase/api';
import { redirectTo } from './redirect';
import type { QuestionnaireAnswers } from '../domain/types';
import { TERMS_VERSION } from '../legal/terms';
import { renderWithLang } from '../i18n/testUtils';

const FAKE_ANSWERS: QuestionnaireAnswers = {
  roomType: 'living_room',
  styleSlug: 'scandinavian',
  colorMood: 'warm_cozy',
  budget: '1k_5k',
  timeline: 'within_3_months',
};

const CHECKOUT_URL = 'http://localhost:5173/mock-checkout?lead=l1&session=mock_l1';

vi.mock('../firebase/api', () => ({
  apiUpdateLeadAnswers: vi.fn().mockResolvedValue({ ok: true }),
  apiStartCheckout: vi.fn().mockResolvedValue({
    checkoutUrl: 'http://localhost:5173/mock-checkout?lead=l1&session=mock_l1',
  }),
}));

vi.mock('./redirect', () => ({
  redirectTo: vi.fn(),
}));

/** Seeds funnel state with a leadId + complete answers before rendering children. */
function Seed({ children }: { children: React.ReactNode }) {
  const { leadId, setLeadId, mergeAnswers } = useFunnelState();

  useEffect(() => {
    setLeadId('l1');
    mergeAnswers(FAKE_ANSWERS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (leadId !== 'l1') return null;
  return <>{children}</>;
}

function renderEmailStep() {
  return render(
    <MemoryRouter initialEntries={['/email']}>
      <FunnelProvider>
        <Routes>
          <Route
            path="/email"
            element={
              <Seed>
                <EmailStep />
              </Seed>
            }
          />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>
  );
}

describe('EmailStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (apiUpdateLeadAnswers as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
    (apiStartCheckout as ReturnType<typeof vi.fn>).mockResolvedValue({ checkoutUrl: CHECKOUT_URL });
  });

  it('shows a friendly error for an invalid email and does not call the API', async () => {
    const user = userEvent.setup();
    renderEmailStep();

    const input = await screen.findByLabelText(/email/i);
    await user.type(input, 'not-an-email');
    await user.click(screen.getByRole('button', { name: /continue|send|get my design/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);
    expect(apiUpdateLeadAnswers).not.toHaveBeenCalled();
    expect(apiStartCheckout).not.toHaveBeenCalled();
    expect(redirectTo).not.toHaveBeenCalled();
  });

  it('submits a valid email, persists it, starts checkout, and redirects', async () => {
    const user = userEvent.setup();
    renderEmailStep();

    const input = await screen.findByLabelText(/email/i);
    await user.type(input, 'customer@example.com');
    await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms of Use/ }));
    await user.click(screen.getByRole('button', { name: /continue|send|get my design/i }));

    await waitFor(() =>
      expect(apiUpdateLeadAnswers).toHaveBeenCalledWith('l1', FAKE_ANSWERS, 'customer@example.com', { termsVersion: TERMS_VERSION, marketingOptIn: false, termsLang: 'en', lang: 'en' })
    );
    await waitFor(() => expect(apiStartCheckout).toHaveBeenCalledWith('l1'));
    await waitFor(() => expect(redirectTo).toHaveBeenCalledWith(CHECKOUT_URL));
  });

  it('asks for agreement to the terms before checkout', async () => {
    const user = userEvent.setup();
    renderEmailStep();
    await user.type(await screen.findByLabelText(/email address/i), 'customer@example.com');
    const consent = screen.getByRole('checkbox', { name: /I agree to the Terms of Use/ }).closest('label')!;
    expect(within(consent).getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms');
    expect(within(consent).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/agree to the Terms of Use/i);
    expect(apiUpdateLeadAnswers).not.toHaveBeenCalled();
  });

  it('offers styling-tip emails as an unticked, optional box', async () => {
    renderEmailStep();
    const tips = await screen.findByRole('checkbox', { name: /Send me occasional styling tips and offers/ });
    expect(tips).not.toBeChecked();
  });

  it('records the marketing opt-in when the customer ticks it', async () => {
    const user = userEvent.setup();
    renderEmailStep();
    await user.type(await screen.findByLabelText(/email address/i), 'customer@example.com');
    await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms of Use/ }));
    await user.click(screen.getByRole('checkbox', { name: /Send me occasional styling tips and offers/ }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() =>
      expect(apiUpdateLeadAnswers).toHaveBeenCalledWith('l1', FAKE_ANSWERS, 'customer@example.com', { termsVersion: TERMS_VERSION, marketingOptIn: true, termsLang: 'en', lang: 'en' })
    );
  });

  it('does not promise "no spam, ever"', async () => {
    renderEmailStep();
    await screen.findByLabelText(/email address/i);
    expect(screen.queryByText(/no spam, ever/i)).not.toBeInTheDocument();
  });
});

describe('EmailStep in French', () => {
  beforeEach(() => vi.clearAllMocks());
  const renderFr = () => renderWithLang(<Seed><EmailStep /></Seed>, 'fr', { route: '/email' });

  it('French consent box and tips box', async () => {
    renderFr();
    expect(await screen.findByLabelText('Adresse courriel')).toBeInTheDocument();
    const consent = screen.getByRole('checkbox', { name: /J’accepte les Conditions d’utilisation/ }).closest('label')!;
    expect(within(consent).getByRole('link', { name: 'Conditions d’utilisation' })).toHaveAttribute('href', '/terms');
    expect(within(consent).getByRole('link', { name: 'Politique de confidentialité' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('checkbox', { name: /conseils déco et des offres de Lyssasky/ })).not.toBeChecked();
  });

  it('submitting in French sends termsLang fr and lang fr', async () => {
    const user = userEvent.setup();
    renderFr();
    await user.type(await screen.findByLabelText('Adresse courriel'), 'client@example.com');
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Veuillez accepter les Conditions d’utilisation');
    await user.click(screen.getByRole('checkbox', { name: /J’accepte les Conditions d’utilisation/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() =>
      expect(apiUpdateLeadAnswers).toHaveBeenCalledWith('l1', FAKE_ANSWERS, 'client@example.com', { termsVersion: TERMS_VERSION, marketingOptIn: false, termsLang: 'fr', lang: 'fr' })
    );
  });
});
