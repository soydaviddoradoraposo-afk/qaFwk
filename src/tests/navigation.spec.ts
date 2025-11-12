import { test, expect } from './base/base-test-extended';

/**
 * Navigation testing examples
 */
test.describe('Navigation Tests', () => {
  test.beforeEach(async ({ actions, app }) => {
    await actions.goto('/');
    await app.waitForFrameworkReady();
  });

  test('navigate to different pages', async ({ actions, app }) => {
    // Navigate using router (works with React Router or Vue Router)
    await actions.navigate('/about');
    
    // Verify navigation
    const route = await actions.getCurrentRoute();
    expect(route).toContain('/about');
    
    // Wait for page component
    await app.waitForComponent('AboutPage');
  });

  test('browser back and forward', async ({ page, actions }) => {
    await actions.goto('/page1');
    await actions.goto('/page2');
    
    // Go back
    await page.goBack();
    const url = page.url();
    expect(url).toContain('page1');
  });
});

