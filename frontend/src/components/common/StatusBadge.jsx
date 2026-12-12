const VARIANT_CLASSES = {
  Critical:
    'bg-sentry-void text-white border-sentry-void font-bold',
  High:
    'bg-sentry-gold text-sentry-void border-sentry-void font-bold',
  Medium:
    'bg-sentry-cream text-sentry-void border-sentry-gold-deep font-semibold',
  Low:
    'bg-sentry-cape-soft text-sentry-cape-deep border-sentry-cape font-medium',
  Open:
    'bg-sentry-gold text-sentry-void border-sentry-void font-semibold',
  Investigating:
    'bg-sentry-cape text-white border-sentry-cape-deep font-semibold',
  Acknowledged:
    'bg-sentry-cape-soft text-sentry-cape-deep border-sentry-cape font-medium',
  Mitigated:
    'bg-white text-sentry-cape-deep border-sentry-cape font-medium',
  Solid:
    'bg-sentry-gold text-sentry-void border-sentry-void font-semibold',
  Blue:
    'bg-sentry-cape-soft text-sentry-cape-deep border-sentry-cape font-semibold',
  Outline:
    'bg-white text-sentry-void border-sentry-cape/70 font-medium',
};

export default function StatusBadge({ label, variant }) {
  const style = VARIANT_CLASSES[variant || label] || VARIANT_CLASSES.Outline;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs tracking-wide ${style}`}
    >
      {label}
    </span>
  );
}
