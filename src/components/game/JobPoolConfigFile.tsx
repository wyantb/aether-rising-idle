import { Show, createSignal } from 'solid-js';
import type { Component } from 'solid-js';
import { getGameState } from '../../hooks/useGameState.js';
import { parseJobPoolConfig } from '../../systems/jobPoolConfig.js';
import type { JobPoolConfig } from '../../systems/jobPoolConfig.js';

/** Save the job pool setup to a readable file, or read one back after a confirm. */
const JobPoolConfigFile: Component = () => {
  const gameState = getGameState();
  const [pending, setPending] = createSignal<JobPoolConfig | undefined>(undefined);
  const [message, setMessage] = createSignal('');

  const exportConfig = () => {
    const text = JSON.stringify(gameState.gameEngine.getJobPoolConfig(), null, 2);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'build-grow-job-pools.json';
    link.click();
    URL.revokeObjectURL(url);
    setMessage('');
  };

  const readFile = async (file: File) => {
    const result = parseJobPoolConfig(await file.text());
    setPending(() => result.ok ? result.config : undefined);
    // TODO BRIAN
    setMessage(result.ok ? '' : `Nothing was imported. That file is not a valid job pool setup: ${result.error}.`);
  };

  // TODO BRIAN: the buttons, the confirm and the result line.
  return (
    <>
      <div class="settings-actions">
        <button class="settings-button" type="button" onClick={exportConfig}>
          Export job pools
        </button>
        <label class="settings-button settings-file-button">
          Import job pools
          <input
            id="job-pool-file-input"
            class="settings-file-input"
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) {void readFile(file);}
              event.currentTarget.value = '';
            }}
          />
        </label>
      </div>
      <Show when={pending()}>
        <p class="settings-help">
          Replace your pool ratios and priorities with the ones in this file?
        </p>
        <div class="settings-actions">
          <button
            class="settings-button settings-button-danger"
            type="button"
            onClick={() => {
              const config = pending();
              if (config) {gameState.applyJobPoolConfig(config);}
              setPending(undefined);
              setMessage('Job pool setup imported.');
            }}
          >
            Replace
          </button>
          <button class="settings-button" type="button" onClick={() => setPending(undefined)}>
            Cancel
          </button>
        </div>
      </Show>
      <Show when={message()}>
        <p class="settings-status settings-status-info" role="status">{message()}</p>
      </Show>
    </>
  );
};

export default JobPoolConfigFile;
