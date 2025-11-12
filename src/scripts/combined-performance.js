const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

async function runCombinedPerformanceTest() {
  console.log('Starting Combined Performance Test...');
  console.log('This will run Playwright UI tests and backend stress tests simultaneously\n');
  
  const reportsDir = path.join(__dirname, '..', '..', 'reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const uiReportPath = path.join(reportsDir, `ui-performance-${timestamp}.json`);
  const backendReportPath = path.join(reportsDir, `backend-performance-${timestamp}.json`);
  const combinedReportPath = path.join(reportsDir, `combined-performance-${timestamp}.json`);
  
  // Step 1: Start backend stress test in background
  console.log('1. Starting backend stress test (K6)...');
  let backendResults = null;
  
  try {
    const k6Output = execSync('k6 run src/config/k6.js --out json=reports/k6-temp.json', {
      encoding: 'utf-8',
      cwd: path.join(__dirname, '..', '..'),
    });
    
    if (fs.existsSync(path.join(__dirname, '..', 'reports', 'k6-temp.json'))) {
      backendResults = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'reports', 'k6-temp.json'), 'utf-8'));
      fs.writeFileSync(backendReportPath, JSON.stringify(backendResults, null, 2));
      console.log('✓ Backend stress test completed');
    }
  } catch (error) {
    console.error('Backend stress test failed:', error.message);
  }
  
  // Step 2: Run Playwright performance tests
  console.log('\n2. Running Playwright UI performance tests...');
  let uiResults = null;
  
  try {
    execSync('npx playwright test --grep @performance --reporter=json --output=reports/playwright-temp.json', {
      encoding: 'utf-8',
      cwd: path.join(__dirname, '..', '..'),
      stdio: 'inherit',
    });
    
    const playwrightTempPath = path.join(__dirname, '..', '..', 'reports', 'playwright-temp.json');
    if (fs.existsSync(playwrightTempPath)) {
      uiResults = JSON.parse(fs.readFileSync(playwrightTempPath, 'utf-8'));
      fs.writeFileSync(uiReportPath, JSON.stringify(uiResults, null, 2));
      console.log('✓ UI performance tests completed');
    }
  } catch (error) {
    console.error('UI performance tests failed:', error.message);
  }
  
  // Step 3: Combine results
  console.log('\n3. Combining results...');
  
  const combinedReport = {
    timestamp: new Date().toISOString(),
    testType: 'combined-performance',
    uiPerformance: {
      summary: uiResults ? {
        total: uiResults.stats?.total || 0,
        passed: uiResults.stats?.passed || 0,
        failed: uiResults.stats?.failed || 0,
        duration: uiResults.stats?.duration || 0,
      } : null,
      metrics: extractUIMetrics(uiResults),
      details: uiResults,
    },
    backendPerformance: {
      summary: backendResults ? {
        totalRequests: backendResults.metrics?.http_reqs?.values?.count || 0,
        failedRequests: backendResults.metrics?.http_req_failed?.values?.rate || 0,
        avgResponseTime: backendResults.metrics?.http_req_duration?.values?.avg || 0,
        p95: backendResults.metrics?.http_req_duration?.values?.['p(95)'] || 0,
        p99: backendResults.metrics?.http_req_duration?.values?.['p(99)'] || 0,
        maxVUs: backendResults.metrics?.vus?.values?.max || 0,
      } : null,
      metrics: backendResults?.metrics || null,
      details: backendResults,
    },
    correlation: {
      testDuration: Math.max(
        uiResults?.stats?.duration || 0,
        backendResults?.state?.testRunDurationMs || 0
      ),
      simultaneous: true,
    },
  };
  
  fs.writeFileSync(combinedReportPath, JSON.stringify(combinedReport, null, 2));
  console.log(`✓ Combined report saved to: ${combinedReportPath}`);
  
  // Step 4: Send to dashboard
  try {
    await axios.post('http://localhost:3000/api/performance-results', combinedReport);
    console.log('✓ Results sent to dashboard');
  } catch (error) {
    console.warn('Could not send to dashboard:', error.message);
  }
  
  // Step 5: Generate HTML report
  generateHTMLReport(combinedReport, path.join(reportsDir, `combined-performance-${timestamp}.html`));
  console.log(`✓ HTML report generated`);
  
  console.log('\n=== Combined Performance Test Complete ===');
  console.log(`UI Report: ${uiReportPath}`);
  console.log(`Backend Report: ${backendReportPath}`);
  console.log(`Combined Report: ${combinedReportPath}`);
}

function extractUIMetrics(uiResults) {
  if (!uiResults || !uiResults.suites) return null;
  
  const metrics = {
    loadTimes: [],
    firstContentfulPaint: [],
    domContentLoaded: [],
    totalBlockingTime: [],
  };
  
  // Extract performance metrics from test results
  uiResults.suites?.forEach(suite => {
    suite.specs?.forEach(spec => {
      spec.tests?.forEach(test => {
        test.results?.forEach(result => {
          if (result.attachments) {
            result.attachments.forEach(attachment => {
              if (attachment.name === 'performance-results' && attachment.body) {
                try {
                  const perfData = JSON.parse(attachment.body.toString());
                  if (perfData.loadTime) metrics.loadTimes.push(perfData.loadTime);
                  if (perfData.metrics?.browser) {
                    perfData.metrics.browser.forEach(metric => {
                      if (metric.name.includes('first-contentful-paint')) {
                        metrics.firstContentfulPaint.push(metric.duration);
                      }
                      if (metric.name.includes('dom-content-loaded')) {
                        metrics.domContentLoaded.push(metric.duration);
                      }
                    });
                  }
                } catch (e) {
                  // Ignore parse errors
                }
              }
            });
          }
        });
      });
    });
  });
  
  return metrics;
}

function generateHTMLReport(data, outputPath) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Combined Performance Test Report</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
    h1 { color: #333; }
    .section { margin: 20px 0; padding: 15px; background: #f9f9f9; border-radius: 5px; }
    .metric { display: inline-block; margin: 10px; padding: 10px; background: #e3f2fd; border-radius: 4px; }
    .metric-value { font-size: 24px; font-weight: bold; color: #1976d2; }
    .metric-label { font-size: 12px; color: #666; }
    canvas { max-width: 100%; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Combined Performance Test Report</h1>
    <p><strong>Timestamp:</strong> ${data.timestamp}</p>
    
    <div class="section">
      <h2>UI Performance Metrics</h2>
      ${data.uiPerformance.summary ? `
        <div class="metric">
          <div class="metric-value">${data.uiPerformance.summary.passed}</div>
          <div class="metric-label">Tests Passed</div>
        </div>
        <div class="metric">
          <div class="metric-value">${(data.uiPerformance.summary.duration / 1000).toFixed(2)}s</div>
          <div class="metric-label">Total Duration</div>
        </div>
      ` : '<p>No UI performance data available</p>'}
    </div>
    
    <div class="section">
      <h2>Backend Performance Metrics</h2>
      ${data.backendPerformance.summary ? `
        <div class="metric">
          <div class="metric-value">${data.backendPerformance.summary.totalRequests}</div>
          <div class="metric-label">Total Requests</div>
        </div>
        <div class="metric">
          <div class="metric-value">${(data.backendPerformance.summary.avgResponseTime).toFixed(2)}ms</div>
          <div class="metric-label">Avg Response Time</div>
        </div>
        <div class="metric">
          <div class="metric-value">${(data.backendPerformance.summary.p95).toFixed(2)}ms</div>
          <div class="metric-label">P95 Response Time</div>
        </div>
        <div class="metric">
          <div class="metric-value">${(data.backendPerformance.summary.p99).toFixed(2)}ms</div>
          <div class="metric-label">P99 Response Time</div>
        </div>
        <div class="metric">
          <div class="metric-value">${data.backendPerformance.summary.maxVUs}</div>
          <div class="metric-label">Max Virtual Users</div>
        </div>
      ` : '<p>No backend performance data available</p>'}
    </div>
    
    <div class="section">
      <h2>Response Time Distribution</h2>
      <canvas id="responseTimeChart"></canvas>
    </div>
  </div>
  
  <script>
    const backendData = ${JSON.stringify(data.backendPerformance.summary || {})};
    if (backendData.avgResponseTime) {
      const ctx = document.getElementById('responseTimeChart').getContext('2d');
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Average', 'P95', 'P99'],
          datasets: [{
            label: 'Response Time (ms)',
            data: [
              backendData.avgResponseTime,
              backendData.p95,
              backendData.p99
            ],
            backgroundColor: ['#42a5f5', '#66bb6a', '#ef5350']
          }]
        },
        options: {
          responsive: true,
          scales: {
            y: { beginAtZero: true }
          }
        }
      });
    }
  </script>
</body>
</html>
  `;
  
  fs.writeFileSync(outputPath, html);
}

// Run the test
runCombinedPerformanceTest().catch(console.error);

