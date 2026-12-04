\# Dec 04 – API Rate Limiting \& Brute-Force Protection



\## Project

LedgerGuard – Secure Multi-Tenant Billing Platform



\## Objective

Implement API rate limiting and login brute-force protection to prevent excessive requests and repeated unauthorized login attempts.



\## 1. Technology Used

\- Node.js

\- Express.js

\- express-rate-limit

\- JavaScript



\## 2. Global API Rate Limiting



Configured a global rate limiter for all `/api` endpoints.



Configuration:

\- Time Window: 15 minutes

\- Maximum Requests: 100 per IP

\- HTTP Status: 429 – Too Many Requests

\- Standard Rate Limit Headers enabled.



\## 3. Login Brute-Force Protection



Configured a separate rate limiter for the login endpoint.



Endpoint: POST `/api/auth/login`



Configuration:

\- Time Window: 15 minutes

\- Maximum Attempts: 5 per IP

\- HTTP Status: 429 – Too Many Requests



\## 4. Implementation Files



\- `backend/middleware/rateLimiter.js`

\- `backend/server.js`

\- `backend/routes/authRoutes.js`

\- `backend/package.json`

\- `backend/package-lock.json`



\## 5. Testing Results



| Test Case | Expected Result | Actual Result |

|---|---|---|

| Repeated invalid login attempts | HTTP 429 | Passed |

| Login attempts beyond 5 | HTTP 429 | Passed |

| Global API requests within limit | HTTP 200 | Passed |

| Global API request limit exceeded | HTTP 429 | Passed |

| Global limiter trigger point | Request 101 | Passed |



\## 6. Error Response



Login rate limit response:



```json

{

&#x20; "success": false,

&#x20; "message": "Too many login attempts. Please try again after 15 minutes."

}

```



Global rate limit response:



```json

{

&#x20; "success": false,

&#x20; "message": "Too many requests. Please try again after 15 minutes."

}

```



\## 7. Security Benefits



\- Reduces brute-force login attempts.

\- Limits excessive API requests.

\- Helps protect backend resources.

\- Provides HTTP 429 responses when limits are exceeded.



\## 8. Conclusion



Successfully implemented and tested global API rate limiting and login brute-force protection in LedgerGuard.



Both rate limiters returned HTTP 429 when their configured limits were exceeded.



Note: The default in-memory rate limiter store resets when the backend restarts and is not shared across multiple server instances.

