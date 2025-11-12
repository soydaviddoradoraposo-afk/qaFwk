import { test as baseTest, BaseTestFixtures } from './base-test';
import { CommonActions } from './common-actions';

/**
 * Extended base test with common actions pre-bound
 */
export interface ExtendedBaseTestFixtures extends BaseTestFixtures {
  // Common actions helper
  actions: CommonActions;
}

/**
 * Extended test with actions helper
 */
export const test = baseTest.extend<ExtendedBaseTestFixtures>({
  actions: async ({ page, app }, use) => {
    const actions = new CommonActions(page, app);
    await use(actions);
  },
});

export { expect } from './base-test';

