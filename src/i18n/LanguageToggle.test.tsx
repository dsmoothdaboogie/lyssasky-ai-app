import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { FunnelProvider, useFunnelState } from '../funnel/useFunnelState';
import { LanguageProvider } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';
import { useLang } from './useLang';
import { apiSetLeadLang, fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';

vi.mock('../firebase/api', () => ({ fetchAppConfig: vi.fn(), apiSetLeadLang: vi.fn().mockResolvedValue({ ok: true }) }));
const mockedConfig = vi.mocked(fetchAppConfig);

function Seed({ leadId }: { leadId?: string }) {
  const { setLeadId, mergeAnswers } = useFunnelState();
  useEffect(() => { if (leadId) { setLeadId(leadId); mergeAnswers({ styleSlug: 'japandi' }); } }, [leadId, setLeadId, mergeAnswers]);
  return null;
}
function Show() {
  const { leadId, answers } = useFunnelState();
  const { t } = useLang();
  return <p data-testid="state">{`${leadId}|${answers.styleSlug}|${t.layout.terms}`}</p>;
}

function renderToggle(opts: { flag?: boolean; route?: string; leadId?: string } = {}) {
  mockedConfig.mockResolvedValue({ ...DEFAULT_CONFIG, featureFlags: opts.flag === false ? {} : { french: true } });
  return render(
    <MemoryRouter initialEntries={[opts.route ?? '/questionnaire']}>
      <FunnelProvider>
        <LanguageProvider>
          <Seed leadId={opts.leadId} />
          <LanguageToggle />
          <Show />
        </LanguageProvider>
      </FunnelProvider>
    </MemoryRouter>,
  );
}

describe('LanguageToggle', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear(); vi.mocked(apiSetLeadLang).mockClear();
    Object.defineProperty(window.navigator, 'languages', { value: ['en-US'], configurable: true });
    window.history.replaceState(null, '', '/');
  });

  it('is hidden when French is off', async () => {
    renderToggle({ flag: false });
    await act(async () => {});
    expect(screen.queryByRole('group', { name: 'Language' })).not.toBeInTheDocument();
  });

  it('switching to FR updates the text and html lang without leaving the page', async () => {
    const user = userEvent.setup();
    renderToggle();
    await user.click(await screen.findByRole('button', { name: 'FR' }));
    expect(screen.getByTestId('state')).toHaveTextContent('Conditions d’utilisation');
    expect(document.documentElement.lang).toBe('fr');
    expect(screen.getByRole('button', { name: 'FR' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Langue' })).toBeInTheDocument();
  });

  it('switching keeps the funnel state', async () => {
    const user = userEvent.setup();
    renderToggle({ leadId: 'l1' });
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('l1|japandi'));
    await user.click(await screen.findByRole('button', { name: 'FR' }));
    expect(screen.getByTestId('state')).toHaveTextContent('l1|japandi|');
  });

  it('switching with a lead updates the lead language', async () => {
    const user = userEvent.setup();
    renderToggle({ leadId: 'l1' });
    await user.click(await screen.findByRole('button', { name: 'FR' }));
    await waitFor(() => expect(apiSetLeadLang).toHaveBeenCalledWith('l1', 'fr', undefined));
  });

  it('on an emailed link, switching passes the token', async () => {
    const user = userEvent.setup();
    renderToggle({ route: '/result?lead=l9&token=tok' });
    await user.click(await screen.findByRole('button', { name: 'FR' }));
    await waitFor(() => expect(apiSetLeadLang).toHaveBeenCalledWith('l9', 'fr', 'tok'));
  });

  it('a ?lang= link with a known lead updates the lead once', async () => {
    window.history.replaceState(null, '', '/result?lead=l9&token=tok&lang=fr');
    renderToggle({ route: '/result?lead=l9&token=tok&lang=fr' });
    await waitFor(() => expect(apiSetLeadLang).toHaveBeenCalledWith('l9', 'fr', 'tok'));
    expect(apiSetLeadLang).toHaveBeenCalledTimes(1);
  });

  it('without a lead, switching does not call the server', async () => {
    const user = userEvent.setup();
    renderToggle();
    await user.click(await screen.findByRole('button', { name: 'FR' }));
    expect(apiSetLeadLang).not.toHaveBeenCalled();
  });
});
