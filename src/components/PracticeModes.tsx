import type { ComponentProps } from 'react';
import { Timer } from 'lucide-react';
import Practice from './Practice';
import AccuracyPractice from './AccuracyPractice';

export default function PracticeModes(props: ComponentProps<typeof Practice>) {
  const { data, update } = props;
  return (
    <>
      <div className="practice-mode-toolbar solve-focus-fade">
        <div className="practice-mode-switch" role="group" aria-label="Practice mode">
          {(['free', 'accuracy'] as const).map((mode) => (
            <button
              key={mode}
              className="practice-mode-pill"
              aria-pressed={data.practiceMode === mode}
              onClick={() =>
                update((previous) => ({
                  ...previous,
                  practiceMode: mode,
                  ...(mode === 'free' ? { drillCaseId: null } : {}),
                }))
              }
            >
              {mode === 'free' ? 'Free practice' : 'Accuracy practice'}
            </button>
          ))}
        </div>
        <button
          className="timer-toggle"
          aria-pressed={data.settings.timerEnabled}
          aria-label={`Timer ${data.settings.timerEnabled ? 'on' : 'off'}`}
          title={`Execution timer ${data.settings.timerEnabled ? 'on' : 'off'}`}
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur();
            update((previous) => ({
              ...previous,
              settings: { ...previous.settings, timerEnabled: !previous.settings.timerEnabled },
            }));
          }}
        >
          <Timer size={19} />
          <span className="timer-toggle-dot" aria-hidden="true" />
        </button>
      </div>
      {data.practiceMode === 'accuracy' ? <AccuracyPractice {...props} /> : <Practice {...props} />}
    </>
  );
}
