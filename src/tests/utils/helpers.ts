import { Page } from '@playwright/test';

export class TestHelpers {
  static async waitForNetworkIdle(page: Page, timeout = 30000) {
    await page.waitForLoadState('networkidle', { timeout });
  }

  static async takeScreenshot(page: Page, name: string) {
    await page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: true });
  }

  static async getConsoleErrors(page: Page): Promise<string[]> {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    return errors;
  }

  static async getNetworkErrors(page: Page): Promise<string[]> {
    const errors: string[] = [];
    page.on('response', response => {
      if (response.status() >= 400) {
        errors.push(`${response.url()} - ${response.status()}`);
      }
    });
    return errors;
  }

  static async measurePageLoad(page: Page): Promise<number> {
    const startTime = Date.now();
    await page.waitForLoadState('networkidle');
    return Date.now() - startTime;
  }

  static async waitForElementWithRetry(
    page: Page,
    selector: string,
    maxRetries = 3,
    timeout = 5000
  ) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await page.waitForSelector(selector, { timeout });
        return true;
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        await page.waitForTimeout(1000);
      }
    }
    return false;
  }
}

