import { Page, Locator } from '@playwright/test';
import { ReactHelpers } from './react-helpers';
import { VueHelpers } from './vue-helpers';
import { AdvancedPlaywright } from './advanced-playwright';

export type FrameworkType = 'react' | 'vue' | 'unknown';

export class UnifiedHelpers {
  private framework: FrameworkType = 'unknown';
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Auto-detect framework (React or Vue)
   */
  async detectFramework(): Promise<FrameworkType> {
    const isReact = await this.page.evaluate(() => {
      return (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
             document.querySelector('[data-reactroot]') !== null ||
             document.querySelector('[id^="root"]') !== null;
    });

    if (isReact) {
      this.framework = 'react';
      return 'react';
    }

    const isVue = await this.page.evaluate(() => {
      return (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
             document.querySelector('[data-v-app]') !== null ||
             document.querySelector('#app') !== null;
    });

    if (isVue) {
      this.framework = 'vue';
      return 'vue';
    }

    this.framework = 'unknown';
    return 'unknown';
  }

  /**
   * Wait for framework to be ready (works for both React and Vue)
   */
  async waitForFrameworkReady(timeout = 15000): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      await this.page.waitForFunction(() => {
        return (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
               document.querySelector('[data-reactroot]') !== null ||
               document.querySelector('[id^="root"]') !== null;
      }, { timeout });
      await ReactHelpers.waitForReactStateUpdate(this.page);
    } else if (this.framework === 'vue') {
      await this.page.waitForFunction(() => {
        return (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
               document.querySelector('[data-v-app]') !== null ||
               document.querySelector('#app') !== null;
      }, { timeout });
      await VueHelpers.waitForVueReactivityUpdate(this.page);
    } else {
      // Fallback to standard DOM ready
      await this.page.waitForLoadState('domcontentloaded', { timeout });
    }
  }

  /**
   * Wait for component (works for both React and Vue)
   */
  async waitForComponent(componentName: string, timeout = 15000): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      await ReactHelpers.waitForReactComponent(this.page, componentName, timeout);
    } else if (this.framework === 'vue') {
      await VueHelpers.waitForVueComponent(this.page, componentName, timeout);
    } else {
      // Fallback: wait for element with data-testid
      await this.page.waitForSelector(`[data-testid="${componentName}"]`, { timeout });
    }
  }

  /**
   * Check if component is rendered (works for both)
   */
  async isComponentRendered(componentName: string): Promise<boolean> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      return await ReactHelpers.isReactComponentRendered(this.page, componentName);
    } else if (this.framework === 'vue') {
      return await VueHelpers.isVueComponentRendered(this.page, componentName);
    } else {
      // Fallback: check for element
      const count = await this.page.locator(`[data-testid="${componentName}"]`).count();
      return count > 0;
    }
  }

  /**
   * Get component data/props (works for both)
   */
  async getComponentData(componentName: string): Promise<any> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      const props = await ReactHelpers.getReactComponentProps(this.page, componentName);
      const state = await ReactHelpers.getReactComponentState(this.page, componentName);
      return { props, state };
    } else if (this.framework === 'vue') {
      const data = await VueHelpers.getVueComponentData(this.page, componentName);
      const props = await VueHelpers.getVueComponentProps(this.page, componentName);
      return { data, props };
    }
    
    return null;
  }

  /**
   * Get component locator (works for both)
   */
  getComponentLocator(componentName: string, props?: Record<string, any>): Locator {
    if (this.framework === 'react') {
      return ReactHelpers.getReactComponentLocator(this.page, componentName, props);
    } else if (this.framework === 'vue') {
      return VueHelpers.getVueComponentLocator(this.page, componentName, props);
    } else {
      // Fallback to data-testid
      return this.page.locator(`[data-testid="${componentName}"]`);
    }
  }

  /**
   * Wait for navigation (works for both React Router and Vue Router)
   */
  async waitForNavigation(targetPath?: string): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      await ReactHelpers.waitForReactRouterNavigation(this.page, targetPath);
    } else if (this.framework === 'vue') {
      await VueHelpers.waitForVueRouterNavigation(this.page, targetPath);
    } else {
      if (targetPath) {
        await this.page.waitForURL(`**${targetPath}`, { timeout: 10000 });
      }
      await this.page.waitForLoadState('networkidle');
    }
  }

  /**
   * Get current route/location (works for both)
   */
  async getCurrentRoute(): Promise<string> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      return await ReactHelpers.getReactRouterLocation(this.page);
    } else if (this.framework === 'vue') {
      const route = await VueHelpers.getVueRouterRoute(this.page);
      return route.path;
    } else {
      return this.page.url();
    }
  }

  /**
   * Navigate to route (works for both)
   */
  async navigateTo(path: string): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'vue') {
      await VueHelpers.navigateWithVueRouter(this.page, path);
    } else {
      // For React or unknown, use standard navigation
      await this.page.goto(path);
      await this.waitForNavigation(path);
    }
  }

  /**
   * Wait for state update (works for both)
   */
  async waitForStateUpdate(timeout = 5000): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      await ReactHelpers.waitForReactStateUpdate(this.page, timeout);
    } else if (this.framework === 'vue') {
      await VueHelpers.waitForVueReactivityUpdate(this.page, timeout);
    } else {
      await this.page.waitForTimeout(1000);
    }
  }

  /**
   * Get store state (Redux or Vuex)
   */
  async getStoreState(module?: string): Promise<any> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      return await ReactHelpers.getReduxState(this.page);
    } else if (this.framework === 'vue') {
      return await VueHelpers.getVuexState(this.page, module);
    }
    
    return null;
  }

  /**
   * Dispatch action (Redux or Vuex)
   */
  async dispatchAction(action: string | { type: string; payload?: any }, payload?: any, module?: string): Promise<any> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      if (typeof action === 'string') {
        throw new Error('React Redux actions must be objects with type property');
      }
      return await ReactHelpers.dispatchReduxAction(this.page, action);
    } else if (this.framework === 'vue') {
      if (typeof action === 'string') {
        return await VueHelpers.dispatchVuexAction(this.page, action, payload, module);
      }
      throw new Error('Vue Vuex actions should be strings');
    }
    
    return null;
  }

  /**
   * Wait for async component (Suspense or async component)
   */
  async waitForAsyncComponent(componentName: string, timeout = 10000): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      await ReactHelpers.waitForReactSuspense(this.page, timeout);
      await this.waitForComponent(componentName, timeout);
    } else if (this.framework === 'vue') {
      await VueHelpers.waitForVueAsyncComponent(this.page, componentName, timeout);
    } else {
      await this.page.waitForSelector(`[data-testid="${componentName}"]`, { timeout });
    }
  }

  /**
   * Wait for transitions/animations
   */
  async waitForTransitions(timeout = 3000): Promise<void> {
    await this.detectFramework();
    
    if (this.framework === 'vue') {
      await VueHelpers.waitForVueTransition(this.page, timeout);
    } else {
      // Generic wait for animations
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Trigger component method (works for both)
   */
  async triggerComponentMethod(componentName: string, methodName: string, ...args: any[]): Promise<any> {
    await this.detectFramework();
    
    if (this.framework === 'react') {
      return await ReactHelpers.triggerReactMethod(this.page, componentName, methodName, ...args);
    } else if (this.framework === 'vue') {
      return await VueHelpers.triggerVueMethod(this.page, componentName, methodName, ...args);
    }
    
    return null;
  }

  /**
   * Get framework type
   */
  getFramework(): FrameworkType {
    return this.framework;
  }

  /**
   * Get page instance
   */
  getPage(): Page {
    return this.page;
  }
}

