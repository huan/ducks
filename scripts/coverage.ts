/** Keep separate measured line-coverage floors for Node and Deno. Never average the two runtimes. */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const runtime = process.argv[2]
if (runtime !== 'node' && runtime !== 'deno') throw new Error('Expected node or deno')
const dir = 'coverage/' + runtime
rmSync(dir, { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const options = { timeout: 180_000, encoding: 'utf8', maxBuffer: 16_000_000 } as const
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
let lcov: string
if (runtime === 'node') {
  const files = pkg.scripts['test:unit'].match(/"[^"]+"/g)?.map((s: string) => s.slice(1, -1))
  if (!files?.length) throw new Error('Missing test patterns')
  lcov = execFileSync(process.execPath, ['--test', '--test-concurrency=4', '--test-timeout=20000',
    '--experimental-test-coverage', '--test-coverage-include=src/**/*.ts', '--test-coverage-include-all',
    '--test-reporter=lcov', ...files], options)
} else {
  const args = pkg.scripts['test:unit:deno'].split(' ').slice(2)
  execFileSync('deno', ['test', '--coverage=' + dir, ...args], { ...options, stdio: 'inherit' })
  lcov = execFileSync('deno', ['coverage', '--lcov', dir], options)
}
writeFileSync(dir + '/lcov.info', lcov)
let hit = 0
let total = 0
let include = false
for (const line of lcov.split('\n')) {
  if (line.startsWith('SF:')) {
    const source = line.slice(3)
    const path = relative('.', source.startsWith('file:') ? fileURLToPath(source) : source)
    include = path.startsWith('src/') && !path.endsWith('.test.ts')
  }
  if (include && line.startsWith('DA:')) {
    total++
    if (Number(line.split(',')[1]) > 0) hit++
  }
}
const minimum = JSON.parse(readFileSync('.github/coverage-baselines/' + runtime + '.' + pkg.name + '.json', 'utf8')).lines
console.info(runtime, hit, '/', total, 'minimum', minimum + '%')
if (!total || hit * 100 < minimum * total) throw new Error('Coverage below baseline or no production code measured')
