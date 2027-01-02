/** Compose duck reducers and install middleware in a single Redux store. */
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
import { GError } from 'gerror'
import {
  type StoreEnhancer,
  compose,
  type Middleware,
  type Store,
  applyMiddleware,
  type Reducer,
  createStore,
}                         from 'redux'

import type {
  Epic,
  EpicMiddleware,
}                         from 'redux-observable'
import {
  createEpicMiddleware,
  combineEpics,
}                         from 'redux-observable'
import type {
  Saga,
  SagaMiddleware,
}                         from 'redux-saga'

import {
  DUCKS_NAMESPACE,
  VERSION,
}                     from '../config.ts'

import {
  Bundle,
}                     from '../bundle.ts'

import type {
  Duck,
  DucksMapObject,
}                     from '../duck.ts'

import { combineDuckery }   from './combine-duckery.ts'
import { insertReducers }   from './insert-reducers.ts'
import { nopReducer }      from './nop-reducer.ts'

export type BundlesMapObject <A extends DucksMapObject> = {
  [key in keyof A]: Bundle<A[key]>
}

/** Install a set of duck modules in a Redux store. */
class Ducks <A extends DucksMapObject> {

  static VERSION = VERSION

  protected readonly duckery: A
  protected _store?: Store
  /** Return the bound store, rejecting access before initialization. */
  get store (): Store {
    if (this._store) {
      return this._store
    }

    throw new GError([
      'NO STORE',
      'Ducks need to either call configureStore()',
      ' or enhancer() to initialize the Redux store.',
    ].join('\n'))
  }

  protected bundles: BundlesMapObject<A>

  protected asyncMiddlewares: {
    epicMiddleware?: EpicMiddleware<any>,
    sagaMiddleware?: SagaMiddleware,
  }

  protected get reducer () {
    return combineDuckery(this.duckery)
  }

  protected get middlewares (): Middleware[] {
    const middlewareList = Object.values(this.duckery)
      .map(duck => duck.middlewares)
      .filter(Boolean)
      .map(middlewares => Object.values(middlewares!))
      .flat()

    return middlewareList
  }

  /**
   * Construct a `Ducks` manager for managing the Duck(s)
   *
   * @param duckery is a `DucksMapObject` which:
   *  1. key is the reducer key (namespace)
   *  2. value is a `Duck` instance
   */
  constructor (
    duckery: A,
  ) {
    this.duckery = duckery
    if (Object.keys(duckery).length <= 0) {
      throw new GError('You need to provide at least one duck for the duckery')
    }
    this.asyncMiddlewares = {}

    /**
     * Huan(202006): Binding the Duck in Ducks to Ducks,
     *  so that the Duck can use other Duck modules (if needed)
     */
    Object.values(duckery).forEach(
      duck => duck.setDucks && duck.setDucks(this),
    )

    this.bundles = Object.entries(duckery).reduce((b, [ns, duck]) => ({
      ...b,
      [ns]: new Bundle(duck),
    }), {} as BundlesMapObject<A>)
  }

  /**
   * Return all Ducks
   */
  ducksify (): BundlesMapObject<A>
  /**
   * Return the Duck of `namespace`
   * @param namespace
   */
  ducksify <NS extends keyof A> (namespace: NS): Bundle<A[NS]>
  /**
   * Return the Bundle of `duck`
   * @param duck
   */
  ducksify <NS extends keyof A> (duck: A[NS]): Bundle<A[NS]>

  ducksify (nsOrDuck?: string | Duck): BundlesMapObject<A> | Bundle {
    if (typeof nsOrDuck === 'undefined') {
      return this.bundles
    }

    if (typeof nsOrDuck === 'string') {
      if (nsOrDuck in this.duckery) {
        return this.bundles[nsOrDuck as keyof A]
      }
      throw new GError('Ducks can not found the bundle for the namespace: ' + nsOrDuck)
    }

    if (typeof nsOrDuck === 'object') {
      const namespaceList = Object.keys(this.duckery)
        .filter(ns => this.duckery[ns] === nsOrDuck)

      if (namespaceList[0]) {
        return this.ducksify(namespaceList[0])
      }
      throw new GError('Duck not found: ' + JSON.stringify(nsOrDuck))
    }

    throw new GError('unknown param: ' + nsOrDuck)
  }

  enhancer (): ReturnType<Ducks<A>['duckeryEnhancer']> {
    if (!this.asyncMiddlewares.epicMiddleware) {
      if (this.getRootEpic()) {
        this.asyncMiddlewares.epicMiddleware = createEpicMiddleware()
      }
    }
    if (!this.asyncMiddlewares.sagaMiddleware) {
      if (this.getRootSaga()) {
        /**
         * Huan(202109): disable saga
         *  See: https://github.com/huan/ducks/issues/4
         */
        throw new GError('saga is disabled. See: https://github.com/huan/ducks/issues/4')
      }
    }

    const asyncMiddlewareList = Object.values(this.asyncMiddlewares).filter(Boolean) as Middleware[]

    return compose(
      /**
       * Huan(202005):
       *  the `this.duckeryEnhancer()` should be put before applyMiddleware
       *  (to initiate asyncMiddlewares before storeEnhancer)
       */
      this.duckeryEnhancer(),

      applyMiddleware(
        ...asyncMiddlewareList,
        ...this.middlewares,
      ),
    )
  }

  /**
   * 1. Add Ducks Reducers to Store
   * 2. Bind Store to Ducks
   */
  protected duckeryEnhancer () {

    const enhancer: StoreEnhancer<
      {},
      ReturnType<
        Ducks<A>['reducer']
      >
    > = storeCreator => (reducer: Reducer<any, any>, preloadedState: any) => {

      const newReducer = insertReducers(
        reducer,
        {
          [DUCKS_NAMESPACE]: this.reducer as any, // Huan(202005) FIXME: any ?
        },
      )

      // FIXME: any
      const store = storeCreator<any, any>(
        newReducer,
        preloadedState,
      )

      this.initializeDucks(store)

      return store
    }

    return enhancer

  }

  /**
   * A convenience way to initialize your store with Ducks with default settings.
   *
   * `ducks.configureStore()` only supports creating a store with Ducks.
   *
   * If you want to create a store that with other `reducer` and `enhances` (or `middlewares`),
   * please use `createStore()` from `redux` module instead of this one.
   *
   * @param preloadedState
   */
  configureStore (
    preloadedState?: {
      [DUCKS_NAMESPACE]: ReturnType<Ducks<A>['reducer']>,
    },
  ) {
    if (this._store) {
      throw new GError('Ducks can be only configureStore() for once! If you need another store, you can create another Ducks to fullfil your needs.')
    }

    /**
     * this._store will be set inside the `enhancer()` function
     */
    const store = createStore(
      nopReducer,
      preloadedState,
      this.enhancer(),
    )
    return store
  }

  /**
   * Initialize ducks
   */
  protected getRootEpic (): undefined | Epic {
    const epics = Object.values(this.duckery)
      .map(duck => duck.epics)
      .filter(Boolean)
      .map(epics => Object.values(epics!))
      .flat()

    if (epics.length <= 0) {
      return undefined
    }

    /**
     * Load Epics Combinator
     *
     *  We are using `require` at here because we will only load `redux-observable` module when we need it
     *  TODO: does it possible to use a `await import(redux-observable)` here?
     */
    return combineEpics(...epics) as Epic
  }

  protected getRootSaga (): undefined | Saga {
    const sagas = Object.values(this.duckery)
      .map(duck => duck.sagas)
      .filter(Boolean)
      .map(sagas => Object.values(sagas!))
      .flat()

    if (sagas.length <= 0) {
      return undefined
    }

    /**
     * Load Saga Effects
     *
     *  We are using `require` at here because we will only load `redux-saga` module when we need it
     */

    /**
     * Huan(202109): disable saga
     *  See: https://github.com/huan/ducks/issues/4
     */


    // return function * rootSaga () {
    //   yield effects.all(
    //     sagas.map(
    //       saga => saga()
    //     )
    //   )
    // } as Saga
    throw new GError('Saga is disabled. See: https://github.com/huan/ducks/issues/4')
  }

  protected initializeDucks (store: Store<any, any>) {
    if (this._store) {
      throw new GError('store has already initialized')
    }
    this._store = store

    /**
     * Configure Duck
     */
    Object.keys(this.duckery).forEach((namespace: keyof A) => {
      // console.info('initializeDucks() namespace', namespace)
      // console.info('initializeDucks() state', this.store.getState())
      this.bundles[namespace].setStore(store)

      if (typeof namespace === 'number' || typeof namespace === 'symbol') {
        throw new GError('namespace must be string: found type ' + typeof namespace + ': ' + String(namespace))
      }
      this.bundles[namespace].setNamespaces(DUCKS_NAMESPACE, namespace)
    })

    /**
     * Run Epic
     */
    const rootEpic = this.getRootEpic()
    if (rootEpic) {
      const epicMiddleware = this.asyncMiddlewares.epicMiddleware
      if (!epicMiddleware) {
        throw new GError('epicMiddleware is required but not found in the this.asyncMiddlewares.')
      }
      epicMiddleware.run(rootEpic)
    }

    /**
     * Run Saga
     */
    const rootSaga = this.getRootSaga()
    if (rootSaga) {
      const sagaMiddleware = this.asyncMiddlewares.sagaMiddleware
      if (!sagaMiddleware) {
        throw new GError('sagaMiddleware is required but not found in the this.asyncMiddlewares.')
      }
      sagaMiddleware.run(rootSaga)
    }
  }

}

export {
  Ducks,
}
