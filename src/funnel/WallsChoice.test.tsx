import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WallsChoice } from './WallsChoice';
import type { PaintColour } from '../domain/types';
import { renderWithLang } from '../i18n/testUtils';

const paint: PaintColour[] = [
  { brand: 'Portola Paints', name: 'Figueroa (Roman Clay)', code: '', hex: '#D8CDBB', description: 'warm clay', role: 'main' },
  { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft white', role: 'alt' },
  { brand: 'Sherwin-Williams', name: 'Urbane Bronze', code: 'SW 7048', hex: '#54504A', description: 'bronze', role: 'accent' },
];
const style = { name: 'Japandi', paint };

describe('WallsChoice', () => {
  it("shows the chosen style's paint swatches", () => {
    render(<WallsChoice style={style} walls="style" onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Your walls' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Japandi paint/ })).toBeChecked();
    expect(screen.getByText('Sherwin-Williams Shoji White SW 7042')).toBeInTheDocument();
    expect(screen.getByText('Portola Paints Figueroa (Roman Clay)')).toBeInTheDocument();
    expect(screen.getByText(/ships from the US/i)).toBeInTheDocument();
    expect(screen.getByTestId('swatch-Shoji White')).toHaveStyle({ background: '#E6DFCF' });
  });

  it('keeps or takes a custom colour', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<WallsChoice style={style} walls="style" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: 'Keep my wall colour' }));
    expect(onChange).toHaveBeenLastCalledWith('keep');
    await user.click(screen.getByRole('radio', { name: 'I have a colour in mind' }));
    expect(onChange).toHaveBeenLastCalledWith('custom', '');
    rerender(<WallsChoice style={style} walls="custom" wallColour="" onChange={onChange} />);
    const input = screen.getByLabelText('Your wall colour');
    expect(input).toHaveAttribute('maxLength', '80');
    await user.type(input, 'S');
    expect(onChange).toHaveBeenLastCalledWith('custom', 'S');
  });

  it('offers only keep and custom when the style has no paint', () => {
    render(<WallsChoice style={{ name: 'Boho' }} walls="keep" onChange={() => {}} />);
    expect(screen.queryByRole('radio', { name: /Boho paint/ })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Keep my wall colour' })).toBeChecked();
  });

  it('says which colour goes on the walls and which are the alternative and accent', () => {
    render(<WallsChoice style={style} walls="style" onChange={() => {}} />);
    expect(screen.getByText('Walls:')).toBeInTheDocument();
    expect(screen.getByText('Alternative:')).toBeInTheDocument();
    expect(screen.getByText('Accent:')).toBeInTheDocument();
  });
});

describe('WallsChoice in French', () => {
  it('French role labels Murs : / Autre choix : / Accent :', () => {
    renderWithLang(<WallsChoice style={style} walls="style" onChange={() => {}} />, 'fr');
    expect(screen.getByRole('group', { name: 'Vos murs' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Peinture Japandi/ })).toBeChecked();
    expect(screen.getByText('Murs :')).toBeInTheDocument();
    expect(screen.getByText('Autre choix :')).toBeInTheDocument();
    expect(screen.getByText('Accent :')).toBeInTheDocument();
    expect(screen.getByText(/expédiée des États-Unis/)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Garder la couleur de mes murs' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'J’ai une couleur en tête' })).toBeInTheDocument();
  });
});
