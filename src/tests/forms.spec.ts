import { test, expect } from './base/base-test-extended';

/**
 * Form testing examples
 */
test.describe('Form Tests', () => {
  test.beforeEach(async ({ actions, app }) => {
    await actions.goto('/');
    await app.waitForFrameworkReady();
  });

  test('fill and submit form', async ({ actions, heal, app }) => {
    // Wait for form component
    await app.waitForComponent('Form');
    
    // Fill form fields
    await actions.fill('NameInput', 'John Doe', { waitForState: true });
    await actions.fill('EmailInput', 'john@example.com', { waitForState: true });
    
    // Submit with auto-healing
    await heal.retry(async () => {
      await actions.click('SubmitButton', { waitForState: true });
    });
    
    // Wait for response
    await actions.waitForText('Success');
  });

  test('form validation', async ({ actions }) => {
    // Try to submit empty form
    await actions.click('SubmitButton', { waitForState: true });
    
    // Check for validation errors
    const errorVisible = await actions.isVisible('ErrorMessage');
    expect(errorVisible).toBe(true);
  });
});

