import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://host.docker.internal:8080').replace(/\/+$/, '');
const ACCESS_TOKEN = __ENV.ACCESS_TOKEN || '';
const TENANT_ID = __ENV.TENANT_ID || '';
const SEARCH_TERM = __ENV.CRM_SEARCH || 'Cliente';
const RAMP_DURATION = __ENV.ERP_K6_RAMP || '30s';
const HOLD_DURATION = __ENV.ERP_K6_HOLD || '5m';

export const options = {
  stages: [
    { duration: RAMP_DURATION, target: 10 },
    { duration: HOLD_DURATION, target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const headers = {
    Authorization: `Bearer ${ACCESS_TOKEN}`,
    'X-Tenant-ID': TENANT_ID,
    Accept: 'application/json',
  };

  const res = http.get(
    `${BASE_URL}/api/v1/crm/customers?page=0&size=5&search=${encodeURIComponent(SEARCH_TERM)}`,
    {
      headers,
      tags: { operation: 'crm_customers_search' },
    },
  );

  check(res, {
    'CRM search 200': (r) => r.status === 200,
  });

  sleep(0.2);
}
