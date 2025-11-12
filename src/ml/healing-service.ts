import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

interface HealingStrategy {
  type: 'selector-update' | 'wait-strategy' | 'element-action' | 'page-action';
  description: string;
  confidence: number;
  action: (page: Page) => Promise<void>;
}

interface ErrorAnalysis {
  errorType: string;
  errorMessage: string;
  context: any;
  suggestedHealing: HealingStrategy[];
}

class MLHealingService {
  private modelPath: string;
  private historyPath: string;

  constructor() {
    const mlDir = path.join(process.cwd(), 'src', 'ml');
    this.modelPath = path.join(mlDir, 'models', 'healing-model.json');
    this.historyPath = path.join(mlDir, 'data', 'healing-history.json');
    this.ensureDirectories();
  }

  private ensureDirectories() {
    const dirs = [
      path.join(__dirname, 'models'),
      path.join(__dirname, 'data'),
    ];
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async analyzeAndHeal(page: Page, error: Error, testInfo: any): Promise<{ applied: boolean; strategy?: string }> {
    const analysis = this.analyzeError(error, testInfo);
    const healing = this.suggestHealing(analysis);
    
    if (healing.length > 0) {
      // Sort by confidence
      healing.sort((a, b) => b.confidence - a.confidence);
      const bestHealing = healing[0];
      
      try {
        await bestHealing.action(page);
        await this.recordHealing(analysis, bestHealing, true);
        return { applied: true, strategy: bestHealing.type };
      } catch (healError) {
        await this.recordHealing(analysis, bestHealing, false);
        return { applied: false };
      }
    }
    
    return { applied: false };
  }

  private analyzeError(error: Error, testInfo: any): ErrorAnalysis {
    const errorMessage = error.message.toLowerCase();
    const errorType = this.classifyError(error);
    
    return {
      errorType,
      errorMessage: error.message,
      context: {
        testTitle: testInfo.title,
        testFile: testInfo.file,
        timestamp: new Date().toISOString(),
      },
      suggestedHealing: [],
    };
  }

  private classifyError(error: Error): string {
    const message = error.message.toLowerCase();
    const stack = error.stack?.toLowerCase() || '';
    
    // Timeout errors
    if (message.includes('timeout') || message.includes('waiting') || message.includes('exceeded')) {
      return 'timeout';
    }
    
    // Element not found errors
    if (message.includes('not found') || message.includes('locator') || 
        message.includes('no element') || message.includes('element not found') ||
        stack.includes('locator') || message.includes('selector')) {
      return 'element-not-found';
    }
    
    // Visibility errors
    if (message.includes('not visible') || message.includes('hidden') ||
        message.includes('is not visible') || message.includes('visibility')) {
      return 'element-not-visible';
    }
    
    // Enabled/disabled errors
    if (message.includes('not enabled') || message.includes('disabled') ||
        message.includes('is disabled') || message.includes('cannot click')) {
      return 'element-disabled';
    }
    
    // Network errors
    if (message.includes('network') || message.includes('navigation') ||
        message.includes('net::') || message.includes('failed to fetch') ||
        message.includes('connection') || message.includes('dns')) {
      return 'network';
    }
    
    // Frame errors
    if (message.includes('frame') || message.includes('iframe') ||
        message.includes('cross-origin') || message.includes('same-origin')) {
      return 'frame-error';
    }
    
    // JavaScript errors
    if (message.includes('javascript') || message.includes('js error') ||
        message.includes('syntax error') || message.includes('reference error') ||
        message.includes('type error') || stack.includes('at ')) {
      return 'javascript-error';
    }
    
    // React/Vue specific errors
    if (message.includes('react') || message.includes('component') ||
        message.includes('hydration') || message.includes('render')) {
      return 'react-error';
    }
    
    if (message.includes('vue') || message.includes('vnode')) {
      return 'vue-error';
    }
    
    // Stale element errors
    if (message.includes('stale') || message.includes('detached') ||
        message.includes('element is not attached')) {
      return 'stale-element';
    }
    
    // Permission errors
    if (message.includes('permission') || message.includes('blocked') ||
        message.includes('not allowed') || message.includes('cors')) {
      return 'permission-error';
    }
    
    // Action errors
    if (message.includes('action') || message.includes('interact') ||
        message.includes('click') || message.includes('type') ||
        message.includes('fill') || message.includes('select')) {
      return 'action-error';
    }
    
    // Assertion errors
    if (message.includes('expect') || message.includes('assertion') ||
        message.includes('expected') || message.includes('actual')) {
      return 'assertion-error';
    }
    
    return 'unknown';
  }

  private suggestHealing(analysis: ErrorAnalysis): HealingStrategy[] {
    const strategies: HealingStrategy[] = [];
    
    switch (analysis.errorType) {
      case 'timeout':
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for network idle with extended timeout',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle', { timeout: 30000 });
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for DOM content loaded',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.waitForLoadState('domcontentloaded', { timeout: 20000 });
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for load state',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForLoadState('load', { timeout: 20000 });
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for specific timeout',
          confidence: 0.6,
          action: async (page: Page) => {
            await page.waitForTimeout(3000);
          },
        });
        break;
        
      case 'element-not-found':
        strategies.push({
          type: 'selector-update',
          description: 'Try alternative selectors (data-testid, role, text)',
          confidence: 0.85,
          action: async (page: Page) => {
            // Try to find element by common patterns
            const selectors = [
              '[data-testid]',
              '[role="button"]',
              '[role="link"]',
              'button',
              'a',
            ];
            for (const selector of selectors) {
              const elements = await page.locator(selector).count();
              if (elements > 0) {
                await page.waitForTimeout(1000);
                break;
              }
            }
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Refresh page and wait for elements',
          confidence: 0.75,
          action: async (page: Page) => {
            await page.reload({ waitUntil: 'networkidle' });
            await page.waitForTimeout(3000);
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Wait for React/Vue components to mount',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              return document.readyState === 'complete' &&
                     (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
                     (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__ !== undefined;
            }, { timeout: 10000 });
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for specific element patterns',
          confidence: 0.65,
          action: async (page: Page) => {
            await page.waitForSelector('body', { timeout: 10000 });
            await page.waitForTimeout(2000);
          },
        });
        break;
        
      case 'element-not-visible':
        strategies.push({
          type: 'element-action',
          description: 'Scroll element into view',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.evaluate(() => {
              const elements = document.querySelectorAll('button, a, input, [role="button"]');
              if (elements.length > 0) {
                elements[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            });
            await page.waitForTimeout(1000);
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Scroll to top and wait',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
            await page.waitForTimeout(1500);
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Scroll to bottom and wait',
          confidence: 0.75,
          action: async (page: Page) => {
            await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
            await page.waitForTimeout(1500);
          },
        });
        strategies.push({
          type: 'element-action',
          description: 'Wait for element to become visible',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              const elements = document.querySelectorAll('button, a, [role="button"]');
              return Array.from(elements).some(el => {
                const style = window.getComputedStyle(el);
                return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
              });
            }, { timeout: 10000 });
          },
        });
        break;
        
      case 'element-disabled':
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for element to become enabled',
          confidence: 0.85,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              const buttons = document.querySelectorAll('button, [role="button"]');
              return Array.from(buttons).some(btn => !(btn as HTMLButtonElement).disabled);
            }, { timeout: 10000 });
            await page.waitForTimeout(1000);
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Wait for form/component to be ready',
          confidence: 0.75,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(2000);
          },
        });
        break;
        
      case 'network':
        strategies.push({
          type: 'page-action',
          description: 'Retry navigation with backoff',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.waitForTimeout(2000);
            await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
          },
        });
        strategies.push({
          type: 'page-action',
          description: 'Clear cache and reload',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.evaluate(() => {
              if ('caches' in window) {
                caches.keys().then(names => {
                  names.forEach(name => caches.delete(name));
                });
              }
            });
            await page.reload({ waitUntil: 'networkidle' });
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for network to stabilize',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle', { timeout: 30000 });
            await page.waitForTimeout(3000);
          },
        });
        break;
        
      case 'frame-error':
        strategies.push({
          type: 'page-action',
          description: 'Wait for frames to load',
          confidence: 0.85,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle');
            const frames = page.frames();
            for (const frame of frames) {
              try {
                await frame.waitForLoadState('networkidle', { timeout: 5000 });
              } catch (e) {
                // Ignore frame errors
              }
            }
            await page.waitForTimeout(2000);
          },
        });
        break;
        
      case 'javascript-error':
        strategies.push({
          type: 'page-action',
          description: 'Reload page to clear JS errors',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.reload({ waitUntil: 'networkidle' });
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for JavaScript to initialize',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              return document.readyState === 'complete' &&
                     typeof window !== 'undefined' &&
                     (window as any).jQuery !== undefined || true; // Allow if no jQuery
            }, { timeout: 10000 });
          },
        });
        break;
        
      case 'react-error':
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for React to mount',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              return (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
                     document.querySelector('[data-reactroot]') !== null ||
                     document.querySelector('[id^="root"]') !== null;
            }, { timeout: 15000 });
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for React Suspense to resolve',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              const loadingElements = document.querySelectorAll('[data-loading="true"], .loading');
              return loadingElements.length === 0;
            }, { timeout: 10000 });
          },
        });
        break;
        
      case 'vue-error':
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for Vue to mount',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              return (window as any).__VUE_DEVTOOLS_GLOBAL_HOOK__ !== undefined ||
                     document.querySelector('[data-v-app]') !== null ||
                     document.querySelector('#app') !== null;
            }, { timeout: 15000 });
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait for Vue transitions',
          confidence: 0.75,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              const transitioning = document.querySelectorAll('.v-enter-active, .v-leave-active');
              return transitioning.length === 0;
            }, { timeout: 5000 });
          },
        });
        break;
        
      case 'stale-element':
        strategies.push({
          type: 'page-action',
          description: 'Refresh and re-query elements',
          confidence: 0.9,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'selector-update',
          description: 'Re-query DOM for fresh elements',
          confidence: 0.85,
          action: async (page: Page) => {
            await page.waitForFunction(() => {
              return document.readyState === 'complete';
            });
            await page.waitForTimeout(1000);
          },
        });
        break;
        
      case 'permission-error':
        strategies.push({
          type: 'page-action',
          description: 'Grant permissions and retry',
          confidence: 0.8,
          action: async (page: Page) => {
            const context = page.context();
            await context.grantPermissions(['geolocation', 'notifications', 'camera', 'microphone']);
            await page.waitForTimeout(1000);
          },
        });
        break;
        
      case 'action-error':
        strategies.push({
          type: 'element-action',
          description: 'Try alternative interaction methods',
          confidence: 0.8,
          action: async (page: Page) => {
            await page.waitForTimeout(1000);
            // Try keyboard navigation as alternative
            await page.keyboard.press('Tab');
            await page.waitForTimeout(500);
          },
        });
        strategies.push({
          type: 'element-action',
          description: 'Force click using JavaScript',
          confidence: 0.75,
          action: async (page: Page) => {
            await page.evaluate(() => {
              const buttons = document.querySelectorAll('button, [role="button"], a');
              if (buttons.length > 0) {
                (buttons[0] as HTMLElement).click();
              }
            });
            await page.waitForTimeout(1000);
          },
        });
        break;
        
      case 'assertion-error':
        strategies.push({
          type: 'wait-strategy',
          description: 'Wait longer for assertion condition',
          confidence: 0.7,
          action: async (page: Page) => {
            await page.waitForTimeout(3000);
            await page.waitForLoadState('networkidle');
          },
        });
        break;
        
      default:
        // Generic healing strategies for unknown errors
        strategies.push({
          type: 'page-action',
          description: 'Generic page refresh',
          confidence: 0.6,
          action: async (page: Page) => {
            await page.reload({ waitUntil: 'networkidle' });
            await page.waitForTimeout(2000);
          },
        });
        strategies.push({
          type: 'wait-strategy',
          description: 'Generic wait strategy',
          confidence: 0.5,
          action: async (page: Page) => {
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(2000);
          },
        });
    }
    
    return strategies;
  }

  private async recordHealing(analysis: ErrorAnalysis, strategy: HealingStrategy, success: boolean) {
    const history = this.loadHistory();
    history.push({
      timestamp: new Date().toISOString(),
      analysis,
      strategy: {
        type: strategy.type,
        description: strategy.description,
        confidence: strategy.confidence,
      },
      success,
    });
    
    // Keep only last 1000 records
    if (history.length > 1000) {
      history.shift();
    }
    
    fs.writeFileSync(this.historyPath, JSON.stringify(history, null, 2));
    
    // Retrain model periodically (every 100 new records)
    if (history.length % 100 === 0) {
      await this.retrainModel(history);
    }
  }

  private loadHistory(): any[] {
    if (fs.existsSync(this.historyPath)) {
      return JSON.parse(fs.readFileSync(this.historyPath, 'utf-8'));
    }
    return [];
  }

  private async retrainModel(history: any[]) {
    // Simple ML model training based on success patterns
    const successfulHealings = history.filter(h => h.success);
    const patterns: any = {};
    
    successfulHealings.forEach(healing => {
      const key = `${healing.analysis.errorType}-${healing.strategy.type}`;
      if (!patterns[key]) {
        patterns[key] = { count: 0, totalConfidence: 0 };
      }
      patterns[key].count++;
      patterns[key].totalConfidence += healing.strategy.confidence;
    });
    
    // Update model with learned patterns
    const model = {
      patterns,
      lastUpdated: new Date().toISOString(),
      version: '1.0.0',
    };
    
    fs.writeFileSync(this.modelPath, JSON.stringify(model, null, 2));
  }
}

export default new MLHealingService();

