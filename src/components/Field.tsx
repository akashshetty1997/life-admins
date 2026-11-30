import { CircleAlert } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

export function FieldError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-danger">
      <CircleAlert size={16} className="shrink-0" />
      {children}
    </p>
  );
}

const inputCls = (error?: boolean) =>
  cx(
    'w-full rounded-2xl border-2 bg-surface px-4 text-[17px] text-ink placeholder:text-ink-3 transition-colors focus:border-primary focus:ring-4 focus:ring-primary/15',
    error ? 'border-danger' : 'border-ink/80',
  );

interface FieldProps {
  label?: string;
  error?: string | null;
  hint?: ReactNode;
  right?: ReactNode;
  /** Red border without a message (the message is shown elsewhere). */
  invalid?: boolean;
}

export function TextField({ label, error, hint, right, invalid, className, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          aria-invalid={!!error || invalid}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cx(inputCls(!!error || invalid), 'h-14', !!right && 'pr-14')}
          {...props}
        />
        {right && <div className="absolute inset-y-0 right-2 flex items-center">{right}</div>}
      </div>
      {error ? <FieldError id={`${id}-err`}>{error}</FieldError> : hint ? <p className="mt-1.5 text-sm text-ink-2">{hint}</p> : null}
    </div>
  );
}

export function TextArea({ label, error, hint, className, maxLength, value, invalid: _invalid, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const len = typeof value === 'string' ? value.length : 0;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
          {label}
        </label>
      )}
      <textarea id={id} rows={2} maxLength={maxLength} value={value} className={cx(inputCls(!!error), 'resize-none py-3.5')} {...props} />
      <div className="mt-1 flex justify-between gap-3 text-sm text-ink-2">
        <span>{error ? <FieldError>{error}</FieldError> : hint}</span>
        {maxLength && len > 0 && <span className="shrink-0 tabular-nums">{len}/{maxLength}</span>}
      </div>
    </div>
  );
}
