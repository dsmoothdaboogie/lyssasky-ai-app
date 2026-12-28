import { render, screen } from '@testing-library/react';
import { FunnelLayout } from './FunnelLayout';

describe('FunnelLayout', () => {
  it('renders its children', () => {
    render(
      <FunnelLayout>
        <p>Hello funnel</p>
      </FunnelLayout>
    );
    expect(screen.getByText('Hello funnel')).toBeInTheDocument();
  });

  it('renders the Lyssasky wordmark', () => {
    render(
      <FunnelLayout>
        <p>content</p>
      </FunnelLayout>
    );
    expect(screen.getByText(/lyssasky/i)).toBeInTheDocument();
  });

  it('does not render a progress indicator when step/totalSteps are omitted', () => {
    render(
      <FunnelLayout>
        <p>content</p>
      </FunnelLayout>
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders a progress indicator when given step and totalSteps', () => {
    render(
      <FunnelLayout step={2} totalSteps={4}>
        <p>content</p>
      </FunnelLayout>
    );
    const progress = screen.getByRole('progressbar');
    expect(progress).toBeInTheDocument();
    expect(progress).toHaveAttribute('aria-valuenow', '2');
    expect(progress).toHaveAttribute('aria-valuemax', '4');
  });

  it('renders the progress as a filling line sized to step/total', () => {
    render(
      <FunnelLayout step={2} totalSteps={4}>
        <p>c</p>
      </FunnelLayout>
    );
    const fill = screen.getByRole('progressbar').querySelector('.funnel-progress-fill') as HTMLElement;
    expect(fill.style.width).toBe('50%');
  });
  it('links to the Terms of Use in a new tab, so funnel progress is not lost', () => {
    render(<FunnelLayout><p>x</p></FunnelLayout>);
    const link = screen.getByRole('link', { name: 'Terms of Use' });
    expect(link).toHaveAttribute('href', '/terms');
    expect(link).toHaveAttribute('target', '_blank');
  });
  it('links to the Privacy Policy in a new tab', () => {
    render(<FunnelLayout><p>x</p></FunnelLayout>);
    const link = screen.getByRole('link', { name: 'Privacy Policy' });
    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
