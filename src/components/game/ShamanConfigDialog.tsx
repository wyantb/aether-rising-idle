import type { Component } from 'solid-js';
import { JOBS } from '../../data/jobs.js';
import Dialog from '../ui/Dialog.js';
import ShamanFallbackSelect from './ShamanFallbackSelect.js';

/** The wrench dialog of the job that boosts a district (the shaman): its fallback district. */
const ShamanConfigDialog: Component<{
  jobId: string;
  open: boolean;
  onClose: () => void;
}> = (props) => (
  <Dialog
    open={props.open}
    onClose={props.onClose}
    title={`${JOBS[props.jobId]?.name ?? props.jobId} configuration`}
  >
    <div class="settings-row">
      <ShamanFallbackSelect id="shaman-dialog-fallback-district" />
    </div>
    {/* TODO BRIAN: Claude-written copy, needs a flavor pass. */}
    <div class="dialog-row">The other shaman options are in Settings.</div>
  </Dialog>
);

export default ShamanConfigDialog;
