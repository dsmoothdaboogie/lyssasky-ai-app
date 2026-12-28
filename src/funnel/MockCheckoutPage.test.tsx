import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FunnelProvider } from './useFunnelState';
import { MockCheckoutPage } from './MockCheckoutPage';
import { apiConfirmPaymentMock, apiLogEvent, fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import { renderWithLang } from '../i18n/testUtils';

vi.mock('../firebase/api', () => ({
  apiConfirmPaymentMock: vi.fn().mockResolvedValue({ ok: true }),
  apiLogEvent: vi.fn().mockResolvedValue({ ok: true }),
  fetchAppConfig: vi.fn(),
}));

function renderMockCheckout(initialEntry = '/mock-checkout?lead=l1&session=mock_l1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <FunnelProvider>
        <Routes>
          <Route path="/mock-checkout" element={<MockCheckoutPage />} />
          <Route path="/wait" element={<WaitProbe />} />
          <Route path="/email" element={<EmailProbe />} />
          <Route path="/" element={<div>Home</div>} />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>
  );
}

function WaitProbe() {
  return <div>wait-screen</div>;
}

function EmailProbe() {
  return <div>email-screen</div>;
}

describe('MockCheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (apiConfirmPaymentMock as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
    (apiLogEvent as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true });
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue(DEFAULT_CONFIG);
  });

  it('shows a mock checkout summary', async () => {
    renderMockCheckout();
    expect(await screen.findByText(/\$5/)).toBeInTheDocument();
    expect(screen.getByText(/mock|test/i)).toBeInTheDocument();
  });

  it('simulate success calls apiConfirmPaymentMock and navigates to /wait with the lead', async () => {
    const user = userEvent.setup();
    renderMockCheckout();

    await user.click(screen.getByRole('button', { name: /simulate success/i }));

    await waitFor(() =>
      expect(apiConfirmPaymentMock).toHaveBeenCalledWith('l1', 'mock_l1')
    );
    expect(await screen.findByText('wait-screen')).toBeInTheDocument();
  });

  it('simulate cancel navigates back to /email with a gentle message', async () => {
    const user = userEvent.setup();
    renderMockCheckout();

    await user.click(screen.getByRole('button', { name: /simulate cancel/i }));

    expect(apiConfirmPaymentMock).not.toHaveBeenCalled();
    expect(await screen.findByText('email-screen')).toBeInTheDocument();
  });

  it('shows a friendly fallback when lead/session are missing from the query', async () => {
    renderMockCheckout('/mock-checkout');

    expect(await screen.findByRole('heading', { name: /something went wrong/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /start over|home/i })).toHaveAttribute('href', '/');
  });

  it('renders today\'s exact card copy at the default config', async () => {
    renderMockCheckout();
    expect(screen.getByText('$5 CAD')).toBeInTheDocument();
    expect(screen.getByText('Your first restyle preview, plus up to 5 more looks')).toBeInTheDocument();
    expect(screen.getByText('7 days to explore styles and moods')).toBeInTheDocument();
    expect(screen.getByText('A free 15-min chat with Marjorie')).toBeInTheDocument();
    expect(screen.getByText('10% off Virtual Styling or Room Refresh')).toBeInTheDocument();
  });

  it('says "1 more look" when passRestyles is 1', async () => {
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue({ ...DEFAULT_CONFIG, passRestyles: 1 });
    renderMockCheckout();
    expect(await screen.findByText('Your first restyle preview, plus 1 more look')).toBeInTheDocument();
  });

  it('omits the extra-looks bullet when passRestyles is 0', async () => {
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue({ ...DEFAULT_CONFIG, passRestyles: 0, passDays: 10 });
    renderMockCheckout();
    expect(await screen.findByText('10 days to explore styles and moods')).toBeInTheDocument();
    expect(screen.queryByText(/more look/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Your first restyle preview/)).not.toBeInTheDocument();
  });

  it('follows non-default pass settings', async () => {
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue({
      ...DEFAULT_CONFIG, priceCents: 900, passRestyles: 3, passDays: 10, perkDiscountPct: 15,
    });
    renderMockCheckout();
    expect(await screen.findByText('$9 CAD')).toBeInTheDocument();
    expect(screen.getByText('Your first restyle preview, plus up to 3 more looks')).toBeInTheDocument();
    expect(screen.getByText('10 days to explore styles and moods')).toBeInTheDocument();
    expect(screen.getByText('15% off Virtual Styling or Room Refresh')).toBeInTheDocument();
  });
});

describe('MockCheckoutPage in French', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue(DEFAULT_CONFIG);
  });

  it('French price 5 $ and French pass summary', async () => {
    renderWithLang(<MockCheckoutPage />, 'fr', { route: '/mock-checkout?lead=l1&session=mock_l1' });
    expect(await screen.findByText(/^5 \$ CAD$/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Presque terminé' })).toBeInTheDocument();
    expect(screen.getByText(/^Votre premier aperçu transformé, plus/)).toBeInTheDocument();
    expect(screen.getByText(/jours pour explorer styles et ambiances$/)).toBeInTheDocument();
    expect(screen.getByText(/de rabais sur le stylisme virtuel/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simuler un paiement réussi' })).toBeInTheDocument();
  });

  it('French error state when the session is missing', async () => {
    renderWithLang(<MockCheckoutPage />, 'fr', { route: '/mock-checkout' });
    expect(await screen.findByText('Un problème est survenu')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Recommencer' })).toBeInTheDocument();
  });
});
