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

import { configureStore as configureMockStore } from 'redux-mock-store'
import {
  createEpicMiddleware,
  combineEpics,
}                         from 'redux-observable'

import {
  validateDuck,
}                     from '../../src/mod.ts'

import * as duck from './mod.ts'


validateDuck(duck)

test('ding -> dong', async () => {
  const epicMiddleware = createEpicMiddleware()
  /**
   * https://redux.js.org/recipes/writing-tests#async-action-creators
   */
  const mockStore = configureMockStore([epicMiddleware])

  const expectedActions = [
    { type: duck.types.DING },
    { type: duck.types.DONG },
  ]
  const store = mockStore()

  epicMiddleware.run(combineEpics(
    ...Object.values(duck.epics),
  ))

  store.dispatch(duck.actions.ding())

  assert.deepEqual(store.getActions(), expectedActions, 'should get the DONG after DING')
})
