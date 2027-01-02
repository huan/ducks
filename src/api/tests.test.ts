/** Check the tests contract. */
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

import {
  createStore,
}                         from 'redux'

import {
  validateDuck,
}                     from '../mod.ts'

import * as duck from './mod.ts'

validateDuck(duck)

test('nop', async () => {
  const store = createStore(duck.default)

  let nop = duck.selectors.getNop(store.getState())()
  assert.ok(!nop, 'should be undefined')

  store.dispatch(duck.actions.nop())

  nop = duck.selectors.getNop(store.getState())()
  assert.ok(!nop, 'should be undefined after nop')
})

test('operations', async () => {
  const store = createStore(duck.default)

  duck.operations.nop(store.dispatch)()

  const nop = duck.selectors.getNop(store.getState())()
  assert.ok(!nop, 'should be undefined after operations.nop(store)()')
})
