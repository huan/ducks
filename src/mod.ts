/** Expose the src public surface through one stable entry point. */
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
import {
  VERSION,
}               from './config.ts'
import {
  Ducks,
  nopReducer,
}               from './ducks/mod.ts'

import type { Duck } from './duck.ts'

import { validateDuck } from './validate-duck.ts'
import * as Api         from './api/mod.ts'

import { Bundle }             from './bundle.ts'

export type {
  Duck,
}
export {
  Api,
  Bundle,
  Ducks,
  nopReducer,
  validateDuck,
  VERSION,
}
