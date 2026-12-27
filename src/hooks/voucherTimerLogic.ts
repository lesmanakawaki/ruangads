export const VOUCHER_DURATION_MINUTES = 15;
export const VOUCHER_DURATION_MS = VOUCHER_DURATION_MINUTES * 60 * 1000; // 15 minutes
export const VOUCHER_DURATION_SECONDS = VOUCHER_DURATION_MINUTES * 60;

/**
 * Resolve a valid countdown deadline for a rolling 15-minute window.
 * Automatically resets to `nowMs + durationMs` whenever the stored deadline
 * is missing, invalid, expired (`<= nowMs`), or exceeds the max window.
 */
export function resolveRollingDeadline(
  storedDeadline: number | null | undefined,
  nowMs: number,
  durationMs: number = VOUCHER_DURATION_MS,
): { deadline: number; didReset: boolean } {
  if (
    typeof storedDeadline === 'number' &&
    Number.isFinite(storedDeadline) &&
    storedDeadline > nowMs &&
    storedDeadline - nowMs <= durationMs
  ) {
    return { deadline: storedDeadline, didReset: false };
  }
  return { deadline: nowMs + durationMs, didReset: true };
}

export function computeRemainingSeconds(
  deadlineMs: number,
  nowMs: number,
): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}

export function formatTimerParts(remainingSeconds: number): {
  minutes: string;
  seconds: string;
  formatted: string;
} {
  const safeSeconds = Math.max(0, Math.floor(remainingSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  const minutes = String(mins).padStart(2, '0');
  const seconds = String(secs).padStart(2, '0');
  return {
    minutes,
    seconds,
    formatted: `${minutes}:${seconds}`,
  };
}
