/** Test an installed tarball in a fresh project, outside the checkout's dependency search path. */
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const cwd = mkdtempSync(join(tmpdir(), 'packed-'))
const npm = process.env['npm_execpath']!
const original = readFileSync('package.json', 'utf8')
const pkg = JSON.parse(original)
const fixture = join(cwd, 'portable.ts')
const options = { cwd, timeout: 180_000, stdio: 'inherit' } as const
try {
  const result = execFileSync(process.execPath, [npm, 'pack', '--silent', '--pack-destination', cwd], {
    timeout: 120_000, encoding: 'utf8',
  })
  assert.equal(readFileSync('package.json', 'utf8'), original)
  const archive = result.trim().split('\n').at(-1)!
  const manifest = { private: true, type: 'module', overrides: pkg.overrides }
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest))
  copyFileSync('tests/portable.ts', fixture)
  writeFileSync(join(cwd, 'check.ts'), "import { verify } from './portable.ts'\nawait verify()\n")
  const peers = Object.keys(pkg.peerDependencies ?? {}).map(name =>
    name + '@' + (pkg.devDependencies[name] ?? pkg.peerDependencies[name]),
  )
  execFileSync(process.execPath, [npm, 'install', '--no-audit', '--no-fund', './' + archive, ...peers], options)
  const root = join(cwd, 'node_modules', pkg.name)
  const installed = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.deepEqual(Object.keys(installed.exports['.']), ['types', 'browser', 'node', 'default'])
  for (const [path, targets] of Object.entries<Record<string, string>>(installed.exports)) {
    for (const [key, target] of Object.entries(targets)) {
      assert.ok(existsSync(join(root, target)), target)
      assert.ok(target.endsWith(key === 'types' ? '.d.ts' : '.js'), target)
    }
    const specifier = pkg.name + path.slice(1)
    execFileSync(process.execPath, ['--input-type=module', '-e', 'await import(' + JSON.stringify(specifier) + ')'], options)
  }
  execFileSync(process.execPath, ['check.ts'], options)
  execFileSync('deno', ['run', '--no-check', '--node-modules-dir=manual', '--allow-env', '--allow-read', 'check.ts'], options)
  execFileSync(process.execPath, ['scripts/browser.ts', fixture], { timeout: 60_000, stdio: 'inherit' })
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
