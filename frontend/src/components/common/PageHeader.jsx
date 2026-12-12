export default function PageHeader({
  title,
  subtitle,
  badge = 'READY',
  actions,
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-sentry-cape/50 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-black tracking-tight text-sentry-void sm:text-2xl">
            {title}
          </h1>
          <span className="rounded-full border border-sentry-void bg-sentry-void px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sentry-gold">
            {badge}
          </span>
        </div>
        {subtitle && (
          <p className="mt-1 text-xs sm:text-sm text-sentry-cape-deep">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
