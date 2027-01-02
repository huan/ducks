/** Run the same public contract in the native test runners and the browser consumer. */
import { test } from 'node:test'
import { verify } from './portable.ts'

test('portable package contract', { timeout: 10_000 }, verify)
