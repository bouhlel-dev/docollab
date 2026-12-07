/**
 * HTTP load test for the Docollab API using k6.
 *
 * The workload signs in once in `setup()`, then each virtual user browses the
 * document list/detail/revisions endpoints with a short think time. Traffic is
 * tagged by endpoint so Prometheus/Grafana can split latency by route.
 *
 * Run against a dev or production API:
 *
 *   npm run load:http
 *   $env:BASE_URL='http://localhost:3002'; npm run load:http
 *
 * Requires the k6 binary on PATH: https://grafana.com/docs/k6/latest/set-up/install-k6/
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
const EMAIL = __ENV.LOAD_EMAIL || 'demo@docollab.dev';
const PASSWORD = __ENV.LOAD_PASSWORD || 'docollab-demo';
const DOC = __ENV.LOAD_DOC || 'demo-atlas';
const SESSION_COOKIE = 'docollab_session';

const apiErrors = new Rate('docollab_api_errors');
const apiLatency = new Trend('docollab_api_request_duration', true);
const apiRequests = new Counter('docollab_api_requests');

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 10 },
        { duration: '60s', target: 25 },
        { duration: '120s', target: 25 },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '10s',
      tags: { scenario: 'browse' },
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{scenario:browse}': ['p(95)<500', 'p(99)<1200'],
    docollab_api_errors: ['rate<0.01'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

export function setup() {
  const res = http.post(
    `${BASE_URL}/api/auth/signin`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { endpoint: 'auth.signin' },
    },
  );
  if (res.status !== 200) {
    throw new Error(`sign-in failed: ${res.status} ${res.body}`);
  }
  const cookies = res.cookies[SESSION_COOKIE];
  if (!cookies || cookies.length === 0) {
    throw new Error(`sign-in response did not set the ${SESSION_COOKIE} cookie`);
  }
  return { session: cookies[0].value };
}

function get(path, endpoint, data) {
  const res = http.get(`${BASE_URL}${path}`, { tags: { endpoint } });
  const ok = check(res, {
    [`${endpoint} returns 200`]: (r) => r.status === 200,
  });
  apiErrors.add(!ok, { endpoint });
  apiLatency.add(res.timings.duration, { endpoint });
  apiRequests.add(1, { endpoint });
  return res;
}

export default function (data) {
  // setup() runs once per test; each VU reuses the resulting session cookie.
  http.cookieJar().set(BASE_URL, SESSION_COOKIE, data.session, { path: '/' });

  get('/healthz', 'health', data);
  get('/api/auth/me', 'auth.me', data);
  get('/api/documents', 'documents.list', data);
  get(`/api/documents/${DOC}`, 'documents.get', data);
  get(`/api/documents/${DOC}/revisions`, 'documents.revisions', data);

  sleep(0.3 + Math.random() * 0.5);
}
