import http from "k6/http";
import { check, sleep } from "k6";

/**
 * Result-Day Load Test (Stage 14)
 * Simulates 200 concurrent users hitting the cached landing page, login page,
 * and health endpoint on result release day.
 *
 * Run:
 *   BASE_URL=https://your-school.vercel.app k6 run scripts/load-test-result-day.k6.js
 */
export const options = {
  stages: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 200 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

export default function () {
  const homeRes = http.get(`${BASE_URL}/`);
  check(homeRes, {
    "landing status is 200": (r) => r.status === 200,
  });

  const loginRes = http.get(`${BASE_URL}/login`);
  check(loginRes, {
    "login page is 200": (r) => r.status === 200,
  });

  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    "health endpoint is 200": (r) => r.status === 200,
  });

  sleep(1);
}
