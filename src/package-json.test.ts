/** Check the package json contract. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packageJson } from './package-json.ts'
test('package version is available', async () => {
  assert.equal(packageJson.name, 'ducks')
  assert.ok(packageJson.version)
})
