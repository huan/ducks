/** Check the mod contract. */
/**
 *   Ducks - https://github.com/huan/ducks
 *
 *   @copyright 2020 Huan LI (李卓桓) <https://github.com/huan>
 *
 *   Licensed under the Apache License, Version 2.0 (the "License");
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the License at
 *
 *       http://www.apache.org/licenses/LICENSE-2.0
 *
 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 *
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import * as ducks from './mod.ts'

test('ducks exports', async () => {
  assert.ok(ducks.Api, 'export Api')
  assert.ok(ducks.Ducks, 'export Ducks')
  assert.ok(ducks.VERSION, 'export VERSION')
  assert.ok(ducks.nopReducer, 'export nopReducer')
  assert.ok(ducks.validateDuck, 'export validateDuck')
})
