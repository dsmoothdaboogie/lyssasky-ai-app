import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { FunnelProvider } from '../funnel/useFunnelState';
import { LanguageProvider } from './LanguageProvider';
import type { Lang } from './lang';

/** Renders a funnel screen in a fixed language, inside the router and funnel state. */
export function renderWithLang(ui: ReactElement, lang: Lang, opts: { route?: string } = {}) {
  return render(
    <MemoryRouter initialEntries={[opts.route ?? '/']}>
      <FunnelProvider>
        <LanguageProvider forceLang={lang}>{ui}</LanguageProvider>
      </FunnelProvider>
    </MemoryRouter>,
  );
}
