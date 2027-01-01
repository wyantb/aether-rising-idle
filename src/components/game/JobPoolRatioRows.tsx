import { For } from 'solid-js';
import type { Component } from 'solid-js';
import { MAX_JOB_POOL_RATIO } from '../../data/jobPools.js';

/** One labelled number input per ratio of a job pool. */
const JobPoolRatioRows: Component<{
  idPrefix: string;
  rows: { key: string; label: string }[];
  value: (key: string) => number;
  onChange: (key: string, ratio: number) => void;
}> = (props) => (
  <For each={props.rows.map((row) => row.key)}>
    {(key) => (
      <div class="dialog-row">
        <label class="dialog-label" for={`${props.idPrefix}-${key}`}>
          {props.rows.find((row) => row.key === key)?.label}
        </label>
        <input
          id={`${props.idPrefix}-${key}`}
          class="settings-input"
          type="number"
          inputmode="numeric"
          min={0}
          max={MAX_JOB_POOL_RATIO}
          step={1}
          value={props.value(key)}
          onChange={(e) => {
            const ratio = e.currentTarget.valueAsNumber;
            if (Number.isFinite(ratio)) {props.onChange(key, ratio);}
          }}
        />
      </div>
    )}
  </For>
);

export default JobPoolRatioRows;
