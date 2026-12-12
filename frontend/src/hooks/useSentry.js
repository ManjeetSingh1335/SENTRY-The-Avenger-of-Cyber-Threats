import { useContext } from 'react';
import { SentryContext } from '../context/sentryStore';

export function useSentry() {
  const ctx = useContext(SentryContext);
  if (!ctx) {
    throw new Error('useSentry must be used inside SentryProvider');
  }
  return ctx;
}
