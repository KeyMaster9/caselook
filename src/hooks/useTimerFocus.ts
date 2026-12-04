import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/** Capture the complete stop gesture so its click cannot reach a newly revealed control. */
export default function useTimerFocus(
  running: boolean,
  armed: boolean,
  onStop: () => unknown,
  onCancel: () => void,
) {
  const active = useRef(running);
  const focused = running || armed;
  const focus = useRef(focused);
  const stop = useRef(onStop);
  const cancel = useRef(onCancel);
  const startingClick = useRef(false);
  stop.current = onStop;
  cancel.current = onCancel;

  useLayoutEffect(() => {
    active.current = running;
    focus.current = focused;
  }, [running, focused]);

  useLayoutEffect(() => {
    if (!focused) return;
    const previous = document.body.getAttribute('data-timer-focus');
    const scroll = { left: window.scrollX, top: window.scrollY };
    const page = window.location.href;
    const fading = [...document.querySelectorAll<HTMLElement>('.solve-focus-fade')].map(
      (element) => ({ element, inert: element.inert }),
    );
    for (const { element } of fading) element.inert = true;
    document.body.setAttribute('data-timer-focus', 'true');
    return () => {
      active.current = false;
      if (previous === null) document.body.removeAttribute('data-timer-focus');
      else document.body.setAttribute('data-timer-focus', previous);
      for (const { element, inert } of fading) element.inert = inert;
      if (window.location.href === page) window.scrollTo({ ...scroll, behavior: 'instant' });
    };
  }, [focused]);

  useEffect(() => {
    let stoppingPointer: number | null = null;
    let suppressClick = false;
    let stoppingKey: string | null = null;
    const consume = (event: Event) => {
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
    };
    const finish = () => {
      active.current = false;
      stop.current();
    };
    function pointerDown(event: PointerEvent) {
      if (stoppingPointer !== null) {
        consume(event);
        return;
      }
      if (event.isPrimary) {
        startingClick.current = false;
        suppressClick = false;
      }
      if (!active.current) return;
      consume(event);
      if (!event.isPrimary || event.button !== 0) return;
      stoppingPointer = event.pointerId;
      suppressClick = true;
      finish();
    }
    function pointerUp(event: PointerEvent) {
      if (stoppingPointer === null) return;
      consume(event);
      if (event.pointerId === stoppingPointer) stoppingPointer = null;
    }
    function pointerCancel(event: PointerEvent) {
      if (stoppingPointer === null) return;
      consume(event);
      if (event.pointerId === stoppingPointer) {
        stoppingPointer = null;
        suppressClick = false;
      }
    }
    function click(event: MouseEvent) {
      // Starting a touch timer ends with a browser-generated click. It is not a stop tap.
      if (startingClick.current) {
        startingClick.current = false;
        consume(event);
        return;
      }
      if (suppressClick) {
        suppressClick = false;
        consume(event);
        return;
      }
      // Keyboard/screen-reader activation may have no pointer events.
      if (active.current) {
        consume(event);
        finish();
      }
    }
    function keyDown(event: KeyboardEvent) {
      if (!active.current) {
        startingClick.current = false;
        suppressClick = false;
        // Keep the initiating key release free to start; suppress other ready-state shortcuts.
        if (
          focus.current &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          [
            'Space',
            'Enter',
            'KeyC',
            'KeyN',
            'KeyR',
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'PageUp',
            'PageDown',
            'Home',
            'End',
          ].includes(event.code)
        )
          consume(event);
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (['Space', 'Enter', 'Escape'].includes(event.code)) {
        consume(event);
        if (event.repeat) return;
        stoppingKey = event.code;
        active.current = false;
        if (event.code === 'Escape') cancel.current();
        else stop.current();
      } else if (
        [
          'KeyC',
          'KeyN',
          'KeyR',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'PageUp',
          'PageDown',
          'Home',
          'End',
        ].includes(event.code)
      ) {
        consume(event);
      }
    }
    function keyUp(event: KeyboardEvent) {
      if (event.code !== stoppingKey) return;
      stoppingKey = null;
      consume(event);
    }
    function contextMenu(event: MouseEvent) {
      if (focus.current || stoppingPointer !== null) consume(event);
    }
    function preventScroll(event: Event) {
      if (focus.current || stoppingPointer !== null) consume(event);
    }
    function clearGesture() {
      stoppingPointer = null;
      stoppingKey = null;
      suppressClick = false;
      startingClick.current = false;
    }
    function whenHidden() {
      if (document.hidden) clearGesture();
    }
    window.addEventListener('pointerdown', pointerDown, true);
    window.addEventListener('pointerup', pointerUp, true);
    window.addEventListener('pointercancel', pointerCancel, true);
    window.addEventListener('click', click, true);
    window.addEventListener('keydown', keyDown, true);
    window.addEventListener('keyup', keyUp, true);
    window.addEventListener('contextmenu', contextMenu, true);
    window.addEventListener('wheel', preventScroll, { capture: true, passive: false });
    window.addEventListener('touchmove', preventScroll, { capture: true, passive: false });
    window.addEventListener('blur', clearGesture);
    document.addEventListener('visibilitychange', whenHidden);
    return () => {
      window.removeEventListener('pointerdown', pointerDown, true);
      window.removeEventListener('pointerup', pointerUp, true);
      window.removeEventListener('pointercancel', pointerCancel, true);
      window.removeEventListener('click', click, true);
      window.removeEventListener('keydown', keyDown, true);
      window.removeEventListener('keyup', keyUp, true);
      window.removeEventListener('contextmenu', contextMenu, true);
      window.removeEventListener('wheel', preventScroll, true);
      window.removeEventListener('touchmove', preventScroll, true);
      window.removeEventListener('blur', clearGesture);
      document.removeEventListener('visibilitychange', whenHidden);
    };
  }, []);

  return useCallback(() => {
    startingClick.current = true;
  }, []);
}
