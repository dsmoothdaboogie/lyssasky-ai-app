import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FunnelProvider, useFunnelState } from './useFunnelState';
import { AboutRoomStep } from './AboutRoomStep';
import { apiSaveIntake } from '../firebase/api';
import { renderWithLang } from '../i18n/testUtils';

vi.mock('../firebase/api', () => ({
  apiSaveIntake: vi.fn().mockResolvedValue({ ok: true }),
}));

let seenKeep: string | undefined;
let presetKeep: string | undefined;
function Seed({ children }: { children: React.ReactNode }) {
  const { leadId, setLeadId, mergeAnswers } = useFunnelState();
  useEffect(() => { setLeadId('l1'); if (presetKeep) mergeAnswers({ keep: presetKeep }); }, [setLeadId, mergeAnswers]);
  return leadId === 'l1' ? <>{children}</> : null;
}
function RoomReadProbe() {
  seenKeep = useFunnelState().answers.keep;
  return <p>Room read screen</p>;
}

function renderStep() {
  return render(
    <MemoryRouter initialEntries={['/about-room']}>
      <FunnelProvider>
        <Routes>
          <Route path="/about-room" element={<Seed><AboutRoomStep /></Seed>} />
          <Route path="/room-read" element={<RoomReadProbe />} />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => { vi.mocked(apiSaveIntake).mockReset().mockResolvedValue({ ok: true }); seenKeep = undefined; presetKeep = undefined; });

describe('AboutRoomStep', () => {
  it('asks about the room, with every field optional', () => {
    renderStep();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tell Marjorie about your room');
    expect(screen.getByRole('group', { name: /biggest challenge/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/what would you like to change/i)).toHaveAttribute('maxLength', '500');
    expect(screen.getByLabelText(/anything you love and want to keep/i)).toHaveAttribute('maxLength', '500');
  });

  it('lets you pick at most two challenges', async () => {
    const user = userEvent.setup();
    renderStep();
    const dark = screen.getByRole('button', { name: 'Too dark' });
    const layout = screen.getByRole('button', { name: "Layout doesn't work" });
    const small = screen.getByRole('button', { name: 'Small space' });
    await user.click(dark);
    await user.click(layout);
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(small).toBeDisabled();
    await user.click(dark);
    expect(dark).toHaveAttribute('aria-pressed', 'false');
    expect(small).toBeEnabled();
  });

  it('saves the intake and keep text then goes to the room read', async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('button', { name: 'Too dark' }));
    await user.type(screen.getByLabelText(/what would you like to change/i), 'More light');
    await user.type(screen.getByLabelText(/anything you love and want to keep/i), 'my piano');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByText('Room read screen')).toBeInTheDocument());
    expect(apiSaveIntake).toHaveBeenCalledWith('l1', { challenges: ['dark'], change: 'More light', keep: 'my piano' });
    expect(seenKeep).toBe('my piano');
  });

  it('clears an earlier keep answer when the customer continues without one', async () => {
    presetKeep = 'old piano';
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('button', { name: 'Too dark' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByText('Room read screen')).toBeInTheDocument());
    expect(seenKeep).toBeUndefined();
  });

  it('continues without saving when nothing was entered', async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByText('Room read screen')).toBeInTheDocument());
    expect(apiSaveIntake).not.toHaveBeenCalled();
  });

  it('skips without saving', async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('button', { name: 'Too dark' }));
    await user.click(screen.getByRole('button', { name: /skip/i }));
    await waitFor(() => expect(screen.getByText('Room read screen')).toBeInTheDocument());
    expect(apiSaveIntake).not.toHaveBeenCalled();
  });

  it('shows an error and stays when saving fails', async () => {
    vi.mocked(apiSaveIntake).mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('button', { name: 'Too dark' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i);
    expect(screen.queryByText('Room read screen')).not.toBeInTheDocument();
  });

  it('renders in French and saves English challenge codes', async () => {
    const user = userEvent.setup();
    renderWithLang(<Seed><AboutRoomStep /></Seed>, 'fr', { route: '/about-room' });
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Parlez à Marjorie de votre pièce');
    await user.click(screen.getByRole('button', { name: 'Trop sombre' }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() => expect(apiSaveIntake).toHaveBeenCalledWith('l1', { challenges: ['dark'] }));
    expect(screen.queryByText(/what she notices/)).not.toBeInTheDocument();
  });
});
