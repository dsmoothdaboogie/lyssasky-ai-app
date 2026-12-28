import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useSearchParams } from 'react-router-dom';
import { FunnelProvider } from './useFunnelState';
import { ResultStep } from './ResultStep';
import { fetchLead, getImageUrl, apiSubmitFeedback, apiRestyle, apiGetResultByToken, fetchActiveStyles } from '../firebase/api';
import { ensureAnonymousAuth } from '../firebase/client';
import type { Lead } from '../domain/types';
import { renderWithLang } from '../i18n/testUtils';

vi.mock('../firebase/api', () => ({
  fetchLead: vi.fn(),
  getImageUrl: vi.fn(),
  apiSubmitFeedback: vi.fn().mockResolvedValue({ ok: true }),
  apiRestyle: vi.fn(),
  apiGetResultByToken: vi.fn(),
  fetchActiveStyles: vi.fn().mockResolvedValue([
    { slug: 'scandi', name: 'Scandinavian', galleryImages: [], active: true, sortOrder: 0, description: '', recipe: {} },
    { slug: 'japandi', name: 'Japandi', galleryImages: [], active: true, sortOrder: 1, description: '', recipe: {} },
  ]),
  fetchAppConfig: vi.fn(async () => (await import('../config/defaultConfig')).DEFAULT_CONFIG),
}));

vi.mock('../firebase/client', () => ({
  ensureAnonymousAuth: vi.fn().mockResolvedValue('u1'),
}));

const NOW = Date.UTC(2026, 9, 21, 16);
function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: 'l1', ownerUid: 'u1', leadToken: 'tok', status: 'generated',
    originalPhotoPath: 'leads/u1/original.jpg',
    generatedImagePaths: ['leads/u1/generated/1.png'],
    looks: [{ imagePath: 'leads/u1/generated/1.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1 }],
    pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.UTC(2026, 9, 28, 16) },
    perk: { code: 'ROOM-7KX2', discountPct: 10, validUntil: Date.UTC(2026, 10, 20, 16) },
    costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    ...overrides,
  };
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW); });
afterEach(() => vi.useRealTimers());

function BookProbe() {
  const [params] = useSearchParams();
  return <div>book-screen:{params.get('lead')}</div>;
}

function renderResultStep(initialEntry = '/result?lead=l1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <FunnelProvider>
        <Routes>
          <Route path="/result" element={<ResultStep />} />
          <Route path="/book" element={<BookProbe />} />
          <Route path="/" element={<div>Home</div>} />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>
  );
}

describe('ResultStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ensureAnonymousAuth).mockResolvedValue('u1');
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    vi.mocked(getImageUrl).mockImplementation(async (path: string) => `https://example.test/${path}`);
    vi.mocked(apiSubmitFeedback).mockResolvedValue({ ok: true });
  });

  it('resolves and renders the newest generated image', async () => {
    renderResultStep();

    await waitFor(() => expect(ensureAnonymousAuth).toHaveBeenCalled());
    await waitFor(() => expect(fetchLead).toHaveBeenCalledWith('l1'));

    const img = await screen.findByAltText(/your new room|generated|after/i);
    expect(img).toHaveAttribute('src', 'https://example.test/leads/u1/generated/1.png');
  });

  it('selecting a rating and submitting calls apiSubmitFeedback and navigates to /book', async () => {
    const user = userEvent.setup();
    renderResultStep();

    await screen.findByAltText(/your new room|generated|after/i);

    await user.click(screen.getByRole('button', { name: '4' }));
    await user.type(screen.getByLabelText(/what would you change/i), 'A bit more color please');
    await user.click(screen.getByRole('button', { name: /continue|submit/i }));

    await waitFor(() => expect(apiSubmitFeedback).toHaveBeenCalledWith('l1', 4, 'A bit more color please'));
    expect(await screen.findByText('book-screen:l1')).toBeInTheDocument();
  });

  it('disables submit until a rating is chosen', async () => {
    renderResultStep();
    await screen.findByAltText(/your new room|generated|after/i);

    expect(screen.getByRole('button', { name: /continue|submit/i })).toBeDisabled();
  });

  it('shows the current look label, pass status, and the Marjorie card', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    renderResultStep();
    expect(await screen.findByText('Scandinavian · Warm & cozy')).toBeInTheDocument();
    expect(screen.getByText('4 restyles left · ends Oct 28')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book your free 15-min chat/ })).toHaveAttribute('href', '/book?lead=l1');
    expect(screen.getByText(/ROOM-7KX2/)).toBeInTheDocument();
    expect(screen.getByText(/10% off Virtual Styling \(from \$250\) or Room Refresh \(from \$650\)/)).toBeInTheDocument();
  });

  it('uses the singular when one restyle is left', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      pass: { restylesTotal: 5, restylesUsed: 4, expiresAt: Date.UTC(2026, 9, 28, 16) },
    }));
    renderResultStep();
    expect(await screen.findByText('1 restyle left · ends Oct 28')).toBeInTheDocument();
  });

  it('restyles inline and shows the new look as current', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const after = makeLead({
      generatedImagePaths: ['leads/u1/generated/1.png', 'leads/u1/generated/2.png'],
      looks: [
        { imagePath: 'leads/u1/generated/1.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1 },
        { imagePath: 'leads/u1/generated/2.png', styleSlug: 'japandi', colorMood: 'light_airy', createdAt: 2 },
      ],
      pass: { restylesTotal: 5, restylesUsed: 2, expiresAt: Date.UTC(2026, 9, 28, 16) },
    });
    vi.mocked(fetchLead).mockResolvedValueOnce(makeLead()).mockResolvedValueOnce(after);
    vi.mocked(getImageUrl).mockImplementation(async (p) => `https://img/${p}`);
    let resolve!: (v: { imagePath: string; restylesLeft: number }) => void;
    vi.mocked(apiRestyle).mockReturnValue(new Promise((r) => { resolve = r; }));
    renderResultStep();

    await user.click(await screen.findByRole('button', { name: 'Try another look' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Light & airy' }));
    await user.click(screen.getByRole('button', { name: 'Restyle' }));

    expect(screen.getByRole('status')).toHaveTextContent('Styling your new look…');
    expect(apiRestyle).toHaveBeenCalledWith('l1', 'japandi', 'light_airy');
    resolve({ imagePath: 'leads/u1/generated/2.png', restylesLeft: 3 });

    expect(await screen.findByText('Japandi · Light & airy')).toBeInTheDocument();
    expect(screen.getByText('3 restyles left · ends Oct 28')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Look \d/ })).toHaveLength(2);
  });

  it('switches the current look from the strip', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      generatedImagePaths: ['a', 'b'],
      looks: [
        { imagePath: 'a', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1 },
        { imagePath: 'b', styleSlug: 'japandi', colorMood: 'light_airy', createdAt: 2 },
      ],
    }));
    vi.mocked(getImageUrl).mockImplementation(async (p) => `https://img/${p}`);
    renderResultStep();
    expect(await screen.findByText('Japandi · Light & airy')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Look 1: Scandinavian · Warm & cozy' }));
    expect(screen.getByText('Scandinavian · Warm & cozy')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Look 1: Scandinavian · Warm & cozy' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the callable error inline and keeps the picker open', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    vi.mocked(apiRestyle).mockRejectedValue(Object.assign(new Error("We couldn't create that look — your restyle wasn't used. Please try again."), { code: 'functions/internal', details: { reason: 'generation_failed' } }));
    renderResultStep();
    await user.click(await screen.findByRole('button', { name: 'Try another look' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Warm & cozy' }));
    await user.click(screen.getByRole('button', { name: 'Restyle' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("your restyle wasn't used");
    expect(screen.getByRole('button', { name: 'Restyle' })).toBeInTheDocument();
  });

  it('hides raw SDK error codes behind the generic message', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    vi.mocked(apiRestyle).mockRejectedValue(Object.assign(new Error('deadline-exceeded'), { code: 'functions/deadline-exceeded' }));
    renderResultStep();
    await user.click(await screen.findByRole('button', { name: 'Try another look' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Warm & cozy' }));
    await user.click(screen.getByRole('button', { name: 'Restyle' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong on our end');
    expect(alert).not.toHaveTextContent('deadline-exceeded');
  });

  it('after a failed restyle, shows a look that actually landed', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const after = makeLead({
      generatedImagePaths: ['a', 'b'],
      looks: [
        { imagePath: 'a', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1 },
        { imagePath: 'b', styleSlug: 'japandi', colorMood: 'light_airy', createdAt: 2 },
      ],
      pass: { restylesTotal: 5, restylesUsed: 2, expiresAt: Date.UTC(2026, 9, 28, 16) },
    });
    vi.mocked(fetchLead).mockResolvedValueOnce(makeLead()).mockResolvedValueOnce(after);
    vi.mocked(getImageUrl).mockImplementation(async (p) => `https://img/${p}`);
    vi.mocked(apiRestyle).mockRejectedValue(Object.assign(new Error('deadline-exceeded'), { code: 'functions/deadline-exceeded' }));
    renderResultStep();
    await user.click(await screen.findByRole('button', { name: 'Try another look' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Light & airy' }));
    await user.click(screen.getByRole('button', { name: 'Restyle' }));
    expect(await screen.findByText('Japandi · Light & airy')).toBeInTheDocument();
    expect(screen.getByText('3 restyles left · ends Oct 28')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it.each([
    ['exhausted', { pass: { restylesTotal: 5, restylesUsed: 5, expiresAt: Date.UTC(2026, 9, 28) } }],
    ['expired', { pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.UTC(2026, 9, 21, 15) } }],
  ])('a %s pass routes to Marjorie instead of restyling', async (_label, overrides) => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead(overrides as Partial<Lead>));
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    renderResultStep();
    expect(await screen.findByText(/You've explored 1 look — next step: talk them through with Marjorie/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try another look' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a new Room Pass' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Book your free 15-min chat/ })).toBeInTheDocument();
  });

  it('an exhausted but unexpired pass says no restyles left with the end date', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      pass: { restylesTotal: 5, restylesUsed: 5, expiresAt: Date.UTC(2026, 9, 28, 16) },
    }));
    renderResultStep();
    expect(await screen.findByText('No restyles left · ends Oct 28')).toBeInTheDocument();
    expect(screen.queryByText('Room Pass ended')).not.toBeInTheDocument();
  });

  it('an expired pass says the Room Pass ended', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.UTC(2026, 9, 21, 15) },
    }));
    renderResultStep();
    expect(await screen.findByText('Room Pass ended')).toBeInTheDocument();
  });

  it('asks for a rating only once (not after rating)', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({ status: 'rated' }));
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    renderResultStep();
    await screen.findByText('Scandinavian · Warm & cozy');
    expect(screen.queryByRole('group', { name: 'How close is this to your vision?' })).not.toBeInTheDocument();
  });

  const tokenResult = (overrides: Record<string, unknown> = {}) => ({
    status: 'generated' as const, imageUrls: ['https://img/a', 'https://img/b'],
    looks: [
      { url: 'https://img/a', styleSlug: 'scandi', colorMood: 'warm_cozy' },
      { url: 'https://img/b', styleSlug: 'japandi', colorMood: 'light_airy' },
    ],
    pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.UTC(2026, 9, 28, 16) },
    perk: { code: 'ROOM-7KX2', discountPct: 10, validUntil: Date.UTC(2026, 10, 20) },
    roomRead: null, challenges: [] as string[],
    ...overrides,
  });

  it('token-authorized mode loads via apiGetResultByToken and shows full controls', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue(tokenResult());
    renderResultStep('/result?lead=l1&token=tok');
    expect(await screen.findByText('Japandi · Light & airy')).toBeInTheDocument();
    expect(apiGetResultByToken).toHaveBeenCalledWith('l1', 'tok');
    expect(getImageUrl).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button', { name: /^Look \d/ })).toHaveLength(2);
    expect(screen.getByText(/ROOM-7KX2/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try another look' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'How close is this to your vision?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book your free 15-min chat/ })).toHaveAttribute('href', '/book?lead=l1&token=tok');
    expect(screen.queryByText(/device you started on/)).not.toBeInTheDocument();
  });

  it('encodes lead and token in the booking link', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue(tokenResult());
    renderResultStep('/result?lead=l1&token=a%2Bb%26c%3Dd');
    const link = await screen.findByRole('link', { name: /Book your free 15-min chat/ });
    expect(link).toHaveAttribute('href', '/book?lead=l1&token=a%2Bb%26c%3Dd');
  });

  it('token-authorized restyle passes the token and refreshes via apiGetResultByToken', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken)
      .mockResolvedValueOnce(tokenResult({
        looks: [{ url: 'https://img/a', styleSlug: 'scandi', colorMood: 'warm_cozy' }], imageUrls: ['https://img/a'],
      }))
      .mockResolvedValueOnce(tokenResult({
        pass: { restylesTotal: 5, restylesUsed: 2, expiresAt: Date.UTC(2026, 9, 28, 16) },
      }));
    vi.mocked(apiRestyle).mockResolvedValue({ imagePath: 'p', restylesLeft: 3 });
    renderResultStep('/result?lead=l1&token=tok');

    await user.click(await screen.findByRole('button', { name: 'Try another look' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Light & airy' }));
    await user.click(screen.getByRole('button', { name: 'Restyle' }));

    expect(apiRestyle).toHaveBeenCalledWith('l1', 'japandi', 'light_airy', 'tok');
    expect(await screen.findByText('Japandi · Light & airy')).toBeInTheDocument();
    expect(screen.getByText('3 restyles left · ends Oct 28')).toBeInTheDocument();
    expect(apiGetResultByToken).toHaveBeenCalledTimes(2);
    expect(fetchLead).toHaveBeenCalledTimes(1); // only the initial owned attempt
  });

  it('token-authorized rating passes the token and navigates to /book with it', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue(tokenResult());
    renderResultStep('/result?lead=l1&token=tok');
    await user.click(await screen.findByRole('button', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(apiSubmitFeedback).toHaveBeenCalledWith('l1', 4, '', 'tok'));
    expect(await screen.findByText('book-screen:l1')).toBeInTheDocument();
  });

  it('token-authorized booked lead shows the booked note, not the chat CTA or rating', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue(tokenResult({ status: 'booked' }));
    renderResultStep('/result?lead=l1&token=tok');
    expect(await screen.findByText(/You're booked/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Book your free 15-min chat/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'How close is this to your vision?' })).not.toBeInTheDocument();
  });

  it('token mode with no looks falls back to imageUrls', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue({
      status: 'generated', imageUrls: ['http://x/img.png'], looks: [], pass: null, perk: null, roomRead: null, challenges: [],
    });
    renderResultStep('/result?lead=l1&token=t1');
    const img = await screen.findByAltText(/your new room|generated|after/i);
    expect(img).toHaveAttribute('src', 'http://x/img.png');
  });

  it('token mode on the owner device renders the full owned view', async () => {
    renderResultStep('/result?lead=l1&token=tok');
    expect(await screen.findByRole('button', { name: 'Try another look' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book your free 15-min chat/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book your free 15-min chat/ })).toHaveAttribute('href', '/book?lead=l1');
    expect(apiGetResultByToken).not.toHaveBeenCalled();
  });

  it('a booked lead sees a booked note instead of the chat CTA', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({ status: 'booked' }));
    renderResultStep();
    expect(await screen.findByText(/You're booked — Marjorie will have your looks ready/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Book your free 15-min chat/ })).not.toBeInTheDocument();
    expect(screen.getByText(/ROOM-7KX2/)).toBeInTheDocument();
  });

  it('scrolls the current look into view after a successful restyle', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      vi.mocked(apiRestyle).mockResolvedValue({ imagePath: 'leads/u1/generated/1.png', restylesLeft: 3 });
      renderResultStep();
      await user.click(await screen.findByRole('button', { name: 'Try another look' }));
      await user.click(await screen.findByRole('button', { name: /Japandi/ }));
      await user.click(screen.getByRole('button', { name: 'Light & airy' }));
      await user.click(screen.getByRole('button', { name: 'Restyle' }));
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' }));
    } finally {
      delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  it('shows notes, this look\'s edits and its paint, following the current look', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      roomRead: { roomType: 'living room', fixed: [], notes: [{ title: 'Give the rug more room', detail: 'Go 8×10.' }, { title: 'B', detail: 'b' }, { title: 'C', detail: 'c' }], createdAt: 1 },
      generatedImagePaths: ['leads/u1/generated/1.png', 'leads/u1/generated/2.png'],
      looks: [
        { imagePath: 'leads/u1/generated/1.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1, edits: ['First look edit.'], paint: null },
        { imagePath: 'leads/u1/generated/2.png', styleSlug: 'japandi', colorMood: 'warm_cozy', createdAt: 2, edits: ['Second look edit.'],
          paint: { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft', role: 'main' } },
      ],
    }));
    renderResultStep();
    expect(await screen.findByText('Give the rug more room')).toBeInTheDocument();
    expect(screen.getByText('Second look edit.')).toBeInTheDocument();
    expect(screen.getByText('Sherwin-Williams Shoji White SW 7042')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Look 1/ }));
    expect(screen.getByText('First look edit.')).toBeInTheDocument();
    expect(screen.queryByText('Second look edit.')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Your wall colour' })).not.toBeInTheDocument();
  });

  it("names the customer's challenge in the booking card", async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({ intake: { challenges: ['dark', 'layout'] } }));
    renderResultStep();
    expect(await screen.findByText("You said “Too dark” is your biggest challenge. That's exactly what Marjorie sorts out in a free 15-minute chat.")).toBeInTheDocument();
  });

  it('renders a legacy look without notes, edits or paint', async () => {
    renderResultStep();
    await screen.findByAltText(/your new room|generated|after/i);
    expect(screen.queryByRole('heading', { name: 'What we noticed' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'What we changed in this look' })).not.toBeInTheDocument();
    expect(screen.queryByText(/biggest challenge/)).not.toBeInTheDocument();
  });

  it('token mode shows the room read and challenge from the token result', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue({
      status: 'generated', imageUrls: ['https://img/1'],
      looks: [{ url: 'https://img/1', styleSlug: 'scandi', colorMood: 'warm_cozy', edits: ['Token edit.'], paint: null }],
      pass: null, perk: null,
      roomRead: { roomType: 'room', fixed: [], notes: [{ title: 'Token note', detail: 'd' }, { title: 'B', detail: 'b' }, { title: 'C', detail: 'c' }], createdAt: 1 },
      challenges: ['small'],
    });
    renderResultStep('/result?lead=l1&token=tok');
    expect(await screen.findByText('Token note')).toBeInTheDocument();
    expect(screen.getByText('Token edit.')).toBeInTheDocument();
  });

  it('labels the look as an AI concept for inspiration only', async () => {
    renderResultStep();
    await screen.findByAltText(/your new room|generated|after/i);
    expect(screen.getByText(/AI concept for inspiration — not a design plan\. Products shown may not exist, and colours are approximate\./)).toBeInTheDocument();
  });

  it('legacy lead without a pass shows no pass UI', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({ pass: undefined, perk: undefined, looks: undefined }));
    vi.mocked(getImageUrl).mockResolvedValue('https://img/1');
    renderResultStep();
    await screen.findByRole('heading', { name: 'Your new room, reimagined' });
    expect(screen.queryByText(/restyles left/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try another look' })).not.toBeInTheDocument();
    expect(screen.queryByText(/ROOM-/)).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'How close is this to your vision?' })).toBeInTheDocument();
  });

  it('compares before and after with the slider when the original photo is available', async () => {
    renderResultStep();
    expect(await screen.findByRole('slider', { name: 'Compare before and after' })).toBeInTheDocument();
    expect(screen.getByAltText('Your room before')).toHaveAttribute('src', 'https://example.test/leads/u1/original.jpg');
    expect(screen.getByAltText('Your new room, after')).toHaveAttribute('src', 'https://example.test/leads/u1/generated/1.png');
  });

  it('shows the plain restyled image without a slider when there is no before photo', async () => {
    vi.mocked(fetchLead).mockRejectedValue(new Error('permission-denied'));
    vi.mocked(apiGetResultByToken).mockResolvedValue({
      status: 'generated', imageUrls: [], pass: null, perk: null, roomRead: null, challenges: [],
      looks: [{ url: 'https://img/t1', styleSlug: 'japandi', colorMood: 'light_airy' }],
    });
    renderResultStep('/result?lead=l1&token=tok');
    expect(await screen.findByAltText('Your new room')).toHaveAttribute('src', 'https://img/t1');
    expect(screen.queryByRole('slider')).toBeNull();
  });
});

describe('ResultStep in French', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ensureAnonymousAuth).mockResolvedValue('u1');
    vi.mocked(getImageUrl).mockImplementation(async (path: string) => `https://example.test/${path}`);
  });
  const renderFr = () => renderWithLang(<ResultStep />, 'fr', { route: '/result?lead=l1' });

  it('result page in French', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({ intake: { challenges: ['dark'] } }));
    renderFr();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Votre pièce, réinventée');
    expect(screen.getByText(/^Concept IA à titre d’inspiration/)).toBeInTheDocument();
    expect(screen.getByText(/4 transformations restantes · se termine le 28 oct/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Essayer un autre style' })).toBeInTheDocument();
    expect(screen.getByText(/Votre plus grand défi, c’est « Trop sombre »/)).toBeInTheDocument();
    expect(screen.getByText(/10 % de rabais sur le stylisme virtuel \(à partir de 250 \$\)/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^À quel point est-ce proche de votre vision\s\?$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeInTheDocument();
  });

  it('labels looks with French style and mood names', async () => {
    vi.mocked(fetchActiveStyles).mockResolvedValueOnce([
      { slug: 'scandi', name: 'Scandinavian', nameFr: 'Scandinave', galleryImages: [], active: true, sortOrder: 0, description: '', recipe: {} } as never,
    ]);
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    renderFr();
    expect(await screen.findByText('Scandinave · Chaleureuse et douillette')).toBeInTheDocument();
  });

  it('shows French notes and changes from the lead', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      roomRead: { roomType: 'living room', fixed: [], notes: [{ title: 'Give the rug more room', detail: 'x' }], notesDisplay: [{ title: 'Donnez plus d’espace au tapis', detail: 'y' }], createdAt: 1 },
      looks: [{ imagePath: 'leads/u1/generated/1.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1, edits: ['Add a lamp.'], editsDisplay: ['Ajouter une lampe.'] }],
    }));
    renderFr();
    expect(await screen.findByText('Donnez plus d’espace au tapis')).toBeInTheDocument();
    expect(screen.getByText('Ajouter une lampe.')).toBeInTheDocument();
  });

  it('shows the changes with reasons from the lead', async () => {
    vi.mocked(fetchLead).mockResolvedValue(makeLead({
      looks: [{ imagePath: 'leads/u1/generated/1.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1, edits: ['Add a lamp.'], changes: [{ text: 'Une lampe sur pied', why: 'La lumière réchauffe la soirée.' }], changesLang: 'fr' }],
    }));
    renderFr();
    expect(await screen.findByText('Une lampe sur pied')).toBeInTheDocument();
    expect(screen.getByText('La lumière réchauffe la soirée.')).toBeInTheDocument();
  });

  it('restyle error shows the French message for pass_ended', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(fetchLead).mockResolvedValue(makeLead());
    vi.mocked(apiRestyle).mockRejectedValue(Object.assign(new Error('Your Room Pass has ended'), { code: 'functions/failed-precondition', details: { reason: 'pass_ended' } }));
    renderFr();
    await user.click(await screen.findByRole('button', { name: 'Essayer un autre style' }));
    await user.click(await screen.findByRole('button', { name: /Japandi/ }));
    await user.click(screen.getByRole('button', { name: 'Chaleureuse et douillette' }));
    await user.click(screen.getByRole('button', { name: 'Transformer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Votre Passe Pièce est terminée');
  });
});
