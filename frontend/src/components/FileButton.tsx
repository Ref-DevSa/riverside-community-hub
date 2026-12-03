import { useId } from 'react';
import { secondaryButton } from './ui';

/**
 * A button-styled file picker. The real <input type="file"> stays in the tab
 * order (visually hidden), so it works with the keyboard and screen readers.
 */
export function FileButton({
  label,
  accept,
  hint,
  disabled,
  onFile
}: {
  label: string;
  accept: string;
  hint?: string;
  disabled?: boolean;
  onFile: (file: File) => void;
}) {
  const hintId = useId();
  return (
    <span className="inline-flex flex-col gap-1">
      <label className={`${secondaryButton} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          aria-describedby={hint ? hintId : undefined}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onFile(file);
          }}
        />
        {label}
      </label>
      {hint && (
        <span id={hintId} className="text-xs text-ink-muted">
          {hint}
        </span>
      )}
    </span>
  );
}
