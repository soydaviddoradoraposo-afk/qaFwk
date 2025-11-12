# Complete Testing Guide

## Table of Contents

1. [Unified Testing](#unified-testing)
2. [Writing Tests](#writing-tests)
3. [Advanced Features](#advanced-features)
4. [Framework-Specific Helpers](#framework-specific-helpers)

## Unified Testing

The framework automatically detects whether you're testing a React, Vue, or plain HTML application. Write tests once, they work everywhere.

### Basic Test

```typescript
import { test, expect } from '../base/base-test-extended';

test('my test', async ({ actions, app, heal }) => {
  await actions.goto('/');
  await app.waitForFrameworkReady();
  await actions.click('Button', { waitForState: true });
});
```

### Available Fixtures

- `actions` - Common actions (click, fill, navigate, etc.)
- `app` - Unified framework helper (auto-detects React/Vue)
- `heal` - Auto-healing retry wrapper
- `a11y` - Accessibility checking
- `perf` - Performance measurement
- `network` - Network interception
- `storage` - Storage management
- `visual` - Visual regression

## Writing Tests

### Form Testing

```typescript
test('form submission', async ({ actions, app, heal }) => {
  await actions.goto('/contact');
  await app.waitForComponent('ContactForm');
  
  await actions.fill('NameInput', 'John', { waitForState: true });
  await actions.fill('EmailInput', 'john@example.com', { waitForState: true });
  
  await heal.retry(async () => {
    await actions.click('SubmitButton', { waitForState: true });
  });
  
  await actions.waitForText('Message sent');
});
```

### Navigation Testing

```typescript
test('navigate between pages', async ({ actions, app }) => {
  await actions.navigate('/about');
  const route = await actions.getCurrentRoute();
  expect(route).toContain('/about');
});
```

### Store Management (Redux/Vuex)

```typescript
test('update store', async ({ actions, app }) => {
  await actions.dispatchAction('fetchUser', { userId: 123 });
  await app.waitForStateUpdate();
  
  const state = await actions.getStoreState('user');
  expect(state).toBeDefined();
});
```

## Advanced Features

### Network Interception

```typescript
test('mock API', async ({ network }) => {
  await network.intercept([
    {
      url: '/api/users',
      response: { users: [...] },
      status: 200,
    },
  ]);
  
  await actions.goto('/users');
});
```

### Performance Monitoring

```typescript
test('performance', async ({ perf }) => {
  const duration = await perf.measure('operation', async () => {
    await actions.click('Button');
  });
  
  expect(duration).toBeLessThan(5000);
});
```

### Visual Regression

```typescript
test('visual test', async ({ visual }) => {
  const result = await visual.snapshot('homepage', {
    fullPage: true,
    threshold: 0.2,
  });
  
  expect(result.passed).toBe(true);
});
```

## Framework-Specific Helpers

### React Helpers

```typescript
// Wait for React component
await app.waitForComponent('App');

// Get component props
const props = await app.getComponentData('Button');

// React Router navigation
await app.navigateTo('/about');
```

### Vue Helpers

```typescript
// Wait for Vue component
await app.waitForComponent('App');

// Get component data
const data = await app.getComponentData('Counter');

// Vue Router navigation
await app.navigateTo('/about');
```

The unified helpers automatically use the correct framework helpers internally. You don't need to specify which framework you're using!

## Best Practices

1. **Always wait for framework**: `await app.waitForFrameworkReady()`
2. **Use auto-healing**: `await heal.retry(async () => { ... })`
3. **Wait for state updates**: Use `{ waitForState: true }` option
4. **Use component names**: `'Button'` instead of `'button:nth-child(3)'`
5. **Check accessibility**: Run `a11y.check()` in critical flows

## Examples

See test files in `src/tests/`:
- `basic.spec.ts` - Basic functionality
- `forms.spec.ts` - Form testing
- `navigation.spec.ts` - Navigation testing

