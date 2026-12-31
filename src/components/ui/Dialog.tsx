import { Show, createEffect } from 'solid-js';
import type { Component } from 'solid-js';
import type { JSX } from '@solidjs/web';

/**
 * A reusable modal dialog.
 *
 * Renders into a fixed overlay that covers the viewport, with a centered
 * panel. Clicking the overlay (outside the panel) or pressing Escape closes
 * it; with dialogs stacked, Escape closes only the topmost. The panel uses the `.dialog-*` CSS classes already shared by the city
 * center breakdowns, so every dialog looks the same.
 */
interface DialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Called when the dialog requests to close (overlay click or Escape). */
  onClose: () => void;
  /** The title shown in the header. */
  title: string;
  /** Controls shown in the header right after the title. */
  titleExtra?: JSX.Element;
  /** The dialog body. */
  children: JSX.Element;
  /**
   * An optional id for the panel element, so tests and a11y can find it.
   */
  panelId?: string;
}

/** The close callbacks of the open dialogs, the topmost (last opened) last. */
const openDialogs: (() => void)[] = [];

// One listener for every dialog, so a key press closes exactly one of them.
const closeTopmostOnEscape = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    openDialogs[openDialogs.length - 1]?.();
  }
};

const Dialog: Component<DialogProps> = (props) => {
  // Join the stack of open dialogs while open, and leave it on close or cleanup.
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return;

      const close = () => props.onClose();
      if (openDialogs.length === 0) {
        document.addEventListener('keydown', closeTopmostOnEscape);
      }
      openDialogs.push(close);

      return () => {
        openDialogs.splice(openDialogs.indexOf(close), 1);
        if (openDialogs.length === 0) {
          document.removeEventListener('keydown', closeTopmostOnEscape);
        }
      };
    },
  );

  return (
    <Show when={props.open}>
      <div class="dialog-overlay" onClick={() => props.onClose()}>
        <div
          class="dialog-panel"
          id={props.panelId}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="dialog-header">
            <div class="dialog-title">
              <h3>{props.title}</h3>
              {props.titleExtra}
            </div>
            <button
              class="dialog-close"
              onClick={() => props.onClose()}
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div class="dialog-body">
            {props.children}
          </div>
        </div>
      </div>
    </Show>
  );
};

export default Dialog;
