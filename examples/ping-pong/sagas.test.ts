/** Check the sagas contract. */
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
// import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * Huan(202109): disable saga
 *  See: https://github.com/huan/ducks/issues/4
 */
// import {
//   takeEvery,
//   put,
// }               from 'redux-saga/effects'

// import * as actions from './actions'
// import * as sagas   from './sagas'
// import * as types   from './types'

// import {
//   emitPong,
// }           from './sagas-helpers'

// test('pingSaga()', async () => {
//   assert.deepEqual(
//     sagas.pingSaga().next().value,
//     takeEvery(types.PING, emitPong),
//     'should not get emitPong without actions.ping()',
//   )
// })

// test('emitPong()', async () => {
//   assert.deepEqual(
//     emitPong().next().value,
//     put(actions.pong()),
//   )
// })

export {}
