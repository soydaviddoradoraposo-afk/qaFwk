import { Page, Locator } from '@playwright/test';
import { UnifiedHelpers } from '../utils/unified-helpers';

/**
 * Common test actions that work for React, Vue, or plain HTML
 */
export class CommonActions {
  constructor(
    private page: Page,
    private app: UnifiedHelpers
  ) {}

  /**
   * Navigate to a page and wait for framework to be ready
   */
  async goto(url: string): Promise<void> {
    await this.page.goto(url);
    await this.app.waitForFrameworkReady();
  }

  /**
   * Click on a component or element
   */
  async click(selector: string | Locator, options?: { waitForState?: boolean }): Promise<void> {
    const locator = typeof selector === 'string' 
      ? this.app.getComponentLocator(selector)
      : selector;
    
    await locator.click();
    
    if (options?.waitForState) {
      await this.app.waitForStateUpdate();
    }
  }

  /**
   * Fill an input field
   */
  async fill(selector: string, value: string, options?: { waitForState?: boolean }): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.fill(value);
    
    if (options?.waitForState) {
      await this.app.waitForStateUpdate();
    }
  }

  /**
   * Select an option from dropdown
   */
  async select(selector: string, value: string, options?: { waitForState?: boolean }): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.selectOption(value);
    
    if (options?.waitForState) {
      await this.app.waitForStateUpdate();
    }
  }

  /**
   * Check/uncheck a checkbox
   */
  async checkbox(selector: string, checked: boolean, options?: { waitForState?: boolean }): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    if (checked) {
      await locator.check();
    } else {
      await locator.uncheck();
    }
    
    if (options?.waitForState) {
      await this.app.waitForStateUpdate();
    }
  }

  /**
   * Wait for component to appear
   */
  async waitForComponent(name: string, timeout = 15000): Promise<void> {
    await this.app.waitForComponent(name, timeout);
  }

  /**
   * Wait for text to appear
   */
  async waitForText(text: string, timeout = 10000): Promise<void> {
    await this.page.waitForSelector(`text=${text}`, { timeout });
  }

  /**
   * Get text content
   */
  async getText(selector: string): Promise<string | null> {
    const locator = this.app.getComponentLocator(selector);
    return await locator.textContent();
  }

  /**
   * Get attribute value
   */
  async getAttribute(selector: string, attribute: string): Promise<string | null> {
    const locator = this.app.getComponentLocator(selector);
    return await locator.getAttribute(attribute);
  }

  /**
   * Check if element is visible
   */
  async isVisible(selector: string): Promise<boolean> {
    const locator = this.app.getComponentLocator(selector);
    return await locator.isVisible();
  }

  /**
   * Check if element exists
   */
  async exists(selector: string): Promise<boolean> {
    const locator = this.app.getComponentLocator(selector);
    const count = await locator.count();
    return count > 0;
  }

  /**
   * Navigate using router (React Router or Vue Router)
   */
  async navigate(path: string): Promise<void> {
    await this.app.navigateTo(path);
  }

  /**
   * Get current route
   */
  async getCurrentRoute(): Promise<string> {
    return await this.app.getCurrentRoute();
  }

  /**
   * Wait for navigation to complete
   */
  async waitForNavigation(path?: string): Promise<void> {
    await this.app.waitForNavigation(path);
  }

  /**
   * Scroll to element
   */
  async scrollTo(selector: string): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.scrollIntoViewIfNeeded();
  }

  /**
   * Hover over element
   */
  async hover(selector: string): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.hover();
  }

  /**
   * Double click
   */
  async doubleClick(selector: string): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.dblclick();
  }

  /**
   * Right click
   */
  async rightClick(selector: string): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.click({ button: 'right' });
  }

  /**
   * Press key
   */
  async pressKey(key: string): Promise<void> {
    await this.page.keyboard.press(key);
  }

  /**
   * Type text
   */
  async type(selector: string, text: string, options?: { delay?: number; waitForState?: boolean }): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.type(text, { delay: options?.delay });
    
    if (options?.waitForState) {
      await this.app.waitForStateUpdate();
    }
  }

  /**
   * Upload file
   */
  async uploadFile(selector: string, filePath: string): Promise<void> {
    const locator = this.app.getComponentLocator(selector);
    await locator.setInputFiles(filePath);
  }

  /**
   * Wait for API call to complete
   */
  async waitForAPI(urlPattern: string | RegExp, timeout = 30000): Promise<void> {
    await this.page.waitForResponse(
      response => {
        const url = response.url();
        if (typeof urlPattern === 'string') {
          return url.includes(urlPattern);
        }
        return urlPattern.test(url);
      },
      { timeout }
    );
  }

  /**
   * Get component data (props/state for React, data/props for Vue)
   */
  async getComponentData(componentName: string): Promise<any> {
    return await this.app.getComponentData(componentName);
  }

  /**
   * Trigger component method
   */
  async triggerMethod(componentName: string, methodName: string, ...args: any[]): Promise<any> {
    return await this.app.triggerComponentMethod(componentName, methodName, ...args);
  }

  /**
   * Get store state (Redux or Vuex)
   */
  async getStoreState(module?: string): Promise<any> {
    return await this.app.getStoreState(module);
  }

  /**
   * Dispatch store action
   */
  async dispatchAction(action: string | { type: string; payload?: any }, payload?: any, module?: string): Promise<any> {
    return await this.app.dispatchAction(action, payload, module);
  }
}

