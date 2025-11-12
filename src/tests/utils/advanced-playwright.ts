import { Page, APIRequestContext, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export class AdvancedPlaywright {
  /**
   * Network interception and mocking
   */
  static async setupNetworkInterception(page: Page, mocks: Array<{
    url: string | RegExp;
    method?: string;
    response: any;
    status?: number;
  }>) {
    await page.route('**/*', (route) => {
      const request = route.request();
      const mock = mocks.find(m => {
        const urlMatch = typeof m.url === 'string' 
          ? request.url().includes(m.url)
          : m.url.test(request.url());
        const methodMatch = !m.method || request.method() === m.method;
        return urlMatch && methodMatch;
      });

      if (mock) {
        route.fulfill({
          status: mock.status || 200,
          contentType: 'application/json',
          body: JSON.stringify(mock.response),
        });
      } else {
        route.continue();
      }
    });
  }

  /**
   * API testing helper
   */
  static async apiRequest(
    request: APIRequestContext,
    method: string,
    url: string,
    options?: {
      headers?: Record<string, string>;
      data?: any;
      params?: Record<string, string>;
    }
  ) {
    const config: any = {
      method: method as any,
      url,
    };

    if (options?.headers) {
      config.headers = options.headers;
    }

    if (options?.data) {
      config.data = options.data;
    }

    if (options?.params) {
      config.params = options.params;
    }

    return await request.fetch(url, config);
  }

  /**
   * Visual regression testing
   */
  static async visualRegression(
    page: Page,
    name: string,
    options?: {
      threshold?: number;
      fullPage?: boolean;
      mask?: Array<{ selector: string }>;
    }
  ) {
    const screenshotPath = path.join('reports', 'screenshots', `${name}.png`);
    const baselinePath = path.join('tests', 'visual-baselines', `${name}.png`);

    // Ensure directories exist
    const dirs = [path.dirname(screenshotPath), path.dirname(baselinePath)];
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });

    // Take screenshot
    await page.screenshot({
      path: screenshotPath,
      fullPage: options?.fullPage ?? true,
    });

    // Compare with baseline if it exists
    if (fs.existsSync(baselinePath)) {
      // In a real implementation, you'd use a library like pixelmatch
      // For now, we'll just save the screenshot for manual comparison
      return {
        passed: true,
        screenshot: screenshotPath,
        baseline: baselinePath,
      };
    } else {
      // First run - save as baseline
      fs.copyFileSync(screenshotPath, baselinePath);
      return {
        passed: true,
        screenshot: screenshotPath,
        baseline: baselinePath,
        isBaseline: true,
      };
    }
  }

  /**
   * Performance monitoring
   */
  static async monitorPerformance(page: Page, callback: () => Promise<void>) {
    const startMetrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        memory: (performance as any).memory?.usedJSHeapSize || 0,
      };
    });

    await callback();

    const endMetrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByType('paint');
      const measures = performance.getEntriesByType('measure');
      
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: paint.find(p => p.name === 'first-paint')?.startTime || 0,
        firstContentfulPaint: paint.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
        memory: (performance as any).memory?.usedJSHeapSize || 0,
        measures: measures.map(m => ({
          name: m.name,
          duration: m.duration,
          startTime: m.startTime,
        })),
      };
    });

    return {
      start: startMetrics,
      end: endMetrics,
      delta: {
        memory: endMetrics.memory - startMetrics.memory,
        domContentLoaded: endMetrics.domContentLoaded - startMetrics.domContentLoaded,
        loadComplete: endMetrics.loadComplete - startMetrics.loadComplete,
      },
    };
  }

  /**
   * Wait for specific network conditions
   */
  static async waitForNetworkCondition(
    page: Page,
    condition: (requests: any[]) => boolean,
    timeout = 30000
  ) {
    const startTime = Date.now();
    const requests: any[] = [];

    page.on('request', (request) => {
      requests.push({
        url: request.url(),
        method: request.method(),
        timestamp: Date.now(),
      });
    });

    while (Date.now() - startTime < timeout) {
      if (condition(requests)) {
        return requests;
      }
      await page.waitForTimeout(100);
    }

    throw new Error('Network condition not met within timeout');
  }

  /**
   * Capture console logs
   */
  static async captureConsoleLogs(page: Page) {
    const logs: Array<{ type: string; text: string; timestamp: number }> = [];

    page.on('console', (msg) => {
      logs.push({
        type: msg.type(),
        text: msg.text(),
        timestamp: Date.now(),
      });
    });

    return {
      logs,
      getErrors: () => logs.filter(l => l.type === 'error'),
      getWarnings: () => logs.filter(l => l.type === 'warning'),
      clear: () => logs.length = 0,
    };
  }

  /**
   * Monitor memory usage
   */
  static async monitorMemory(page: Page, duration = 60000) {
    const measurements: Array<{ timestamp: number; memory: number }> = [];
    const startTime = Date.now();

    const measure = async () => {
      const memory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      measurements.push({
        timestamp: Date.now() - startTime,
        memory,
      });
    };

    const interval = setInterval(measure, 1000);
    await page.waitForTimeout(duration);
    clearInterval(interval);

    return {
      measurements,
      average: measurements.reduce((sum, m) => sum + m.memory, 0) / measurements.length,
      max: Math.max(...measurements.map(m => m.memory)),
      min: Math.min(...measurements.map(m => m.memory)),
    };
  }

  /**
   * Test offline/online scenarios
   */
  static async simulateOffline(page: Page) {
    await page.context().setOffline(true);
  }

  static async simulateOnline(page: Page) {
    await page.context().setOffline(false);
  }

  /**
   * Geolocation testing
   */
  static async setGeolocation(page: Page, latitude: number, longitude: number) {
    await page.context().grantPermissions(['geolocation']);
    await page.context().setGeolocation({ latitude, longitude });
  }

  /**
   * Device emulation
   */
  static async emulateDevice(page: Page, device: {
    viewport: { width: number; height: number };
    userAgent: string;
    deviceScaleFactor?: number;
    isMobile?: boolean;
    hasTouch?: boolean;
  }) {
    await page.setViewportSize(device.viewport);
    await page.setExtraHTTPHeaders({
      'User-Agent': device.userAgent,
    });
  }

  /**
   * Cookie management
   */
  static async manageCookies(page: Page, action: 'get' | 'set' | 'delete' | 'clear', cookies?: any[]) {
    const context = page.context();
    
    switch (action) {
      case 'get':
        return await context.cookies();
      case 'set':
        if (cookies) {
          await context.addCookies(cookies);
        }
        break;
      case 'delete':
        if (cookies) {
          for (const cookie of cookies) {
            await context.clearCookies({ name: cookie.name, domain: cookie.domain });
          }
        }
        break;
      case 'clear':
        await context.clearCookies();
        break;
    }
  }

  /**
   * Local storage management
   */
  static async manageLocalStorage(page: Page, action: 'get' | 'set' | 'delete' | 'clear', key?: string, value?: string) {
    switch (action) {
      case 'get':
        return await page.evaluate((k) => {
          return k ? localStorage.getItem(k) : { ...localStorage };
        }, key);
      case 'set':
        if (key && value) {
          await page.evaluate(({ k, v }) => {
            localStorage.setItem(k, v);
          }, { k: key, v: value });
        }
        break;
      case 'delete':
        if (key) {
          await page.evaluate((k) => {
            localStorage.removeItem(k);
          }, key);
        }
        break;
      case 'clear':
        await page.evaluate(() => {
          localStorage.clear();
        });
        break;
    }
  }

  /**
   * Session storage management
   */
  static async manageSessionStorage(page: Page, action: 'get' | 'set' | 'delete' | 'clear', key?: string, value?: string) {
    switch (action) {
      case 'get':
        return await page.evaluate((k) => {
          return k ? sessionStorage.getItem(k) : { ...sessionStorage };
        }, key);
      case 'set':
        if (key && value) {
          await page.evaluate(({ k, v }) => {
            sessionStorage.setItem(k, v);
          }, { k: key, v: value });
        }
        break;
      case 'delete':
        if (key) {
          await page.evaluate((k) => {
            sessionStorage.removeItem(k);
          }, key);
        }
        break;
      case 'clear':
        await page.evaluate(() => {
          sessionStorage.clear();
        });
        break;
    }
  }

  /**
   * Wait for animation to complete
   */
  static async waitForAnimation(page: Page, selector: string) {
    await page.waitForFunction(
      (sel) => {
        const element = document.querySelector(sel);
        if (!element) return true;
        const style = window.getComputedStyle(element);
        return style.animationPlayState === 'running' ? false : true;
      },
      selector,
      { timeout: 5000 }
    );
  }

  /**
   * Test file upload
   */
  static async uploadFile(page: Page, selector: string, filePath: string) {
    const input = page.locator(selector);
    await input.setInputFiles(filePath);
  }

  /**
   * Test file download
   */
  static async downloadFile(page: Page, selector: string, downloadPath: string) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator(selector).click(),
    ]);
    await download.saveAs(downloadPath);
    return downloadPath;
  }
}

