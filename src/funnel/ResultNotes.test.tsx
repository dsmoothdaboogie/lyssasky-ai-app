import { render, screen } from '@testing-library/react';
import { ResultNotes } from './ResultNotes';
import { renderWithLang } from '../i18n/testUtils';

const notes = [
  { title: 'Give the rug more room', detail: 'Go up to 8×10.' },
  { title: 'Raise the light', detail: 'Add a floor lamp.' },
  { title: 'Edit the surfaces', detail: 'Group in threes.' },
];
const paint = { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'a soft warm white', role: 'main' as const };

describe('ResultNotes', () => {
  it('shows notes, this look\'s edits and its paint', () => {
    render(<ResultNotes notes={notes} edits={['Add a paper floor lamp by the sofa.', 'Repaint the walls in Shoji White.']} paint={paint} />);
    expect(screen.getByRole('heading', { name: 'What we noticed' })).toBeInTheDocument();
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

describe('ResultNotes in French', () => {
  const notesDisplay = [
    { title: 'Donnez plus d’espace au tapis', detail: 'Passez à 8×10.' },
    { title: 'Multipliez la lumière', detail: 'Ajoutez une lampe.' },
    { title: 'Allégez les surfaces', detail: 'Regroupez par trois.' },
  ];
  const edits = ['Add a paper floor lamp by the sofa.'];
  const editsDisplay = ['Ajouter une lampe sur pied en papier près du canapé.'];

  it('French screen shows French notes and changes when present', () => {
    renderWithLang(<ResultNotes notes={notes} notesDisplay={notesDisplay} edits={edits} editsDisplay={editsDisplay} paint={{ ...paint, descriptionFr: 'un blanc chaud et doux' }} />, 'fr');
    expect(screen.getByRole('heading', { name: 'Ce que nous avons remarqué' })).toBeInTheDocument();
    expect(screen.getByText('Donnez plus d’espace au tapis')).toBeInTheDocument();
    expect(screen.queryByText('Give the rug more room')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ce que nous avons changé dans ce style' })).toBeInTheDocument();
    expect(screen.getByText(editsDisplay[0])).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'La couleur de vos murs' })).toBeInTheDocument();
    expect(screen.getByText(/un blanc chaud et doux/)).toBeInTheDocument();
  });

  it('English screen shows English notes even if notesDisplay exists', () => {
    renderWithLang(<ResultNotes notes={notes} notesDisplay={notesDisplay} edits={edits} editsDisplay={editsDisplay} />, 'en');
    expect(screen.getByText('Give the rug more room')).toBeInTheDocument();
    expect(screen.getByText(edits[0])).toBeInTheDocument();
    expect(screen.queryByText(editsDisplay[0])).not.toBeInTheDocument();
  });

  it('French screen falls back to English edits for a look without editsDisplay', () => {
    renderWithLang(<ResultNotes notes={notes} edits={edits} />, 'fr');
    expect(screen.getByText('Give the rug more room')).toBeInTheDocument();
    expect(screen.getByText(edits[0])).toBeInTheDocument();
  });
});

describe('ResultNotes: what we changed, and why', () => {
  const changes = [
    { text: 'A larger 9×12 rug under the bed', why: 'A rug under the lower two-thirds of the bed anchors the room.' },
    { text: 'One large black-framed print', why: 'Art about two-thirds the width of the dresser looks intentional.' },
  ];

  it('shows each change with its reason instead of the plain list', () => {
    renderWithLang(<ResultNotes edits={['Add a rug.']} changes={changes} changesLang="en" />, 'en');
    expect(screen.getByRole('heading', { name: 'What we changed, and why' })).toBeInTheDocument();
    expect(screen.getByText('A larger 9×12 rug under the bed')).toBeInTheDocument();
    expect(screen.getByText('A rug under the lower two-thirds of the bed anchors the room.')).toBeInTheDocument();
    expect(screen.queryByText('Add a rug.')).not.toBeInTheDocument();
  });

  it('falls back to the plain list when the changes are in the other language', () => {
    renderWithLang(<ResultNotes edits={['Add a rug.']} changes={changes} changesLang="en" />, 'fr');
    expect(screen.queryByText('A larger 9×12 rug under the bed')).not.toBeInTheDocument();
    expect(screen.getByText('Add a rug.')).toBeInTheDocument();
  });

  it('has a French heading', () => {
    renderWithLang(<ResultNotes changes={[{ text: 'Un tapis plus grand', why: 'Il ancre la pièce.' }]} changesLang="fr" />, 'fr');
    expect(screen.getByRole('heading', { name: 'Ce que nous avons changé, et pourquoi' })).toBeInTheDocument();
    expect(screen.getByText('Il ancre la pièce.')).toBeInTheDocument();
  });
});
