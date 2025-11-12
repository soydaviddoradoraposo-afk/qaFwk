import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';

interface TestReport {
  timestamp: string;
  testId: string;
  title: string;
  status: string;
  duration: number;
  error?: string;
  screenshot?: string;
  video?: string;
  accessibility?: any;
  performance?: any;
  metadata?: any;
}

export default class CustomReporter implements Reporter {
  private results: TestReport[] = [];
  private outputFile: string;

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile || 'reports/custom-results.json';
  }

  onBegin(config: FullConfig, suite: Suite) {
    // Ensure reports directory exists
    const reportsDir = path.dirname(this.outputFile);
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const report: TestReport = {
      timestamp: new Date().toISOString(),
      testId: test.id,
      title: test.title,
      status: result.status,
      duration: result.duration,
      error: result.error?.message,
      screenshot: result.attachments.find(a => a.name === 'screenshot')?.path,
      video: result.attachments.find(a => a.name === 'video')?.path,
      metadata: {
        retry: result.retry,
        workerIndex: result.workerIndex,
        projectName: test.parent.project()?.name,
      }
    };

    // Extract accessibility results if available
    if (result.attachments.find(a => a.name === 'accessibility-results')) {
      const accAttachment = result.attachments.find(a => a.name === 'accessibility-results');
      if (accAttachment?.body) {
        report.accessibility = JSON.parse(accAttachment.body.toString());
      }
    }

    // Extract performance results if available
    if (result.attachments.find(a => a.name === 'performance-results')) {
      const perfAttachment = result.attachments.find(a => a.name === 'performance-results');
      if (perfAttachment?.body) {
        report.performance = JSON.parse(perfAttachment.body.toString());
      }
    }

    this.results.push(report);
  }

  onEnd(result: FullResult) {
    const reportData = {
      summary: {
        total: this.results.length,
        passed: this.results.filter(r => r.status === 'passed').length,
        failed: this.results.filter(r => r.status === 'failed').length,
        skipped: this.results.filter(r => r.status === 'skipped').length,
        duration: this.results.reduce((sum, r) => sum + r.duration, 0),
      },
      results: this.results,
      timestamp: new Date().toISOString(),
    };

    fs.writeFileSync(this.outputFile, JSON.stringify(reportData, null, 2));
    
    // Also send to dashboard database
    this.sendToDashboard(reportData);
  }

  private async sendToDashboard(data: any) {
    try {
      const axios = require('axios');
      const dashboardUrl = process.env.DASHBOARD_URL || 'http://localhost:3000';
      await axios.post(`${dashboardUrl}/api/results`, data);
    } catch (error) {
      // Dashboard might not be running, that's okay
      // Silently fail - dashboard is optional
    }
  }
}

