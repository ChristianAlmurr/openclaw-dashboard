import { homedir } from 'os'
import { join } from 'path'

function expandHome(p: string): string {
  return p === '~' || p.startsWith('~/') ? join(homedir(), p.slice(1)) : p
}

/** Defaults documented in the README, applied when the variable is unset. */
const DEFAULTS: Record<string, () => string> = {
  WORKSPACE_PATH: () => join(process.env.OPENCLAW_HOME || '~/.openclaw', 'workspace'),
  OPENCLAW_BIN: () => 'openclaw',
}

/**
 * Safely retrieve a required environment variable at runtime.
 * Call inside functions (not at module top level) so imports don't crash during build/test.
 */
export function requireEnv(name: string): string {
  const value = process.env[name] || DEFAULTS[name]?.()
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
      `See .env.example for configuration.`
    )
  }
  return name === 'WORKSPACE_PATH' ? expandHome(value) : value
}

/** OpenClaw gateway port -- reads OPENCLAW_GATEWAY_PORT, defaults to 18789. */
export function gatewayPort(): number {
  return parseInt(process.env.OPENCLAW_GATEWAY_PORT || '18789', 10)
}

/** OpenClaw gateway base URL for the OpenAI-compatible API (e.g. http://localhost:18789/v1). */
export function gatewayBaseUrl(): string {
  return `http://localhost:${gatewayPort()}/v1`
}
