import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://host.docker.internal:8080').replace(/\/+$/, '');
const ACCESS_TOKEN = __ENV.ACCESS_TOKEN || '';
const TENANT_ID = __ENV.TENANT_ID || '';
const PRODUCT_ID = __ENV.PRODUCT_ID || '';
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

  const listRes = http.get(`${BASE_URL}/api/v1/inventory/products?page=0&size=5`, {
    headers,
    tags: { operation: 'inventory_catalog_list' },
  });

  check(listRes, {
    'Inventory list 200': (r) => r.status === 200,
  });

  if (PRODUCT_ID) {
    const availRes = http.get(
      `${BASE_URL}/api/v1/inventory/products/${encodeURIComponent(PRODUCT_ID)}/availability`,
      {
        headers,
        tags: { operation: 'inventory_availability_get' },
      },
    );

    check(availRes, {
      'Inventory availability 200': (r) => r.status === 200,
    });
  }

  sleep(0.2);
}
