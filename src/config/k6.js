import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');
const requestCount = new Counter('requests');

export const options = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp up to 10 users
    { duration: '3m', target: 10 },   // Stay at 10 users
    { duration: '1m', target: 20 },   // Ramp up to 20 users
    { duration: '3m', target: 20 },   // Stay at 20 users
    { duration: '1m', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'], // 95% of requests under 500ms, 99% under 1s
    http_req_failed: ['rate<0.01'],                  // Error rate less than 1%
    errors: ['rate<0.01'],
  },
};

export default function () {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
  
  // Test homepage
  let res = http.get(`${baseUrl}/`);
  const homeSuccess = check(res, {
    'homepage status is 200': (r) => r.status === 200,
    'homepage response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!homeSuccess);
  responseTime.add(res.timings.duration);
  requestCount.add(1);
  sleep(1);
  
  // Test API endpoint
  res = http.get(`${baseUrl}/api/health`);
  const apiSuccess = check(res, {
    'API status is 200': (r) => r.status === 200,
    'API has correct content type': (r) => r.headers['Content-Type'].includes('application/json'),
  });
  errorRate.add(!apiSuccess);
  responseTime.add(res.timings.duration);
  requestCount.add(1);
  sleep(2);
  
  // Test with POST request
  const payload = JSON.stringify({
    email: 'test@example.com',
    password: 'test123',
  });
  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };
  res = http.post(`${baseUrl}/api/login`, payload, params);
  const postSuccess = check(res, {
    'POST status is 200 or 401': (r) => r.status === 200 || r.status === 401,
  });
  errorRate.add(!postSuccess);
  responseTime.add(res.timings.duration);
  requestCount.add(1);
  sleep(1);
}

export function handleSummary(data) {
  return {
    'reports/k6-summary.json': JSON.stringify(data, null, 2),
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options) {
  // Simple text summary
  return `
K6 Performance Test Summary
===========================
Duration: ${data.state.testRunDurationMs / 1000}s
VUs: ${data.metrics.vus.values.max}
Requests: ${data.metrics.http_reqs.values.count}
Failed: ${data.metrics.http_req_failed.values.rate * 100}%
P95: ${data.metrics.http_req_duration.values['p(95)']}ms
P99: ${data.metrics.http_req_duration.values['p(99)']}ms
  `;
}

