import type { Component } from 'solid-js';
import Tooltip from '../ui/Tooltip.js';

/**
 * The "Q" in a job or pool row: puts buildings on the building queue. A button
 * with nothing to queue stays focusable (`aria-disabled`), so its tooltip can
 * say why.
 */
const QueueButton: Component<{
  /** What a press queues, or why it queues nothing. */
  text: () => string;
  disabled: () => boolean;
  onQueue: () => void;
}> = (props) => (
  <Tooltip content={props.text()} placement="top">
    <button
      class="job-btn job-btn-queue"
      aria-label={props.text()}
      aria-disabled={props.disabled() ? 'true' : 'false'}
      onClick={() => { if (!props.disabled()) {props.onQueue();} }}
    >
      Q
    </button>
  </Tooltip>
);

export default QueueButton;
