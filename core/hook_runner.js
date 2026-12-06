// Bounded runner for plugin all/before hooks.
// A slow external request must not hold the main WhatsApp command dispatcher forever.

const active = new Map()
const cooldownUntil = new Map()
const lastWarning = new Map()
const MAX_TRACKED = 5000

function prune(now) {
  if (cooldownUntil.size <= MAX_TRACKED && lastWarning.size <= MAX_TRACKED) return
  for (const [key, until] of cooldownUntil) if (until <= now) cooldownUntil.delete(key)
  for (const [key, at] of lastWarning) if (now - at > 10 * 60_000) lastWarning.delete(key)
}

export async function runPluginHook({
  conn,
  pluginName,
  hookName,
  hook,
  message,
  args = [],
  timeoutMs = 1000,
  cooldownMs = 5000
}) {
  if (typeof hook !== 'function') return { status: 'skipped' }

  const now = Date.now()
  prune(now)
  const socketId = conn?.user?.jid || conn?.user?.id || 'socket'
  const chatId = message?.chat || message?.key?.remoteJid || 'unknown-chat'
  const cooldownKey = `${socketId}|${hookName}|${pluginName}|${chatId}`
  const eventId = message?.key?.id || message?.id || message?.messageTimestamp || now
  const key = `${cooldownKey}|${eventId}`

  if (active.has(key)) return { status: 'busy' }
  if ((cooldownUntil.get(cooldownKey) || 0) > now) return { status: 'cooldown' }
  // Bound memory if a third-party hook never settles. Refuse new unique hooks
  // rather than letting an unbounded active map grow over the lifetime of the bot.
  if (active.size >= MAX_TRACKED) return { status: 'busy', reason: 'active-hook-cap' }

  const started = Date.now()
  const task = Promise.resolve().then(() => hook.apply(conn, args))
  active.set(key, task)

  // Clear the active marker only when the original hook actually settles,
  // even when the dispatcher itself has already timed out.
  const cleanup = () => {
    if (active.get(key) === task) active.delete(key)
  }
  task.then(cleanup, cleanup)

  let timer
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => resolve({ status: 'timeout' }), Math.max(50, timeoutMs))
    timer.unref?.()
  })

  const outcome = await Promise.race([
    task.then(value => ({ status: 'ok', value }), error => ({ status: 'error', error })),
    timeout
  ])
  clearTimeout(timer)

  const duration = Date.now() - started
  if (outcome.status === 'timeout') {
    cooldownUntil.set(cooldownKey, Date.now() + cooldownMs)
    const last = lastWarning.get(cooldownKey) || 0
    if (Date.now() - last > 60_000) {
      lastWarning.set(cooldownKey, Date.now())
      console.warn(`[HOOK TIMEOUT] ${pluginName}.${hookName} took longer than ${timeoutMs}ms; skipped for dispatcher (${chatId})`)
    }
    return { status: 'timeout', duration }
  }

  if (outcome.status === 'error') {
    console.error(`[HOOK ERROR] ${pluginName}.${hookName}:`, outcome.error?.stack || outcome.error)
    return { status: 'error', duration, error: outcome.error }
  }

  if (duration > 700) {
    const last = lastWarning.get(cooldownKey) || 0
    if (Date.now() - last > 60_000) {
      lastWarning.set(cooldownKey, Date.now())
      console.warn(`[HOOK SLOW] ${pluginName}.${hookName} took ${duration}ms (${chatId})`)
    }
  }
  return { status: 'ok', value: outcome.value, duration }
}
