import { test as base, Page, expect as baseExpect } from '@playwright/test';
import { UnifiedHelpers } from '../utils/unified-helpers';
import { AdvancedPlaywright } from '../utils/advanced-playwright';
import AxeBuilder from '@axe-core/playwright';
import type { AxeResults } from 'axe-core';
// ML healing service is imported dynamically

/**
 * Base test interface with all common utilities pre-bound
 */
export interface BaseTestFixtures {
  // Unified framework helpers (works for React, Vue, or plain HTML)
  app: UnifiedHelpers;
  
  // Advanced Playwright features
  advanced: typeof AdvancedPlaywright;
  
  // Accessibility
  a11y: {
    check: (options?: any) => Promise<AxeResults>;
    skip: boolean;
  };
  
  // Performance
  perf: {
    measure: (name: string, fn: () => Promise<void>) => Promise<number>;
    getMetrics: () => Promise<any>;
    monitor: (fn: () => Promise<void>) => Promise<any>;
  };
  
  // Auto-healing
  heal: {
    retry: (fn: () => Promise<void>) => Promise<void>;
  };
  
  // Network
  network: {
    intercept: (mocks: Array<{ url: string | RegExp; method?: string; response: any; status?: number }>) => Promise<void>;
    waitForCondition: (condition: (requests: any[]) => boolean, timeout?: number) => Promise<any[]>;
  };
  
  // Storage
  storage: {
    local: {
      get: (key?: string) => Promise<any>;
      set: (key: string, value: string) => Promise<void>;
      delete: (key: string) => Promise<void>;
      clear: () => Promise<void>;
    };
    session: {
      get: (key?: string) => Promise<any>;
      set: (key: string, value: string) => Promise<void>;
      delete: (key: string) => Promise<void>;
      clear: () => Promise<void>;
    };
    cookies: {
      get: () => Promise<any[]>;
      set: (cookies: any[]) => Promise<void>;
      delete: (cookies: any[]) => Promise<void>;
      clear: () => Promise<void>;
    };
  };
  
  // Visual regression
  visual: {
    snapshot: (name: string, options?: any) => Promise<any>;
  };
}

/**
 * Base test with all utilities pre-configured
 */
export const test = base.extend<BaseTestFixtures>({
  app: async ({ page }, use) => {
    const unified = new UnifiedHelpers(page);
    await use(unified);
  },

  advanced: async ({ page }, use) => {
    await use(AdvancedPlaywright);
  },

  a11y: async ({ page }, use) => {
    let skipA11y = false;
    
    await use({
      check: async (options?: any) => {
        if (skipA11y) return {} as AxeResults;
        const builder = new AxeBuilder({ page });
        if (options?.tags) {
          builder.withTags(options.tags);
        }
        if (options?.rules) {
          Object.keys(options.rules).forEach(rule => {
            if (options.rules[rule].enabled) {
              builder.withRules([rule]);
            } else {
              builder.disableRules([rule]);
            }
          });
        }
        return await builder.analyze() as AxeResults;
      },
      get skip() { return skipA11y; },
      set skip(value) { skipA11y = value; }
    });
  },

  perf: async ({ page }, use) => {
    const metrics: any[] = [];
    
    await use({
      measure: async (name: string, fn: () => Promise<void>) => {
        const startTime = Date.now();
        await fn();
        const duration = Date.now() - startTime;
        
        const perfMetrics = await page.evaluate(() => {
          const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
          const paint = performance.getEntriesByType('paint');
          return {
            domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
            loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
            firstPaint: paint.find(p => p.name === 'first-paint')?.startTime || 0,
            firstContentfulPaint: paint.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
          };
        });
        
        metrics.push({ name, duration, timestamp: new Date().toISOString(), ...perfMetrics });
        return duration;
      },
      getMetrics: async () => {
        const browserMetrics = await page.evaluate(() => {
          return performance.getEntries().map(entry => ({
            name: entry.name,
            type: entry.entryType,
            duration: entry.duration,
            startTime: entry.startTime,
          }));
        });
        return { custom: metrics, browser: browserMetrics };
      },
      monitor: async (fn: () => Promise<void>) => {
        return await AdvancedPlaywright.monitorPerformance(page, fn);
      }
    });
  },

  heal: async ({ page }, use, testInfo) => {
    const mlService = require('../../ml/healing-service').default;
    
    await use({
      retry: async (fn: () => Promise<void>) => {
        let attempts = 0;
        const maxAttempts = 3;
        
        while (attempts < maxAttempts) {
          try {
            await fn();
            return;
          } catch (error: any) {
            attempts++;
            if (attempts >= maxAttempts) throw error;
            
            const healing = await mlService.analyzeAndHeal(page, error, testInfo);
            if (healing.applied) {
              console.log(`✓ Applied healing: ${healing.strategy}`);
              await page.waitForTimeout(1000);
            } else {
              await page.waitForTimeout(2000);
            }
          }
        }
      }
    });
  },

  network: async ({ page }, use) => {
    await use({
      intercept: async (mocks) => {
        await AdvancedPlaywright.setupNetworkInterception(page, mocks);
      },
      waitForCondition: async (condition, timeout = 30000) => {
        return await AdvancedPlaywright.waitForNetworkCondition(page, condition, timeout);
      }
    });
  },

  storage: async ({ page, context }, use) => {
    await use({
      local: {
        get: async (key?: string) => AdvancedPlaywright.manageLocalStorage(page, 'get', key),
        set: async (key: string, value: string) => AdvancedPlaywright.manageLocalStorage(page, 'set', key, value),
        delete: async (key: string) => AdvancedPlaywright.manageLocalStorage(page, 'delete', key),
        clear: async () => AdvancedPlaywright.manageLocalStorage(page, 'clear'),
      },
      session: {
        get: async (key?: string) => AdvancedPlaywright.manageSessionStorage(page, 'get', key),
        set: async (key: string, value: string) => AdvancedPlaywright.manageSessionStorage(page, 'set', key, value),
        delete: async (key: string) => AdvancedPlaywright.manageSessionStorage(page, 'delete', key),
        clear: async () => AdvancedPlaywright.manageSessionStorage(page, 'clear'),
      },
      cookies: {
        get: async () => AdvancedPlaywright.manageCookies(page, 'get'),
        set: async (cookies: any[]) => AdvancedPlaywright.manageCookies(page, 'set', cookies),
        delete: async (cookies: any[]) => AdvancedPlaywright.manageCookies(page, 'delete', cookies),
        clear: async () => AdvancedPlaywright.manageCookies(page, 'clear'),
      },
    });
  },

  visual: async ({ page }, use) => {
    await use({
      snapshot: async (name: string, options?: any) => {
        return await AdvancedPlaywright.visualRegression(page, name, options);
      }
    });
  },
});

export { baseExpect as expect };

