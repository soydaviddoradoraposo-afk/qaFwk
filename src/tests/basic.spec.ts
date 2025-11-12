import { test, expect } from './base/base-test-extended';

/**
 * Basic test examples - Works with React, Vue, or plain HTML
 */
test.describe('Basic Tests', () => {
  test.beforeEach(async ({ actions, app }) => {
    await actions.goto('/');
    await app.waitForFrameworkReady();
  });

  test('page loads successfully', async ({ page, app }) => {
    await expect(page).toHaveTitle(/./);
    const framework = app.getFramework();
    console.log(`Detected framework: ${framework}`);
  });

  test('can interact with elements', async ({ actions, heal }) => {
    // Try to find and click a button (with auto-healing)
    await heal.retry(async () => {
      const buttonExists = await actions.exists('Button');
      if (buttonExists) {
        await actions.click('Button', { waitForState: true });
      }
    });
  });

  test('accessibility check', async ({ a11y }) => {
    const results = await a11y.check({
      tags: ['wcag2a', 'wcag2aa'],
    });
    
    if (results.violations.length > 0) {
      console.warn(`Found ${results.violations.length} accessibility violations`);
      results.violations.forEach(v => {
        console.warn(`- ${v.id}: ${v.description}`);
      });
    }
    
    // Uncomment to fail on violations:
    // expect(results.violations.length).toBe(0);
  });

  test('performance measurement', async ({ perf }) => {
    const loadTime = await perf.measure('page-load', async () => {
      // Simulate page interaction
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    expect(loadTime).toBeLessThan(5000);
  });
});

