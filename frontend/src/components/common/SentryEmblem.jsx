import sentryLogo from '../../assets/sentry-logo.png';

export default function SentryEmblem({ size = 36, className = '' }) {
  return (
    <img
      src={sentryLogo}
      alt="SENTRY Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-full border border-sentry-gold/80 bg-black object-cover ${className}`}
    />
  );
}
