/**
 * Shared upstream session relay for session-capable dsh bases (>= 0.1.2).
 *
 * When dsh added browser-session authentication it stopped trusting a loopback
 * Host header alone: every `/api` request (and the remote WebSocket mux) must
 * now present a signed cookie bound to the authority it names
 * (`dsh-auth-<sha256(authority)>`), minted at the index route by exchanging the
 * process launch token. A reverse proxy that rewrites Host to loopback — which
 * is what this gateway does — therefore gets a 401 no matter how the Host is
 * forged. The gateway cannot mint that cookie itself (the signing secret lives
 * in dsh's credential provider), so it does exactly what a browser does: on the
 * loopback transport it visits the launch-token URL, keeps the Set-Cookie it
 * earns, and replays that one shared session on every request it forwards.
 *
 * Semantics match the pre-existing "single password = single operator" model:
 * whoever passes the gateway's own login rides this one upstream session. It is
 * not multi-user authorization, and upstream (which holds the secret) remains
 * the actual authority over what the session may do.
 *
 * Failed acquisition returns undefined when there is no held session. A
 * gateway configured with the relay then fails that request closed.
 *
 * @module @riceawa/dsh-lan-gateway/upstream-session
 */

import http from 'node:http'

/** The session-cookie name prefix upstream signs (`dsh-auth-<b64url(sha256)>`). */
const UPSTREAM_COOKIE_PREFIX = 'dsh-auth-'

/** A held session: the raw `name=value` and the epoch-millis it lapses. */
interface HeldCookie {
  header: string
  expiresAt: number
}

/**
 * The minimal shared-session contract the gateway consumes.
 *
 * Two methods, and deliberately no reader: a caller that needs the value
 * already holds the one `cookie()` returned, and a second way to read the
 * cache only invites the caller to skip the acquisition it just awaited.
 */
export interface UpstreamSession {
  /** The current `name=value`, re-acquiring when missing or stale. Never throws. */
  cookie(): Promise<string | undefined>
  /** Forget a session upstream rejected, so the next request re-acquires. */
  invalidate(): void
  /**
   * The most recent acquisition failure, or undefined after a success. For
   * status output only: never contains the launch URL, its token, or any part
   * of the session credential.
   */
  lastFailure?(): string | undefined
}

export interface UpstreamSessionRelayOptions {
  /** The loopback dsh port both the exchange and every forward target. */
  port: number
  /** A host[:port] to send as Host on the exchange (default `127.0.0.1:<port>`). */
  authority?: string
  /**
   * Returns the launch-token-carrying root URL for the upstream origin
   * (`http://127.0.0.1:<port>/?token=…`), or undefined when the upstream does
   * not expose one. Re-read on every acquisition so a fresh token after an
   * upstream restart is picked up.
   */
  authenticatedUrl: () => string | undefined
  /**
   * Optional low-frequency debug sink: one line per acquisition attempt,
   * exchange outcome, and invalidation. Every other failure path here is
   * silent by design (the relay never throws), which makes a mis-named cookie
   * or an unreachable upstream indistinguishable from "the base has no
   * browser sessions" — wire `ctx.logger` to make that visible.
   */
  log?: (message: string) => void
}

/** Split `name=value; Path=/; …` into the `name=value` request-Cookie fragment. */
function nameValueOnly(setCookie: string): string {
  const semi = setCookie.indexOf(';')
  return (semi === -1 ? setCookie : setCookie.slice(0, semi)).trim()
}

/**
 * The pathname of a URL, for logging. Never the whole URL: the authenticated
 * URL carries the launch token as a query parameter, and that token is a
 * bearer credential for the upstream harness.
 */
function pathOf(url: string): string {
  try {
    return new URL(url).pathname
  } catch {
    return '<unparseable>'
  }
}

/** The cookie name of a `Set-Cookie` string (`''` when it is malformed). */
function cookieNameOf(setCookie: string): string {
  const eq = setCookie.indexOf('=')
  return eq === -1 ? '' : setCookie.slice(0, eq).trim()
}

/**
 * Whether one `name=value` fragment of a request `Cookie` header names the
 * upstream session namespace, and so must be dropped before the relay's own
 * copy is appended. This is the *filter* rule: it matches the whole reserved
 * namespace, name only, whether or not the pair is a well-formed session.
 */
export function isUpstreamCookiePair(pair: string): boolean {
  return pair.trim().startsWith(UPSTREAM_COOKIE_PREFIX)
}

/**
 * Whether a `Set-Cookie` string is the upstream browser-session cookie. The
 * name upstream mints is `dsh-auth-<base64url(sha256(authority))>`: the prefix
 * is followed by the authority hash, never by `=` itself, so the test is a
 * prefix plus at least one character — matching on `dsh-auth-=` finds nothing
 * and silently relays every request anonymously.
 *
 * This is the *accept* rule, and it is stricter than {@link isUpstreamCookiePair}
 * on purpose: filtering drops a whole namespace the gateway owns, whereas
 * accepting a session has to recognize the one cookie upstream actually mints.
 * Both live here because this module owns the protocol fact; a consumer that
 * re-derives it is how the two rules drifted apart before.
 */
export function isUpstreamSessionCookie(setCookie: string): boolean {
  const name = cookieNameOf(setCookie)
  return name.startsWith(UPSTREAM_COOKIE_PREFIX) && name.length > UPSTREAM_COOKIE_PREFIX.length
}

/** Pull the Max-Age attribute (seconds) out of a Set-Cookie string, if any. */
function maxAgeSeconds(setCookie: string): number | undefined {
  const match = /\bMax-Age=(\d+)\b/i.exec(setCookie)
  return match === null ? undefined : Number(match[1])
}

/** The result of one token exchange. */
interface ExchangeResult {
  header: string
  expiresAt: number
}

/**
 * Perform the token exchange over loopback: GET the launch-token URL with the
 * upstream authority as Host, read the Set-Cookie the index route mints, and
 * return its `name=value` plus expiry (or undefined when the exchange failed
 * or no session cookie came back — e.g. an older base without browser
 * sessions).
 */
function exchange(
  url: string,
  authority: string,
  port: number,
  log: (message: string) => void,
): Promise<ExchangeResult | undefined> {
  return new Promise((resolve) => {
    let target: URL
    try {
      target = new URL(url)
    } catch {
      log('exchange: authenticatedUrl is not parseable')
      resolve(undefined)
      return
    }
    const request = http.request({
      host: '127.0.0.1',
      port,
      method: 'GET',
      path: `${target.pathname}${target.search}`,
      headers: { host: authority, accept: 'text/html' },
    }, (response) => {
      const setCookies = response.headers['set-cookie']
      response.resume() // drain so the socket can be reused
      if (setCookies === undefined) {
        log(`exchange ${target.pathname} -> ${response.statusCode} (no set-cookie)`)
        resolve(undefined)
        return
      }
      const all = Array.isArray(setCookies) ? setCookies : [setCookies]
      const raw = all.find(isUpstreamSessionCookie)
      if (raw === undefined) {
        // Name what did come back: a missing session cookie is otherwise
        // indistinguishable from an upstream that mints a differently-named one.
        const names = all.map(cookieNameOf).filter((name) => name !== '')
        log(`exchange ${target.pathname} -> ${response.statusCode} (no ${UPSTREAM_COOKIE_PREFIX}* cookie; got: ${names.join(', ') || 'none'})`)
        resolve(undefined)
        return
      }
      const header = nameValueOnly(raw)
      const maxAge = maxAgeSeconds(raw)
      log(`exchange ${target.pathname} -> ${response.statusCode} (got ${cookieNameOf(raw)}, maxAge=${maxAge ?? 'n/a'})`)
      resolve({ header, expiresAt: Date.now() + (maxAge ?? 0) * 1000 })
    })
    request.on('error', (error: Error) => {
      log(`exchange error: ${error.message}`)
      resolve(undefined)
    })
    request.setTimeout(5000, () => {
      log('exchange timeout (5s)')
      request.destroy(new Error('upstream-session exchange timeout'))
    })
    request.end()
  })
}

/**
 * A cached {@link UpstreamSession} acquired through the launch-token exchange.
 * Acquisition runs at most once concurrently and the result is cached until it
 * nears expiry or {@link invalidate} is called.
 */
export class UpstreamSessionRelay implements UpstreamSession {
  private readonly port: number
  private readonly authority: string
  private readonly authenticatedUrl: () => string | undefined
  private readonly log: (message: string) => void
  private held: HeldCookie | undefined
  private inflight: Promise<string | undefined> | undefined
  /**
   * Why the last acquisition produced no fresh session. Kept so status output
   * can distinguish "relay attached" from "relay attached but every exchange
   * fails". Deliberately a coarse reason, never a URL or a credential.
   */
  private failure: string | undefined

  constructor(options: UpstreamSessionRelayOptions) {
    this.port = options.port
    this.authority = options.authority ?? `127.0.0.1:${options.port}`
    this.authenticatedUrl = options.authenticatedUrl
    this.log = options.log ?? (() => { /* no debug sink configured */ })
  }

  /** Whether the held session is still comfortably inside its lifetime. */
  private fresh(): boolean {
    const held = this.held
    if (held === undefined) return false
    // Refresh up to a minute before the cookie actually lapses so a slow
    // request is never rejected mid-flight by an expiring session.
    return Date.now() < held.expiresAt - 60_000
  }

  /**
   * Write one log line, swallowing a failing sink. `cookie()` documents that it
   * never throws; a logger that throws must not turn a failed acquisition into
   * an unhandled rejection, which is exactly how a missing provider used to
   * take the host web process down.
   */
  private logLine(message: string): void {
    try {
      this.log(message)
    } catch {
      /* a broken sink must not change relay behaviour */
    }
  }

  invalidate(): void {
    if (this.held !== undefined) this.logLine('invalidating held session (upstream rejected it)')
    this.held = undefined
  }

  lastFailure(): string | undefined {
    return this.failure
  }

  async cookie(): Promise<string | undefined> {
    if (this.fresh()) return this.held?.header
    return this.acquire()
  }

  private acquire(): Promise<string | undefined> {
    if (this.inflight !== undefined) return this.inflight
    const pending = this.doExchange()
      .catch(() => {
        // Provider errors may contain the full launch URL. Never log them.
        this.failure = 'launch URL provider threw'
        this.logLine('upstream session acquisition threw; keeping current session')
        return this.held?.header
      })
      .finally(() => { this.inflight = undefined })
    this.inflight = pending
    return pending
  }

  private async doExchange(): Promise<string | undefined> {
    const url = this.authenticatedUrl()
    if (url === undefined) {
      // The launch URL is transiently unavailable (e.g. the connection service
      // is mid-restart). Keep whatever is held: returning undefined here would
      // forward with no cookie at all and draw a 401 upstream, which is worse
      // than riding a session that is probably still valid.
      this.failure = 'launch URL unavailable'
      this.logLine('authenticatedUrl() returned undefined; keeping current session')
      return this.held?.header
    }
    // Log only the path: the URL carries the launch token in its query string,
    // and that token is a bearer credential for the upstream harness.
    this.logLine(`acquiring session from ${pathOf(url)}`)
    const result = await exchange(url, this.authority, this.port, message => this.logLine(message))
    if (result !== undefined) {
      this.held = result
      this.failure = undefined
      this.logLine('session acquired and cached')
    } else {
      this.failure = 'token exchange produced no session'
      this.logLine('exchange failed; keeping current session')
    }
    // On a transient failure keep whatever session is still held rather than
    // dropping to anonymous.
    return this.held?.header
  }
}
