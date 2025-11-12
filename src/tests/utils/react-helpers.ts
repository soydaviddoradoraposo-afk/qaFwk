import { Page, Locator } from '@playwright/test';

export class ReactHelpers {
  /**
   * Wait for React component to be mounted
   */
  static async waitForReactComponent(page: Page, componentName: string, timeout = 10000) {
    await page.waitForFunction(
      (name) => {
        const reactFiber = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.currentDispatcherRef?.current;
        if (!reactFiber) return false;
        
        // Search for component in React tree
        const findComponent = (fiber: any, targetName: string): boolean => {
          if (!fiber) return false;
          if (fiber.type?.name === targetName || fiber.type?.displayName === targetName) {
            return true;
          }
          if (fiber.child) {
            if (findComponent(fiber.child, targetName)) return true;
          }
          if (fiber.sibling) {
            if (findComponent(fiber.sibling, targetName)) return true;
          }
          return false;
        };
        
        return findComponent(reactFiber, name);
      },
      componentName,
      { timeout }
    );
  }

  /**
   * Get React component props
   */
  static async getReactComponentProps(page: Page, componentName: string): Promise<any> {
    return await page.evaluate((name) => {
      const reactFiber = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.currentDispatcherRef?.current;
      if (!reactFiber) return null;
      
      const findComponent = (fiber: any, targetName: string): any => {
        if (!fiber) return null;
        if (fiber.type?.name === targetName || fiber.type?.displayName === targetName) {
          return fiber.memoizedProps || fiber.pendingProps;
        }
        if (fiber.child) {
          const result = findComponent(fiber.child, targetName);
          if (result) return result;
        }
        if (fiber.sibling) {
          const result = findComponent(fiber.sibling, targetName);
          if (result) return result;
        }
        return null;
      };
      
      return findComponent(reactFiber, name);
    }, componentName);
  }

  /**
   * Wait for React state update
   */
  static async waitForReactStateUpdate(page: Page, timeout = 5000) {
    await page.waitForFunction(
      () => {
        return (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.isRendering === false;
      },
      { timeout }
    );
  }

  /**
   * Get React component state
   */
  static async getReactComponentState(page: Page, componentName: string): Promise<any> {
    return await page.evaluate((name) => {
      const reactFiber = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.currentDispatcherRef?.current;
      if (!reactFiber) return null;
      
      const findComponent = (fiber: any, targetName: string): any => {
        if (!fiber) return null;
        if (fiber.type?.name === targetName || fiber.type?.displayName === targetName) {
          return fiber.memoizedState;
        }
        if (fiber.child) {
          const result = findComponent(fiber.child, targetName);
          if (result) return result;
        }
        if (fiber.sibling) {
          const result = findComponent(fiber.sibling, targetName);
          if (result) return result;
        }
        return null;
      };
      
      return findComponent(reactFiber, name);
    }, componentName);
  }

  /**
   * Wait for React Router navigation
   */
  static async waitForReactRouterNavigation(page: Page, targetPath?: string) {
    if (targetPath) {
      await page.waitForURL(`**${targetPath}`, { timeout: 10000 });
    }
    await page.waitForLoadState('networkidle');
    await this.waitForReactStateUpdate(page);
  }

  /**
   * Get React Router current location
   */
  static async getReactRouterLocation(page: Page): Promise<string> {
    return await page.evaluate(() => {
      const history = (window as any).__REACT_ROUTER_HISTORY__;
      if (history) {
        return history.location.pathname;
      }
      // Fallback to window location
      return window.location.pathname;
    });
  }

  /**
   * Find element by React component name
   */
  static getReactComponentLocator(page: Page, componentName: string, props?: Record<string, any>): Locator {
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
   * Wait for React Suspense to resolve
   */
  static async waitForReactSuspense(page: Page, timeout = 10000) {
    await page.waitForFunction(
      () => {
        // Check for loading indicators
        const loadingElements = document.querySelectorAll('[data-loading="true"], .loading, [class*="Loading"]');
        return loadingElements.length === 0;
      },
      { timeout }
    );
    await this.waitForReactStateUpdate(page);
  }

  /**
   * Trigger React component method
   */
  static async triggerReactMethod(page: Page, componentName: string, methodName: string, ...args: any[]) {
    return await page.evaluate(
      ({ name, method, args }) => {
        const reactFiber = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.currentDispatcherRef?.current;
        if (!reactFiber) return null;
        
        const findComponent = (fiber: any, targetName: string): any => {
          if (!fiber) return null;
          if (fiber.type?.name === targetName || fiber.type?.displayName === targetName) {
            return fiber.stateNode;
          }
          if (fiber.child) {
            const result = findComponent(fiber.child, targetName);
            if (result) return result;
          }
          if (fiber.sibling) {
            const result = findComponent(fiber.sibling, targetName);
            if (result) return result;
          }
          return null;
        };
        
        const component = findComponent(reactFiber, name);
        if (component && typeof component[method] === 'function') {
          return component[method](...args);
        }
        return null;
      },
      { name: componentName, method: methodName, args }
    );
  }

  /**
   * Check if React component is rendered
   */
  static async isReactComponentRendered(page: Page, componentName: string): Promise<boolean> {
    return await page.evaluate((name) => {
      const reactFiber = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.get(1)?.currentDispatcherRef?.current;
      if (!reactFiber) return false;
      
      const findComponent = (fiber: any, targetName: string): boolean => {
        if (!fiber) return false;
        if (fiber.type?.name === targetName || fiber.type?.displayName === targetName) {
          return true;
        }
        if (fiber.child) {
          if (findComponent(fiber.child, targetName)) return true;
        }
        if (fiber.sibling) {
          if (findComponent(fiber.sibling, targetName)) return true;
        }
        return false;
      };
      
      return findComponent(reactFiber, name);
    }, componentName);
  }

  /**
   * Wait for Redux state update
   */
  static async waitForReduxStateUpdate(page: Page, selector?: (state: any) => boolean, timeout = 10000) {
    if (selector) {
      await page.waitForFunction(
        (sel) => {
          const store = (window as any).__REDUX_STORE__ || (window as any).store;
          if (!store) return false;
          const state = store.getState();
          try {
            return new Function('state', `return ${sel}`)(state);
          } catch {
            return false;
          }
        },
        selector.toString(),
        { timeout }
      );
    } else {
      await page.waitForTimeout(500); // Default wait for state update
    }
  }

  /**
   * Get Redux state
   */
  static async getReduxState(page: Page): Promise<any> {
    return await page.evaluate(() => {
      const store = (window as any).__REDUX_STORE__ || (window as any).store;
      if (!store) return null;
      return store.getState();
    });
  }

  /**
   * Dispatch Redux action
   */
  static async dispatchReduxAction(page: Page, action: { type: string; payload?: any }) {
    return await page.evaluate((action) => {
      const store = (window as any).__REDUX_STORE__ || (window as any).store;
      if (!store) return null;
      return store.dispatch(action);
    }, action);
  }
}

