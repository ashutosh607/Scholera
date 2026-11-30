import { StrictMode } from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import { scrollController, scrollToElement } from '@/components/motion/scroll';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
  vi.restoreAllMocks();
});

const mount = () => render(<StrictMode><MemoryRouter><SmoothScroll /></MemoryRouter></StrictMode>);

describe('Lenis scroll lifecycle', () => {
  it('cleans up StrictMode instances and respects nested overlay scroll locks', async () => {
    const { unmount } = mount();
    expect(document.documentElement).toHaveClass('lenis');
    const scroller = scrollController.current;
    document.body.style.overflow = 'hidden';
    await waitFor(() => expect(scroller.isStopped).toBe(true));
    // A nested dialog closing leaves the outer dialog lock intact.
    document.body.style.overflow = 'hidden';
    expect(scroller.isStopped).toBe(true);
    document.body.style.overflow = '';
    await waitFor(() => expect(scroller.isStopped).toBe(false));
    unmount();
    expect(scrollController.current).toBeNull();
    expect(document.documentElement).not.toHaveClass('lenis');
  });

  it('responds to reduced-motion changes without leaving a RAF instance behind', () => {
    const preference = new EventTarget();
    preference.matches = false;
    vi.spyOn(window, 'matchMedia').mockReturnValue(preference);
    mount();
    expect(scrollController.current).not.toBeNull();
    act(() => { preference.matches = true; preference.dispatchEvent(new Event('change')); });
    expect(scrollController.current).toBeNull();
    const target = document.createElement('div');
    const jump = vi.spyOn(target, 'scrollIntoView');
    scrollToElement(target, { block: 'start' });
    expect(jump).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
    act(() => { preference.matches = false; preference.dispatchEvent(new Event('change')); });
    expect(scrollController.current).not.toBeNull();
  });
});
