/** Bundle the public consumer with browser resolution and execute it without Node globals or runtime aliases. */
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const fixture = resolve(process.argv[2] ?? 'tests/portable.ts')
const bundle = await build({
  entryPoints: [fixture],
  platform: 'browser',
  bundle: true,
  format: 'esm',
  write: false,
  keepNames: true,
})
const browser = await chromium.launch({
  executablePath: process.env['CHROME_BIN'] || undefined,
  channel: process.env['CHROME_BIN'] ? undefined : 'chrome',
})
try {
  const page = await browser.newPage()
  // A secure origin enables the same Web Crypto APIs as a deployed HTTPS application.
  await page.route('https://test.invalid/**', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Contract</title>',
  }))
  await page.goto('https://test.invalid/')
  await page.evaluate(async source => {
    if ('process' in globalThis || 'Buffer' in globalThis) throw new Error('Unexpected Node globals')
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      const { verify } = await import(url)
      await verify()
    } finally {
      URL.revokeObjectURL(url)
    }
  }, bundle.outputFiles[0]!.text)
  console.info('Chromium contract passed:', fixture)
} finally {
  await browser.close()
}
