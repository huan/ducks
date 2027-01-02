/** Map source entry points to the compiled package without leaving the checkout in release mode. */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname } from 'node:path'

const file = 'package.json'
const backup = '.manifest-backup.json'
const mode = process.argv[2]

/** npm packs Git dependencies from a temporary clone using prepare alone. Never rewrite a linked checkout. */
function isGitPack () {
  const cwd = process.cwd()
  return process.env['npm_package_resolved'] === cwd
    && basename(dirname(cwd)) === 'tmp'
    && basename(cwd).startsWith('git-clone')
}

/** All exposed modules share the same platform-independent implementation. */
function compiled (source: string) {
  const manifest = JSON.parse(source)
  for (const targets of Object.values<Record<string, string>>(manifest.exports)) {
    for (const [key, path] of Object.entries(targets)) {
      if (!path.startsWith('./src/') || !path.endsWith('.ts')) throw new Error('Unexpected export ' + path)
      const target = './dist/esm/' + path.slice(2, -3) + (key === 'types' ? '.d.ts' : '.js')
      if (!existsSync(target)) throw new Error('Missing output ' + target)
      targets[key] = target
    }
  }
  manifest.types = manifest.exports['.'].types
  return JSON.stringify(manifest, null, 2) + '\n'
}

/** Replace atomically, preserving an interrupted pack's backup when the manifest has since changed. */
function replace (body: string) {
  const tmp = file + '.' + process.pid
  writeFileSync(tmp, body, { flag: 'wx' })
  renameSync(tmp, file)
}

if (mode === 'pack' || mode === 'restore' || (mode === 'git' && isGitPack())) {
  if (existsSync(backup)) {
    const original = readFileSync(backup, 'utf8')
    const current = readFileSync(file, 'utf8')
    if (current !== original && current !== compiled(original)) throw new Error('Manifest changed during pack. Review ' + backup)
    if (current !== original) replace(original)
    unlinkSync(backup)
  }
  if (mode !== 'restore') {
    if (mode === 'git') {
      execFileSync(process.execPath, [process.env['npm_execpath']!, 'run', 'build'], { stdio: 'inherit', timeout: 120_000 })
    }
    const original = readFileSync(file, 'utf8')
    const output = compiled(original)
    writeFileSync(backup, original, { flag: 'wx' })
    replace(output)
  }
}
