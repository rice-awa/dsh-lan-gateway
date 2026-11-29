/**
 * Unit tests for the launch-token URL the shared-session relay exchanges.
 *
 * The entries arrive through `webserver/entry-url` from whichever plugins are
 * loaded, so the selection is a security boundary: only dsh's own `dsh web`
 * entry, only the exact loopback origin, and only a single token may steer the
 * exchange. The relay rebuilds the URL from its own base, so a provider cannot
 * redirect it anywhere else.
 */

import { describe, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import {
  launchUrlFromEntries,
  upstreamLaunchUrl,
  type UpstreamConnectionSurface,
} from '../src/index.ts'

const BASE = 'http://127.0.0.1:3080'

/** One contributed entry, by default the one dsh's own provider pushes. */
function entry(url: string, label = 'dsh web'): { label: string; url: string; open: boolean } {
  return { label, url, open: true }
}

describe('launchUrlFromEntries', () => {
  it('selects the loopback entry and rebuilds the URL from the base', () => {
    expect(launchUrlFromEntries(BASE, [entry(`${BASE}/?token=launch-token`)]))
      .toBe(`${BASE}/?token=launch-token`)
  })

  it('skips entries contributed under another label', () => {
    expect(launchUrlFromEntries(BASE, [
      entry(`${BASE}/?token=other`, 'dsh remote'),
      entry(`${BASE}/?token=launch-token`),
    ])).toBe(`${BASE}/?token=launch-token`)
  })

  it('skips an entry outside the loopback origin', () => {
    expect(launchUrlFromEntries(BASE, [entry('https://public.example/?token=launch-token')]))
      .toBeUndefined()
  })

  it('skips a non-root path or embedded credentials', () => {
    expect(launchUrlFromEntries(BASE, [entry(`${BASE}/app?token=launch-token`)])).toBeUndefined()
    expect(launchUrlFromEntries(BASE, [entry(`http://user:pass@127.0.0.1:3080/?token=t`)])).toBeUndefined()
    expect(launchUrlFromEntries(BASE, [entry(`http://user@127.0.0.1:3080/?token=t`)])).toBeUndefined()
  })

  it('requires exactly one non-empty token parameter', () => {
    expect(launchUrlFromEntries(BASE, [entry(`${BASE}/`)])).toBeUndefined()
    expect(launchUrlFromEntries(BASE, [entry(`${BASE}/?token=`)])).toBeUndefined()
    expect(launchUrlFromEntries(BASE, [entry(`${BASE}/?token=a&token=b`)])).toBeUndefined()
  })

  it('ignores malformed entries and a malformed base', () => {
    expect(launchUrlFromEntries(BASE, [entry('not a url')])).toBeUndefined()
    expect(launchUrlFromEntries('not a url', [entry(`${BASE}/?token=t`)])).toBeUndefined()
  })
})

describe('upstreamLaunchUrl', () => {
  it('prefers the legacy connection method when the base still exposes it', () => {
    const connection: UpstreamConnectionSurface = {
      authenticatedUrl: (base: string) => `${base}/?token=legacy`,
    }
    const ctx = fakeContext(() => [entry(`${BASE}/?token=from-event`)])
    expect(upstreamLaunchUrl(ctx, connection, 3080)).toBe(`${BASE}/?token=legacy`)
  })

  it('collects the entry event when the base no longer exposes the method', () => {
    const ctx = fakeContext(base => [entry(`${base}/?token=launch-token`)])
    expect(upstreamLaunchUrl(ctx, {}, 3080)).toBe(`${BASE}/?token=launch-token`)
  })
})

/**
 * A stand-in for the slice of `Context` the collector touches: the web server
 * service (as the event subject) and a synchronous emit that appends whatever
 * the test's provider contributes.
 */
function fakeContext(provider: (base: string) => Array<{ label: string; url: string; open: boolean }>): Context {
  return {
    webServer: {},
    emit(_source: unknown, event: string, base: string, entries: ReturnType<typeof entry>[]) {
      if (event === 'webserver/entry-url') entries.push(...provider(base))
    },
  } as unknown as Context
}
