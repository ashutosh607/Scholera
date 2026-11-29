import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AnimatedNumber, AnimatedAccordion } from '@/components/motion/MotionSystem';
import { HorizontalProgressBar } from '@/components/common/HorizontalProgressBar';
import { SoftDonutChart } from '@/components/common/SoftDonutChart';

afterEach(cleanup);
describe('Motion preserves data and semantics', () => {
  it('exposes the real decimal immediately and retargets without changing the input', async () => {
    const { rerender, container } = render(<AnimatedNumber value={59.25} decimals={2} suffix="%" duration={.03} />);
    expect(screen.getByRole('img', { name: '59.25%' })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelector('[data-display]').dataset.display).toBe('59.25%'));
    rerender(<AnimatedNumber value={62.5} decimals={2} suffix="%" duration={.03} />);
    expect(screen.getByRole('img', { name: '62.50%' })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelector('[data-display]').dataset.display).toBe('62.50%'));
  });
  it('keeps zero static and handles invalid visual input', () => {
    const { rerender, container } = render(<AnimatedNumber value={0} />);
    expect(container.querySelector('[data-display]').dataset.display).toBe('0');
    rerender(<AnimatedNumber value={NaN} />);
    expect(screen.getByRole('img', { name: '0' })).toBeInTheDocument();
  });
  it('progress semantics retain actual completion before animation finishes', () => {
    render(<HorizontalProgressBar value={2} max={59} label="Required progress" />);
    expect(screen.getByRole('progressbar', { name: 'Required progress' })).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '59');
  });
  it('empty chart avoids invalid arcs while exposing its real summary', () => {
    const { container } = render(<SoftDonutChart total={0} segments={[]} centerValue="0%" ariaSummary="No required resources" />);
    expect(screen.getByRole('img', { name: 'No required resources' })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-motion-arc]')).toHaveLength(0);
  });
  it('accordion removes closed controls from accessibility immediately on exit', () => {
    const { rerender } = render(<AnimatedAccordion open role="region" aria-label="Materials"><button>Open reading</button></AnimatedAccordion>);
    expect(screen.getByRole('button', { name: 'Open reading' })).toBeInTheDocument();
    rerender(<AnimatedAccordion open={false} role="region" aria-label="Materials"><button>Open reading</button></AnimatedAccordion>);
    expect(screen.queryByRole('button', { name: 'Open reading' })).not.toBeInTheDocument();
  });
});
