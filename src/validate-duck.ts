/** Reject invalid duck handlers before middleware registration. */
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
import { Code, GError } from 'gerror'
import type { Duck } from './duck.ts'

export interface MapObject {
  [key: string]: any,
}

/** Validate at the boundary before Redux installs user-supplied handlers. */
function check (valid: unknown, message: string): asserts valid {
  if (!valid) throw new GError(message, { code: Code.InvalidArgument })
}

/** Action and handler maps use named properties, including on ESM namespace objects. */
function isMap (value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** An asynchronous creator has three required stages and an optional cancellation handler. */
function validateAction (action: unknown) {
  if (typeof action === 'function') return
  check(isMap(action), 'Expected an action creator or an async action map')
  for (const key of ['request', 'success', 'failure']) {
    check(typeof action[key] === 'function', 'Expected an async action handler for ' + key)
  }
  for (const [key, handler] of Object.entries(action)) {
    check(['request', 'success', 'failure', 'cancel'].includes(key), 'Unknown async action stage ' + key)
    if (key === 'cancel' && handler === undefined) continue
    check(typeof handler === 'function', 'Expected an async action handler for ' + key)
  }
}

/** Reject malformed handler maps consistently, even when called from JavaScript. */
function validateDuck <D extends Duck> (duck: D, debug = false) {
  check(isMap(duck), 'Expected a duck object')
  check(isMap(duck.actions), 'Expected a map of action creators')
  for (const [name, action] of Object.entries(duck.actions)) {
    if (debug) console.info('Validating action ' + name)
    validateAction(action)
  }
  check(typeof duck.default === 'function', 'Expected a reducer as the default export')
  for (const name of ['operations', 'selectors', 'types', 'middlewares', 'epics', 'sagas'] as const) {
    const handlers = duck[name]
    if (handlers === undefined) continue
    check(isMap(handlers), 'Expected a map for ' + name)
    for (const handler of Object.values(handlers)) {
      if (name === 'types') {
        check(typeof handler === 'string', 'Expected a string action type')
        continue
      }
      check(typeof handler === 'function', 'Expected a function in ' + name)
      if (name === 'middlewares') validateMiddlewareType(handler)
      if (name === 'epics') validateEpicType(handler)
      if (name === 'sagas') validateSagaType(handler)
    }
  }
  if (duck.setDucks !== undefined) {
    check(typeof duck.setDucks === 'function', 'Expected a setDucks function')
    check(duck.setDucks.length === 1, 'setDucks() should take one Ducks instance')
  }
}

/** Keep the Ducks naming and arity checks used during middleware composition. */
function validateMiddlewareType (middleware: (...args: any[]) => any) {
  check(middleware.length === 1, 'Middleware should accept one argument')
  check(/Middleware$/.test(middleware.name), 'middleware should be named as xxxMiddleware (ends with `Middleware`)')
}

/** Identify named sagas during registration. */
function validateSagaType (saga: (...args: any[]) => any) {
  check(/Saga$/.test(saga.name), 'saga should be named as xxxSaga (ends with `Saga`)')
}

/** Identify named epics during registration. */
function validateEpicType (epic: (...args: any[]) => any) {
  check(/Epic$/.test(epic.name), 'epic should be named as xxxEpic (ends with `Epic`)')
}

export {
  validateDuck,
}
