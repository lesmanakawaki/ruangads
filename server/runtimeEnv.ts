let runtimeEnvOverrides: Record<string, string | undefined> | null = null;

/**
 * Sets per-request environment variables for serverless runtimes (such as
 * Cloudflare Pages Functions `context.env`) where `process.env` may not be
 * automatically populated.
 */
export function setRuntimeEnv(
  env: Record<string, unknown> | null | undefined,
): void {
  if (!env) {
    runtimeEnvOverrides = null;
    return;
  }

  const next: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string') {
      next[key] = value;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      next[key] = String(value);
    }
  }
  runtimeEnvOverrides = next;
}

export function readRuntimeEnv(name: string): string {
  const overrideVal = runtimeEnvOverrides?.[name];
  if (typeof overrideVal === 'string') {
    return overrideVal.trim();
  }

  const proc = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  const processVal = proc?.env?.[name];
  return typeof processVal === 'string' ? processVal.trim() : '';
}
