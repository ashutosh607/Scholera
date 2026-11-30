import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { gsap } from 'gsap';
import { AnimatedNumber, ContentTransition } from '@/components/motion/MotionSystem';
import { Modal } from '@/components/common/Modal';
import { SoftDonutChart } from '@/components/common/SoftDonutChart';
import { useNumericTween } from '@/components/motion/hooks';

function NumericProbe({ values, ids, draw }) {
  useNumericTween(values, draw, .02, ids);
  return null;
}

afterEach(async () => {
  cleanup();
  await waitFor(() => expect(document.querySelector('[data-motion-exit]')).toBeNull());
  vi.restoreAllMocks();
});

describe('Premium motion lifecycle and accessibility', () => {
  it('preserves segment identity when chart data changes order or adds a segment', async () => {
    const draw = vi.fn();
    const { rerender } = render(<NumericProbe values={[.2, .8, 20]} ids={['complete', 'remaining', 'center']} draw={draw} />);
    await waitFor(() => expect(draw).toHaveBeenLastCalledWith([.2, .8, 20]));
    draw.mockClear();
    rerender(<NumericProbe values={[.5, .4, .1, 40]} ids={['remaining', 'complete', 'new', 'center']} draw={draw} />);
    expect(draw.mock.calls[0][0]).toEqual([.8, .2, 0, 20]);
    await waitFor(() => expect(draw).toHaveBeenLastCalledWith([.5, .4, .1, 40]));
  });
  it('settles running counters immediately when reduced motion is enabled', () => {
    const preference = new EventTarget();
    preference.matches = false;
    vi.spyOn(window, 'matchMedia').mockReturnValue(preference);
    const { container, rerender } = render(<AnimatedNumber value={200} duration={10} />);
    act(() => { preference.matches = true; preference.dispatchEvent(new Event('change')); });
    expect(container.querySelector('[data-display]').dataset.display).toBe('200');
    rerender(<AnimatedNumber value={12} duration={10} />);
    expect(container.querySelector('[data-display]').dataset.display).toBe('12');
  });

  it('kills GSAP counter tweens on unmount without changing the actual value', () => {
    const before = gsap.globalTimeline.getChildren().length;
    const { unmount } = render(<AnimatedNumber value={500} duration={10} />);
    expect(screen.getByRole('img', { name: '500' })).toBeInTheDocument();
    unmount();
    expect(gsap.globalTimeline.getChildren().length).toBe(before);
  });

  it('keeps page inputs mounted and leaves the page wrapper untransformed', () => {
    const { rerender, container } = render(<ContentTransition identity="one"><h1>Modules</h1><input aria-label="Draft" /></ContentTransition>);
    const input = screen.getByLabelText('Draft');
    fireEvent.change(input, { target: { value: 'Keep this draft' } });
    rerender(<ContentTransition identity="two"><h1>Announcements</h1><input aria-label="Draft" /></ContentTransition>);
    expect(screen.getByLabelText('Draft')).toBe(input);
    expect(input).toHaveValue('Keep this draft');
    expect(container.firstChild.style.transform).toBe('');
  });

  it('portals dialogs outside transformed content and avoids StrictMode ghost exits', async () => {
    const close = vi.fn();
    const { rerender } = render(<StrictMode><div style={{ transform: 'translateY(10px)' }}><Modal open title="Test dialog" onClose={close}><button>Dialog action</button></Modal></div></StrictMode>);
    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toBe(document.body);
    await act(async () => {});
    expect(document.querySelector('[data-motion-exit]')).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
    rerender(<StrictMode><div /></StrictMode>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('[data-motion-exit]')).toBeNull());
  });

  it('provides keyboard chart feedback and retargets real percentages', async () => {
    const segments = [{ label: 'Complete', value: 2, color: '#2F3B4B' }, { label: 'Remaining', value: 8, color: '#B3CCE0' }];
    const { rerender, container } = render(<SoftDonutChart segments={segments} total={10} centerValue="20%" />);
    fireEvent.focus(screen.getByText('Complete').closest('li'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Complete: 2');
    fireEvent.keyDown(screen.getByText('Complete').closest('li'), { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    rerender(<SoftDonutChart segments={[{ ...segments[0], value: 4 }, { ...segments[1], value: 6 }]} total={10} centerValue="40%" />);
    expect(screen.getAllByRole('img', { name: '40%' }).length).toBeGreaterThan(0);
    await waitFor(() => expect(container.querySelector('[aria-label="40%"] span')?.textContent).toBe('40%'), { timeout: 2000 });
    for (const circle of container.querySelectorAll('[data-motion-arc]')) expect(circle.getAttribute('stroke-dasharray')).not.toMatch(/NaN|Infinity/);
  });
});
