import { motion } from 'framer-motion';

export default function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  highlight = false,
  tone = 'yellow',
}) {
  const isBlue = tone === 'blue';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`rounded-2xl border p-4 transition-shadow hover:shadow-md ${
        highlight
          ? 'border-sentry-void bg-sentry-cream'
          : isBlue
            ? 'border-sentry-cape bg-sentry-cape-soft/80'
            : 'border-sentry-gold/70 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className={`text-xs font-bold uppercase tracking-wider ${
              isBlue ? 'text-sentry-cape-deep' : 'text-sentry-gold-deep'
            }`}
          >
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-black text-sentry-void">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              highlight
                ? 'border-sentry-void bg-sentry-void text-sentry-gold'
                : isBlue
                  ? 'border-sentry-cape bg-sentry-cape text-white'
                  : 'border-sentry-void bg-sentry-gold text-sentry-void'
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {hint && (
        <p
          className={`mt-2 text-xs ${
            isBlue ? 'text-sentry-cape-deep' : 'text-sentry-ink/75'
          }`}
        >
          {hint}
        </p>
      )}
    </motion.div>
  );
}
