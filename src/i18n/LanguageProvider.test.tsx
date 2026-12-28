import { act, render, screen, waitFor } from '@testing-library/react';
import { LanguageProvider } from './LanguageProvider';
import { useLang } from './useLang';
import { fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';

vi.mock('../firebase/api', () => ({ fetchAppConfig: vi.fn() }));
const mockedConfig = vi.mocked(fetchAppConfig);

function Probe() {
  const { lang, t, setLang, frenchEnabled } = useLang();
  return (
    <div>
      <p data-testid="lang">{lang}</p>
      <p data-testid="terms">{t.layout.terms}</p>
      <p data-testid="enabled">{String(frenchEnabled)}</p>
      <button onClick={() => setLang('fr')}>fr</button>
    </div>
  );
}

function setNavigator(langs: string[]) {
  Object.defineProperty(window.navigator, 'languages', { value: langs, configurable: true });
}

describe('LanguageProvider', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear(); document.documentElement.lang = 'en';
    setNavigator(['en-US']);
    window.history.replaceState(null, '', '/');
  });

  it('with no provider useLang is English', () => {
    render(<Probe />);
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(screen.getByTestId('terms')).toHaveTextContent('Terms of Use');
  });

  it('forceLang fr gives French t and sets html lang to fr', () => {
    render(<LanguageProvider forceLang="fr"><Probe /></LanguageProvider>);
    expect(screen.getByTestId('terms')).toHaveTextContent('Conditions d’utilisation');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('setLang saves the choice to localStorage', async () => {
    mockedConfig.mockResolvedValue({ ...DEFAULT_CONFIG, featureFlags: { french: true } });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(screen.getByTestId('enabled')).toHaveTextContent('true'));
    act(() => screen.getByText('fr').click());
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
    expect(localStorage.getItem('lyssasky.lang')).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('a French browser gets French once the flag is on', async () => {
    setNavigator(['fr-CA']);
    mockedConfig.mockResolvedValue({ ...DEFAULT_CONFIG, featureFlags: { french: true } });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(screen.getByTestId('lang')).toHaveTextContent('fr'));
  });

  it('flag off hides French even when the browser is fr-CA', async () => {
    setNavigator(['fr-CA']);
    mockedConfig.mockResolvedValue({ ...DEFAULT_CONFIG, featureFlags: {} });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    await waitFor(() => expect(mockedConfig).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(screen.getByTestId('enabled')).toHaveTextContent('false');
  });

  it('?preview=fr turns French on for the session with the flag off', async () => {
    window.history.replaceState(null, '', '/?preview=fr');
    mockedConfig.mockResolvedValue({ ...DEFAULT_CONFIG, featureFlags: {} });
    render(<LanguageProvider><Probe /></LanguageProvider>);
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
    expect(sessionStorage.getItem('lyssasky.previewLang')).toBe('fr');
    await act(async () => {});
    expect(screen.getByTestId('enabled')).toHaveTextContent('true');
  });
});
