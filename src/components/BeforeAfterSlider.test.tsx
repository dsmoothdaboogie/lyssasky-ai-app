import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BeforeAfterSlider } from './BeforeAfterSlider';

const imgs = {
  beforeSrc: 'b.jpg',
  afterSrc: 'a.jpg',
  beforeAlt: 'Your room before',
  afterAlt: 'Your new room, after',
};

const slider = () => screen.getByRole('slider', { name: 'Compare before and after' });

describe('BeforeAfterSlider', () => {
  it('exposes an accessible slider at the initial position', () => {
    render(<BeforeAfterSlider {...imgs} initial={50} />);
    expect(slider()).toHaveAttribute('aria-valuenow', '50');
    expect(slider()).toHaveAttribute('aria-valuemin', '0');
    expect(slider()).toHaveAttribute('aria-valuemax', '100');
    expect(screen.getByAltText('Your room before')).toBeInTheDocument();
    expect(screen.getByAltText('Your new room, after')).toBeInTheDocument();
  });

  it('moves 5 per arrow key and jumps with Home/End, clamped to 0–100', async () => {
    const user = userEvent.setup();
    render(<BeforeAfterSlider {...imgs} initial={50} />);
    slider().focus();
    await user.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuenow', '55');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(slider()).toHaveAttribute('aria-valuenow', '45');
    await user.keyboard('{End}');
    expect(slider()).toHaveAttribute('aria-valuenow', '100');
    await user.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuenow', '100');
    await user.keyboard('{Home}');
    expect(slider()).toHaveAttribute('aria-valuenow', '0');
    await user.keyboard('{ArrowLeft}');
    expect(slider()).toHaveAttribute('aria-valuenow', '0');
  });

  it('follows the pointer from pointerdown until pointerup', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} />);
    const root = container.querySelector('.ba') as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 250, right: 200, bottom: 250, x: 0, y: 0, toJSON: () => ({}) });

    fireEvent.pointerMove(root, { clientX: 40 });
    expect(slider()).toHaveAttribute('aria-valuenow', '50');

    fireEvent.pointerDown(root, { clientX: 150 });
    expect(slider()).toHaveAttribute('aria-valuenow', '75');
    fireEvent.pointerMove(root, { clientX: 20 });
    expect(slider()).toHaveAttribute('aria-valuenow', '10');
    fireEvent.pointerUp(root, { clientX: 20 });
    fireEvent.pointerMove(root, { clientX: 180 });
    expect(slider()).toHaveAttribute('aria-valuenow', '10');
  });

  it('positions the reveal with the --pos custom property', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} initial={30} />);
    expect((container.querySelector('.ba') as HTMLElement).style.getPropertyValue('--pos')).toBe('30%');
  });

  it('drops the intro class on first interaction', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} intro />);
    const root = container.querySelector('.ba') as HTMLElement;
    expect(root).toHaveClass('ba-intro');
    fireEvent.keyDown(slider(), { key: 'ArrowLeft' });
    expect(root).not.toHaveClass('ba-intro');
  });

  it('has no intro class unless asked', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} />);
    expect(container.querySelector('.ba')).not.toHaveClass('ba-intro');
  });
});
