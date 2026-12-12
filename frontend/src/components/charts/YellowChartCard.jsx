export default function YellowChartCard({ title, subtitle, action, children }) {
  return (
    <div className="rounded-2xl border border-sentry-cape/60 bg-white p-4 shadow-xs">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-sentry-void">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-sentry-cape-deep">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}
