/** Exercise real store composition and rejection of malformed ducks without Node assertion imports. */
import { Api, type Duck, Ducks, validateDuck } from 'ducks'
import { Code, GError } from 'gerror'

/** A consumer can register the API duck, dispatch, and still detect invalid handlers. */
export function verify () {
  validateDuck(Api)
  const store = new Ducks({ sample: Api }).configureStore()
  store.dispatch(Api.actions.nop())
  if (!Object.hasOwn(store.getState(), 'ducks')) throw new Error('Duck state missing')
  const asyncAction = { request: Api.actions.nop, success: Api.actions.nop, failure: Api.actions.nop }
  validateDuck({ ...Api, actions: { asyncAction } })
  for (const invalid of [
    null,
    { ...Api, selectors: { invalid: null } },
    { ...Api, actions: { invalid: null } },
    { ...Api, actions: { invalid: Symbol('invalid') } },
    { ...Api, actions: { invalid: { request: Api.actions.nop } } },
    { ...Api, actions: { invalid: { ...asyncAction, cancel: false } } },
    { ...Api, types: { invalid: Symbol('invalid') } },
  ]) {
    try {
      validateDuck(invalid as unknown as Duck)
    } catch (error) {
      if (error instanceof GError && error.code === Code.InvalidArgument) continue
      throw error
    }
    throw new Error('Invalid duck was accepted')
  }
}
