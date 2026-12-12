import { AlertTriangle, CheckCircle2, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading SOC module data...' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-sentry-cape bg-sentry-cape-soft/75 px-6 py-12 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-sentry-cape-mid" />
      <p className="mt-3 text-sm font-bold text-sentry-void">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = 'No matching records found',
  description = 'Waiting for backend data or analyst action.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sentry-cape bg-white/90 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-sentry-gold bg-sentry-aura text-sentry-void">
        <Inbox className="h-6 w-6 text-sentry-cape-deep" />
      </div>
      <h3 className="mt-3 text-sm font-extrabold text-sentry-void">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-sentry-cape-deep">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-xl border border-sentry-void bg-sentry-gold px-4 py-2 text-xs font-bold text-sentry-void transition hover:bg-sentry-gold-light"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  message = 'Unable to complete the requested operation.',
  onRetry,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sentry-void bg-sentry-cream px-4 py-3 text-xs text-sentry-void">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-sentry-void" />
        <span className="font-bold">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-sentry-void bg-white px-3 py-1 font-bold text-sentry-void hover:bg-sentry-cape-soft"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-sentry-cape bg-sentry-cape-soft px-4 py-2.5 text-xs text-sentry-void">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-sentry-cape-deep" />
        <span className="font-bold">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded border border-sentry-cape bg-white px-2 py-0.5 text-[11px] font-bold text-sentry-cape-deep hover:bg-sentry-aura"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
