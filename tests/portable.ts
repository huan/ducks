/** Exercise real store composition and rejection of malformed ducks without Node assertion imports. */
import { Api, Ducks, validateDuck } from 'ducks'

/** A consumer can register the API duck, dispatch, and still detect invalid handlers. */
export function verify () {
  validateDuck(Api)
  const store = new Ducks({ sample: Api }).configureStore()
  store.dispatch(Api.actions.nop())
  if (!Object.hasOwn(store.getState(), 'ducks')) throw new Error('Duck state missing')
  try {
    validateDuck({ ...Api, selectors: { invalid: null as never } })
  } catch (error) {
    if (error instanceof Error && /selector/.test(error.message)) return
    throw error
  }
  throw new Error('Invalid selector was accepted')
}
