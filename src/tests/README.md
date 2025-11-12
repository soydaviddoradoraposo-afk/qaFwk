# Tests Directory

Minimal, functional test structure for unified testing (React, Vue, or HTML).

## Structure

```
src/tests/
├── base/              # Base test fixtures
├── utils/             # Utility helpers
├── basic.spec.ts      # Basic test examples
├── forms.spec.ts      # Form testing
└── navigation.spec.ts # Navigation testing
```

## Quick Start

```typescript
import { test, expect } from './base/base-test-extended';

test('my test', async ({ actions, app, heal }) => {
  await actions.goto('/');
  await app.waitForFrameworkReady();
  await actions.click('Button', { waitForState: true });
});
```

## Available Fixtures

- `actions` - Common actions (click, fill, navigate, etc.)
- `app` - Unified framework helper (auto-detects React/Vue)
- `heal` - Auto-healing retry wrapper
- `a11y` - Accessibility checking
- `perf` - Performance measurement
- `network` - Network interception
- `storage` - Storage management
- `visual` - Visual regression

## Running Tests

```bash
make test              # All tests
npx playwright test basic    # Specific file
make test-ui           # UI mode
```

See [Complete Testing Guide](../../docs/GUIDE.md) for detailed documentation.
