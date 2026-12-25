import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders a decorative arrow when arrow is set, without changing the accessible name', () => {
    render(<Button arrow>Get your Room Pass — $5</Button>);
    const btn = screen.getByRole('button', { name: 'Get your Room Pass — $5' });
    expect(btn.querySelector('.btn-arrow')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders no arrow by default', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' }).querySelector('.btn-arrow')).toBeNull();
  });
});
