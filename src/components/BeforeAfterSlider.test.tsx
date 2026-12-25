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

  it('sizes itself to the after photo so a landscape result is not cropped', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} />);
    const after = screen.getByAltText('Your new room, after');
    Object.defineProperty(after, 'naturalWidth', { value: 1600 });
    Object.defineProperty(after, 'naturalHeight', { value: 900 });
    fireEvent.load(after);
    expect((container.querySelector('.ba') as HTMLElement).style.aspectRatio).toBe('1600 / 900');
  });

  it('keeps an explicit aspect ratio when one is given', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} aspectRatio="4 / 5" />);
    const after = screen.getByAltText('Your new room, after');
    Object.defineProperty(after, 'naturalWidth', { value: 1600 });
    Object.defineProperty(after, 'naturalHeight', { value: 900 });
    fireEvent.load(after);
    expect((container.querySelector('.ba') as HTMLElement).style.aspectRatio).toBe('4 / 5');
  });

  it('does not jump or cancel the intro when a touch turns into a page scroll', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} intro />);
    const root = container.querySelector('.ba') as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 250, right: 200, bottom: 250, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 150, clientY: 100 });
    fireEvent.pointerMove(root, { pointerType: 'touch', clientX: 151, clientY: 130 });
    fireEvent.pointerCancel(root, { pointerType: 'touch' });
    expect(slider()).toHaveAttribute('aria-valuenow', '50');
    expect(root).toHaveClass('ba-intro');
  });

  it('starts dragging on touch once the finger moves sideways', () => {
    const { container } = render(<BeforeAfterSlider {...imgs} intro />);
    const root = container.querySelector('.ba') as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 250, right: 200, bottom: 250, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 150, clientY: 100 });
    expect(slider()).toHaveAttribute('aria-valuenow', '50');
    fireEvent.pointerMove(root, { pointerType: 'touch', clientX: 170, clientY: 102 });
    expect(slider()).toHaveAttribute('aria-valuenow', '85');
    expect(root).not.toHaveClass('ba-intro');
  });
});
