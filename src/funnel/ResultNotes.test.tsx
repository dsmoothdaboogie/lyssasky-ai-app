import { render, screen } from '@testing-library/react';
import { ResultNotes } from './ResultNotes';

const notes = [
  { title: 'Give the rug more room', detail: 'Go up to 8×10.' },
  { title: 'Raise the light', detail: 'Add a floor lamp.' },
  { title: 'Edit the surfaces', detail: 'Group in threes.' },
];
const paint = { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'a soft warm white', role: 'main' as const };

describe('ResultNotes', () => {
  it('shows notes, this look\'s edits and its paint', () => {
    render(<ResultNotes notes={notes} edits={['Add a paper floor lamp by the sofa.', 'Repaint the walls in Shoji White.']} paint={paint} />);
    expect(screen.getByRole('heading', { name: 'What Marjorie noticed' })).toBeInTheDocument();
    expect(screen.getByText('Give the rug more room')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'What we changed in this look' })).toBeInTheDocument();
    expect(screen.getByText('Add a paper floor lamp by the sofa.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your wall colour' })).toBeInTheDocument();
    expect(screen.getByText('Sherwin-Williams Shoji White SW 7042')).toBeInTheDocument();
    expect(screen.getByText('Close to the colour shown — screens and lighting vary.')).toBeInTheDocument();
    expect(screen.getByTestId('paint-swatch')).toHaveStyle({ background: '#E6DFCF' });
  });

  it('renders nothing for a legacy look without notes, edits or paint', () => {
    const { container } = render(<ResultNotes />);
    expect(container).toBeEmptyDOMElement();
  });
});
