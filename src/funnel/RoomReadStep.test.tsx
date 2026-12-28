import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FunnelProvider, useFunnelState } from './useFunnelState';
import { RoomReadStep } from './RoomReadStep';
import { apiGetRoomRead } from '../firebase/api';

vi.mock('../firebase/api', () => ({ apiGetRoomRead: vi.fn() }));

const notes = [
  { title: 'Give the rug more room', detail: 'Go up to 8×10.' },
  { title: 'Raise the light', detail: 'Add a floor lamp.' },
  { title: 'Edit the surfaces', detail: 'Group in threes.' },
];

function Seed({ children }: { children: React.ReactNode }) {
  const { leadId, setLeadId } = useFunnelState();
  useEffect(() => { setLeadId('l1'); }, [setLeadId]);
  return leadId === 'l1' ? <>{children}</> : null;
}

function renderStep(withLead = true) {
  return render(
    <MemoryRouter initialEntries={['/room-read']}>
      <FunnelProvider>
        <Routes>
          <Route path="/room-read" element={withLead ? <Seed><RoomReadStep /></Seed> : <RoomReadStep />} />
          <Route path="/questionnaire" element={<p>Questionnaire screen</p>} />
          <Route path="/upload" element={<p>Upload screen</p>} />
        </Routes>
      </FunnelProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.mocked(apiGetRoomRead).mockReset());

describe('RoomReadStep', () => {
  it('shows three notes from the room read', async () => {
    vi.mocked(apiGetRoomRead).mockResolvedValue({ roomType: 'living room', fixed: [], notes, createdAt: 1 });
    const user = userEvent.setup();
    renderStep();
    expect(screen.getByRole('status')).toHaveTextContent('Looking at your room…');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('What we notice');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Give the rug more room');
    expect(items[0]).toHaveTextContent('Go up to 8×10.');
    expect(screen.getByText(/AI notes based on Marjorie's design rules\. Marjorie hasn't reviewed them — for inspiration, not professional advice\./)).toBeInTheDocument();
    expect(apiGetRoomRead).toHaveBeenCalledWith('l1');
    await user.click(screen.getByRole('button', { name: /choose your style/i }));
    expect(screen.getByText('Questionnaire screen')).toBeInTheDocument();
    expect(apiGetRoomRead).toHaveBeenCalledTimes(1);
  });

  it('falls back gracefully when the read fails', async () => {
    vi.mocked(apiGetRoomRead).mockRejectedValueOnce(new Error('resource-exhausted'));
    const user = userEvent.setup();
    renderStep();
    expect(await screen.findByText("We couldn't read your room just now — no problem, let's choose your style.")).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(apiGetRoomRead).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /choose your style/i }));
    expect(screen.getByText('Questionnaire screen')).toBeInTheDocument();
  });

  it('sends you to upload without a lead', () => {
    renderStep(false);
    expect(screen.getByText('Upload screen')).toBeInTheDocument();
    expect(apiGetRoomRead).not.toHaveBeenCalled();
  });
});
