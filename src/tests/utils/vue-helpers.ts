import { Page, Locator } from '@playwright/test';

export class VueHelpers {
  /**
   * Wait for Vue component to be mounted
   */
  static async waitForVueComponent(page: Page, componentName: string, timeout = 10000) {
    await page.waitForFunction(
      (name) => {
        const vueInstances = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.Vue?.prototype?.$root;
        if (!vueInstances) {
          // Try Vue 3
          const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
          if (app) {
            const findComponent = (instance: any, targetName: string): boolean => {
              if (!instance) return false;
              if (instance.$options?.name === targetName || instance.type?.name === targetName) {
                return true;
              }
              if (instance.$children) {
                for (const child of instance.$children) {
                  if (findComponent(child, targetName)) return true;
                }
              }
              return false;
            };
            return findComponent(app._instance, name);
          }
          return false;
        }
        return true;
      },
      componentName,
      { timeout }
    );
  }

  /**
   * Get Vue component data
   */
  static async getVueComponentData(page: Page, componentName: string): Promise<any> {
    return await page.evaluate((name) => {
      const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
      if (!app) return null;
      
      const findComponent = (instance: any, targetName: string): any => {
        if (!instance) return null;
        if (instance.$options?.name === targetName || instance.type?.name === targetName) {
          return instance.$data || instance.setupState;
        }
        if (instance.$children) {
          for (const child of instance.$children) {
            const result = findComponent(child, targetName);
            if (result) return result;
          }
        }
        if (instance.subTree?.children) {
          for (const child of instance.subTree.children) {
            const result = findComponent(child, targetName);
            if (result) return result;
          }
        }
        return null;
      };
      
      return findComponent(app._instance, name);
    }, componentName);
  }

  /**
   * Get Vue component props
   */
  static async getVueComponentProps(page: Page, componentName: string): Promise<any> {
    return await page.evaluate((name) => {
      const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
      if (!app) return null;
      
      const findComponent = (instance: any, targetName: string): any => {
        if (!instance) return null;
        if (instance.$options?.name === targetName || instance.type?.name === targetName) {
          return instance.$props || instance.props;
        }
        if (instance.$children) {
          for (const child of instance.$children) {
            const result = findComponent(child, targetName);
            if (result) return result;
          }
        }
        return null;
      };
      
      return findComponent(app._instance, name);
    }, componentName);
  }

  /**
   * Wait for Vue reactivity update
   */
  static async waitForVueReactivityUpdate(page: Page, timeout = 5000) {
    await page.waitForFunction(
      () => {
        // Vue updates are typically synchronous, but we wait for DOM updates
        return document.readyState === 'complete';
      },
      { timeout }
    );
    await page.waitForTimeout(100); // Small buffer for reactivity
  }

  /**
   * Wait for Vue Router navigation
   */
  static async waitForVueRouterNavigation(page: Page, targetPath?: string) {
    if (targetPath) {
      await page.waitForURL(`**${targetPath}`, { timeout: 10000 });
    }
    await page.waitForLoadState('networkidle');
    await this.waitForVueReactivityUpdate(page);
  }

  /**
   * Get Vue Router current route
   */
  static async getVueRouterRoute(page: Page): Promise<any> {
    return await page.evaluate(() => {
      const router = (window as any).__VUE_ROUTER__;
      if (router) {
        return {
          path: router.currentRoute.value?.path || router.currentRoute.path,
          name: router.currentRoute.value?.name || router.currentRoute.name,
          params: router.currentRoute.value?.params || router.currentRoute.params,
          query: router.currentRoute.value?.query || router.currentRoute.query,
        };
      }
      return {
        path: window.location.pathname,
        query: Object.fromEntries(new URLSearchParams(window.location.search)),
      };
    });
  }

  /**
   * Navigate using Vue Router
   */
  static async navigateWithVueRouter(page: Page, path: string) {
    await page.evaluate((path) => {
      const router = (window as any).__VUE_ROUTER__;
      if (router) {
        router.push(path);
      } else {
        window.location.href = path;
      }
    }, path);
    await this.waitForVueRouterNavigation(page, path);
  }

  /**
   * Find element by Vue component name
   */
  static getVueComponentLocator(page: Page, componentName: string, props?: Record<string, any>): Locator {
    // Try data-testid first (best practice)
    let locator = page.locator(`[data-testid="${componentName}"]`);
    
    // Fallback to component name in class or data attribute
    if (props) {
      const propsString = Object.entries(props)
        .map(([key, value]) => `[data-${key}="${value}"]`)
        .join('');
      locator = page.locator(`[data-component="${componentName}"]${propsString}`);
    }
    
    return locator;
  }

  /**
   * Wait for Vue async component to load
   */
  static async waitForVueAsyncComponent(page: Page, componentName: string, timeout = 10000) {
    await page.waitForFunction(
      (name) => {
        const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
        if (!app) return false;
        
        const findComponent = (instance: any, targetName: string): boolean => {
          if (!instance) return false;
          if (instance.$options?.name === targetName || instance.type?.name === targetName) {
            // Check if component is fully loaded (not in loading state)
            return !instance._isLoading;
          }
          if (instance.$children) {
            for (const child of instance.$children) {
              if (findComponent(child, targetName)) return true;
            }
          }
          return false;
        };
        
        return findComponent(app._instance, name);
      },
      componentName,
      { timeout }
    );
  }

  /**
   * Trigger Vue component method
   */
  static async triggerVueMethod(page: Page, componentName: string, methodName: string, ...args: any[]) {
    return await page.evaluate(
      ({ name, method, args }) => {
        const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
        if (!app) return null;
        
        const findComponent = (instance: any, targetName: string): any => {
          if (!instance) return null;
          if (instance.$options?.name === targetName || instance.type?.name === targetName) {
            return instance;
          }
          if (instance.$children) {
            for (const child of instance.$children) {
              const result = findComponent(child, targetName);
              if (result) return result;
            }
          }
          return null;
        };
        
        const component = findComponent(app._instance, name);
        if (component && typeof component[method] === 'function') {
          return component[method](...args);
        }
        if (component && component.$options?.methods?.[method]) {
          return component.$options.methods[method](...args);
        }
        return null;
      },
      { name: componentName, method: methodName, args }
    );
  }

  /**
   * Check if Vue component is rendered
   */
  static async isVueComponentRendered(page: Page, componentName: string): Promise<boolean> {
    return await page.evaluate((name) => {
      const app = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.apps?.[0];
      if (!app) return false;
      
      const findComponent = (instance: any, targetName: string): boolean => {
        if (!instance) return false;
        if (instance.$options?.name === targetName || instance.type?.name === targetName) {
          return true;
        }
        if (instance.$children) {
          for (const child of instance.$children) {
            if (findComponent(child, targetName)) return true;
          }
        }
        return false;
      };
      
      return findComponent(app._instance, name);
    }, componentName);
  }

  /**
   * Get Vuex store state
   */
  static async getVuexState(page: Page, module?: string): Promise<any> {
    return await page.evaluate((module) => {
      const store = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.store;
      if (!store) return null;
      const state = store.state;
      return module ? state[module] : state;
    }, module);
  }

  /**
   * Dispatch Vuex action
   */
  static async dispatchVuexAction(page: Page, action: string, payload?: any, module?: string) {
    return await page.evaluate(
      ({ action, payload, module }) => {
        const store = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.store;
        if (!store) return null;
        const actionPath = module ? `${module}/${action}` : action;
        return store.dispatch(actionPath, payload);
      },
      { action, payload, module }
    );
  }

  /**
   * Commit Vuex mutation
   */
  static async commitVuexMutation(page: Page, mutation: string, payload?: any, module?: string) {
    return await page.evaluate(
      ({ mutation, payload, module }) => {
        const store = (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__?.store;
        if (!store) return null;
        const mutationPath = module ? `${module}/${mutation}` : mutation;
        return store.commit(mutationPath, payload);
      },
      { mutation, payload, module }
    );
  }

  /**
   * Wait for Vue transition to complete
   */
  static async waitForVueTransition(page: Page, timeout = 3000) {
    await page.waitForFunction(
      () => {
        // Check for transition classes
        const transitioningElements = document.querySelectorAll('.v-enter-active, .v-leave-active, [class*="transition"]');
        return transitioningElements.length === 0;
      },
      { timeout }
    );
  }
}

