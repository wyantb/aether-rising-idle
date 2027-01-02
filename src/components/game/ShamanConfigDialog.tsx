import type { Component } from 'solid-js';
import { JOBS } from '../../data/jobs.js';
import Dialog from '../ui/Dialog.js';
import ShamanFallbackSelect from './ShamanFallbackSelect.js';
import ShamanNextLoopSelect from './ShamanNextLoopSelect.js';

/** The wrench dialog of the job that boosts a district (the shaman): its fallback district, now and for the next loop. */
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
    <div class="settings-row dialog-row">
      <ShamanFallbackSelect id="shaman-dialog-fallback-district" />
    </div>
    <div class="settings-row dialog-row">
      <ShamanNextLoopSelect id="shaman-dialog-next-loop-fallback" />
    </div>
    <div class="dialog-row">Additional shaman options are in the Settings tab.</div>
  </Dialog>
);

export default ShamanConfigDialog;
