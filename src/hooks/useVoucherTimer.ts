import { useCallback, useEffect, useState } from 'react';
import {
  VOUCHER_DURATION_MS,
  VOUCHER_DURATION_SECONDS,
  computeRemainingSeconds,
  formatTimerParts,
  resolveRollingDeadline,
} from './voucherTimerLogic';

const STORAGE_KEY = 'ruang_ads_voucher_deadline_session_v2';
const LEGACY_SESSION_KEY = 'ruang_ads_voucher_deadline_session_v1';
const LEGACY_LOCAL_KEY = 'ruang_ads_voucher_deadline_v1';

function persistDeadline(deadline: number) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(deadline));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function getOrInitDeadline(): number {
  const now = Date.now();
  if (typeof window === 'undefined') return now + VOUCHER_DURATION_MS;

  try {
    window.localStorage.removeItem(LEGACY_LOCAL_KEY);
    window.sessionStorage.removeItem(LEGACY_SESSION_KEY);
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? Number(raw) : null;
    const { deadline, didReset } = resolveRollingDeadline(parsed, now);
    if (didReset) {
      persistDeadline(deadline);
    }
    return deadline;
  } catch {
    return now + VOUCHER_DURATION_MS;
  }
}

export interface VoucherTimerState {
  remainingSeconds: number;
  minutes: string;
  seconds: string;
  isExpired: boolean;
  formatted: string;
  reactivate: () => void;
}

export function useVoucherTimer(): VoucherTimerState {
  const [deadline, setDeadline] = useState<number>(() => getOrInitDeadline());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    computeRemainingSeconds(deadline, Date.now()),
  );

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const { deadline: activeDeadline, didReset } = resolveRollingDeadline(deadline, now);
      if (didReset) {
        persistDeadline(activeDeadline);
        setDeadline(activeDeadline);
        setRemainingSeconds(VOUCHER_DURATION_SECONDS);
        return;
      }
      setRemainingSeconds(computeRemainingSeconds(activeDeadline, now));
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  const { minutes, seconds, formatted } = formatTimerParts(remainingSeconds);

  const reactivate = useCallback(() => {
    const nextDeadline = Date.now() + VOUCHER_DURATION_MS;
    persistDeadline(nextDeadline);
    setDeadline(nextDeadline);
    setRemainingSeconds(VOUCHER_DURATION_SECONDS);
  }, []);

  return {
    remainingSeconds,
    minutes,
    seconds,
    isExpired: false,
    formatted,
    reactivate,
  };
}
