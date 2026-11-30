import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { gsap } from 'gsap';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import { scrollController, scrollToElement, scrollToTop } from '@/components/motion/scroll';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
  vi.restoreAllMocks();
});

const mount = children => render(<StrictMode><MemoryRouter><SmoothScroll />{children}</MemoryRouter></StrictMode>);

describe('Lenis scroll lifecycle', () => {
  it('uses one external ticker and releases StrictMode callbacks', () => {
    const add = vi.spyOn(gsap.ticker, 'add');
    const remove = vi.spyOn(gsap.ticker, 'remove');
    const { unmount } = mount();
    expect(scrollController.current.options.autoRaf).toBe(false);
    const callbacks = add.mock.calls.map(([callback]) => callback);
    expect(callbacks).toHaveLength(2);
    unmount();
    callbacks.forEach(callback => expect(remove).toHaveBeenCalledWith(callback));
  });

  it('yields to pointer and keyboard sorting without blocking native scrolling', () => {
    mount(<button aria-roledescription="sortable">Reorder module</button>);
    const handle = screen.getByRole('button', { name: 'Reorder module' });
    const scroller = scrollController.current;
    fireEvent.pointerDown(handle);
    expect(scroller.options.smoothWheel).toBe(false);
    expect(scroller.isStopped).toBe(false);
    fireEvent.pointerUp(document);
    expect(scroller.options.smoothWheel).toBe(true);
    fireEvent.keyDown(handle, { key: ' ' });
    expect(scroller.options.smoothWheel).toBe(false);
    fireEvent.keyDown(handle, { key: 'Escape' });
    expect(scroller.options.smoothWheel).toBe(true);
  });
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

  it('resets scroll position to top when scrollToTop is called', () => {
    const winScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    mount();
    const lenisScroll = vi.spyOn(scrollController.current, 'scrollTo');
    scrollToTop();
    expect(lenisScroll).toHaveBeenCalledWith(0, { immediate: true, force: true });
    expect(winScroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });
});
