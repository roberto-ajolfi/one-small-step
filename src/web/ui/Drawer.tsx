/**
 * Drawer — a non-modal slide-over panel (the action log lives here).
 *
 * Unlike Modal it does not trap focus or dim the table: the board stays
 * interactive and the top-bar toggle keeps working while it is open. It sits
 * above the board but under every Modal (forced steps still cover it), starts
 * below the sticky masthead, and is hidden from print. Escape closes it and
 * focus returns to the toggle button.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button';

export interface DrawerProps {
  /** Stable element id — the toggle button points at it via `aria-controls`. */
  id: string;
  title: string;
  onClose: () => void;
  /** Id of the toggle button; focus returns there when the drawer closes. */
  returnFocusTo?: string;
  children: ReactNode;
}

export function Drawer({ id, title, onClose, returnFocusTo, children }: DrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const [top, setTop] = useState(0);

  // Sit below the sticky masthead whatever height it wraps to.
  useEffect(() => {
    const measure = () => {
      const header = document.querySelector('header');
      setTop(header ? header.offsetHeight : 0);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    panelRef.current?.focus();
    return () => {
      if (returnFocusTo) document.getElementById(returnFocusTo)?.focus();
    };
  }, [returnFocusTo]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <aside
      ref={panelRef}
      id={id}
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{ top }}
      className="no-print fixed bottom-0 right-0 z-30 flex w-80 max-w-[85vw] flex-col border-l border-ink/40 bg-paper shadow-2xl outline-none"
    >
      <header className="flex items-start gap-3 border-b border-ink/25 bg-paper-edge/40 px-4 py-3">
        <h2 id={titleId} className="grow text-title text-ink">
          {title}
        </h2>
        <Button variant="ghost" size="sm" icon="x" aria-label="Close" onClick={onClose} />
      </header>
      <div className="flex min-h-0 grow flex-col">{children}</div>
    </aside>
  );
}
