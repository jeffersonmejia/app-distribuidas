import http from 'k6/http';
import { check, sleep } from 'k6';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const BASE_URL = (__ENV.BASE_URL || 'http://host.docker.internal:8080').replace(/\/+$/, '');
const ACCESS_TOKEN = __ENV.ACCESS_TOKEN || '';
const TENANT_ID = __ENV.TENANT_ID || '';
const PRODUCT_ID = __ENV.PRODUCT_ID || '';
const PRODUCT_UNIT = __ENV.PRODUCT_UNIT || 'unit';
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
    http_req_duration: ['p(95)<1000'],
  },
};

export default function () {
  const payload = JSON.stringify({
    saleId: uuidv4(),
    lines: [
      {
        productId: PRODUCT_ID,
        unit: PRODUCT_UNIT,
        quantity: '1',
      },
    ],
  });

  const res = http.post(`${BASE_URL}/api/v1/pos/sales`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'X-Tenant-ID': TENANT_ID,
    },
    tags: { operation: 'pos_sale_create' },
  });

  check(res, {
    'POS sale created (201)': (r) => r.status === 201,
  });

  sleep(0.2);
}
