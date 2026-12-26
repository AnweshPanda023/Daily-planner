import { describe, expect, it } from 'vitest'
import netlifyToml from '../../netlify.toml?raw'
import redirects from '../../public/_redirects?raw'
import vercelJson from '../../vercel.json?raw'

describe('deployment configuration', () => {
  it('builds a static dist output for Vercel with SPA fallback and cache headers', () => {
    const config = JSON.parse(vercelJson) as {
      outputDirectory: string
      buildCommand: string
      rewrites: Array<{ destination: string }>
      headers: Array<{
        source: string
        headers: Array<{ key: string; value: string }>
      }>
    }

    expect(config.outputDirectory).toBe('dist')
    expect(config.buildCommand).toBe('npm run build')
    expect(config.rewrites.some((rule) => rule.destination === '/index.html')).toBe(
      true,
    )

    const cacheBySource = Object.fromEntries(
      config.headers.map((entry) => [
        entry.source,
        entry.headers.find((header) => header.key === 'Cache-Control')?.value,
      ]),
    )

    expect(cacheBySource['/index.html']).toContain('no-store')
    expect(cacheBySource['/sw.js']).toContain('no-store')
    expect(cacheBySource['/assets/(.*)']).toContain('immutable')
  })

  it('publishes dist on Netlify with SPA fallback and conservative PWA caching', () => {
    expect(netlifyToml).toContain('publish = "dist"')
    expect(netlifyToml).toContain('command = "npm run build"')
    expect(netlifyToml).toContain('to = "/index.html"')
    expect(netlifyToml).toContain('for = "/sw.js"')
    expect(netlifyToml).toContain('no-store')
    expect(netlifyToml).toContain('immutable')
    expect(netlifyToml).toContain('application/manifest+json')
    expect(redirects).toContain('/index.html')
  })
})
