import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FunnelProvider } from './useFunnelState';
import { QuestionnaireStep } from './QuestionnaireStep';
import { fetchAppConfig, fetchActiveStyles } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import type { Style } from '../domain/types';
import { renderWithLang } from '../i18n/testUtils';

const FAKE_STYLES: Style[] = [
  {
    slug: 'scandinavian',
    name: 'Scandinavian',
    description: 'Light woods, soft neutrals, cozy minimalism.',
    galleryImages: ['https://example.com/scandi.jpg'],
    recipe: {
      description: '', materials: '', palette: '', furniture: '', avoid: '',
    },
    sortOrder: 1,
    active: true,
  },
  {
    slug: 'japandi',
    name: 'Japandi',
    description: 'Japanese minimalism meets Scandinavian warmth.',
    galleryImages: ['https://example.com/japandi.jpg'],
    recipe: {
      description: '', materials: '', palette: '', furniture: '', avoid: '',
    },
    sortOrder: 2,
    active: true,
    paint: [{ brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft white', role: 'main' }],
  },
];

vi.mock('../firebase/api', () => ({
  fetchAppConfig: vi.fn(),
  fetchActiveStyles: vi.fn(),
}));

function renderQuestionnaire() {
  return render(
    <MemoryRouter initialEntries={['/questionnaire']}>
      <FunnelProvider>
        <Routes>
          <Route path="/questionnaire" element={<QuestionnaireStep />} />
          <Route path="/email" element={<p>Email screen</p>} />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>
  );
}

describe('QuestionnaireStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue(DEFAULT_CONFIG);
    (fetchActiveStyles as ReturnType<typeof vi.fn>).mockResolvedValue(FAKE_STYLES);
  });

  it('renders every question prompt except the keep question', async () => {
    renderQuestionnaire();

    for (const q of DEFAULT_CONFIG.questionnaire.filter((q) => q.id !== 'keep')) {
      expect(await screen.findByText(q.prompt)).toBeInTheDocument();
    }
  });

  it('hides the keep question (asked on the about-your-room step instead)', async () => {
    renderQuestionnaire();
    await screen.findByText('Scandinavian');
    const keep = DEFAULT_CONFIG.questionnaire.find((q) => q.id === 'keep')!;
    expect(screen.queryByText(keep.prompt)).not.toBeInTheDocument();
  });

  it('keeps an explicit "keep my wall colour" when the customer switches styles', async () => {
    (fetchActiveStyles as ReturnType<typeof vi.fn>).mockResolvedValue(FAKE_STYLES.map((s) => ({ ...s, paint: [
      { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft white', role: 'main' },
    ] })));
    const user = userEvent.setup();
    renderQuestionnaire();
    await screen.findByText('Scandinavian');
    await user.click(screen.getByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('radio', { name: 'Keep my wall colour' }));
    await user.click(screen.getByRole('button', { name: /^Scandinavian/ }));
    expect(screen.getByRole('radio', { name: 'Keep my wall colour' })).toBeChecked();
  });

  it('switches back to the style paint after a style without paint chose keep for you', async () => {
    const user = userEvent.setup();
    renderQuestionnaire();
    await screen.findByText('Scandinavian');
    await user.click(screen.getByRole('button', { name: /^Scandinavian/ })); // no paint: keep
    await user.click(screen.getByRole('button', { name: /Japandi/ }));
    expect(screen.getByRole('radio', { name: /Japandi paint/ })).toBeChecked();
  });

  it('defaults walls to the style paint and shows the walls choice once a style is picked', async () => {
    const user = userEvent.setup();
    renderQuestionnaire();
    await screen.findByText('Scandinavian');
    expect(screen.queryByRole('group', { name: 'Your walls' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Japandi/ }));
    expect(screen.getByRole('group', { name: 'Your walls' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Japandi paint/ })).toBeChecked();
  });

  it('populates the style gallery from the fetched styles', async () => {
    renderQuestionnaire();

    expect(await screen.findByText('Scandinavian')).toBeInTheDocument();
    expect(screen.getByText('Japandi')).toBeInTheDocument();
    expect(screen.getByText(/Light woods, soft neutrals/)).toBeInTheDocument();
  });

  it('blocks Continue until all required questions are answered, then enables it', async () => {
    const user = userEvent.setup();
    renderQuestionnaire();

    await screen.findByText('Scandinavian');

    const continueBtn = screen.getByRole('button', { name: /continue/i });
    expect(continueBtn).toBeDisabled();

    await user.click(screen.getByText('Living room'));
    expect(continueBtn).toBeDisabled();

    await user.click(screen.getByText('Scandinavian'));
    expect(continueBtn).toBeDisabled();

    await user.click(screen.getByText('Warm & cozy'));
    expect(continueBtn).toBeDisabled();

    await user.click(screen.getByText('$1,000 – $5,000'));
    expect(continueBtn).toBeDisabled();

    await user.click(screen.getByText('Within 3 months'));

    await waitFor(() => expect(continueBtn).not.toBeDisabled());

    // "keep" is optional and should not block Continue.
    await user.click(continueBtn);
    await waitFor(() => expect(screen.getByText('Email screen')).toBeInTheDocument());
  });
});

describe('QuestionnaireStep in French', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue(DEFAULT_CONFIG);
    (fetchActiveStyles as ReturnType<typeof vi.fn>).mockResolvedValue(FAKE_STYLES.map((s) =>
      s.slug === 'japandi' ? { ...s, nameFr: 'Japandi (FR)', descriptionFr: 'Le minimalisme japonais rencontre la chaleur scandinave.' } : s,
    ));
  });

  it('renders prompts, options and style names in French', async () => {
    renderWithLang(<QuestionnaireStep />, 'fr', { route: '/questionnaire' });
    expect(await screen.findByRole('heading', { name: 'Quelle pièce allons-nous transformer\u00a0?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Parlez-nous de votre espace');
    expect(screen.getByRole('button', { name: 'Salon' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Choisissez le style qui vous ressemble' })).toBeInTheDocument();
    expect(screen.getByText('Japandi (FR)')).toBeInTheDocument();
    expect(screen.getByText('Le minimalisme japonais rencontre la chaleur scandinave.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeInTheDocument();
  });

  it('an option without labelFr shows its English label in French mode', async () => {
    const config = structuredClone(DEFAULT_CONFIG);
    const room = config.questionnaire.find((q) => q.id === 'roomType')!;
    delete room.options![0].labelFr;
    (fetchAppConfig as ReturnType<typeof vi.fn>).mockResolvedValue(config);
    renderWithLang(<QuestionnaireStep />, 'fr', { route: '/questionnaire' });
    expect(await screen.findByRole('button', { name: 'Living room' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Chambre' })).toBeInTheDocument();
  });

  it('a style without nameFr shows its English name', async () => {
    renderWithLang(<QuestionnaireStep />, 'fr', { route: '/questionnaire' });
    expect(await screen.findByText('Scandinavian')).toBeInTheDocument();
    expect(screen.getByText('Light woods, soft neutrals, cozy minimalism.')).toBeInTheDocument();
  });
});
