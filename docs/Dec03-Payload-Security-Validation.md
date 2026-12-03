\# Week 4 - Day 3: Payload Security \& Validation



\*\*Date:\*\* December 3, 2026  

\*\*Project:\*\* LedgerGuard



\## Objective

Implement server-side payload validation to protect ledger transaction APIs against invalid and malicious input.



\## Controller Validations



1\. Request body must be a valid JSON object.

2\. Amount must be a number.

3\. Amount must be positive.

4\. Maximum transaction amount is ₹10,00,000.

5\. Amount supports up to 2 decimal places.

6\. Description must be a non-empty string.

7\. Description must not exceed 200 characters.

8\. Description is trimmed before processing.



\## MongoDB Schema Validations



\- Amount minimum: 0.01

\- Amount maximum: 1,000,000

\- Description is required.

\- Description is trimmed.

\- Maximum description length: 200 characters.



\## Security Testing Results



| Test Case | Expected Status | Result |

|---|---|---|

| Description with 201 characters | 400 | PASS |

| Whitespace-only description | 400 | PASS |

| Negative amount | 400 | PASS |

| Amount exceeding 1,000,000 | 400 | PASS |

| Amount with 3 decimal places | 400 | PASS |

| Amount provided as string | 400 | PASS |

| Array instead of JSON object | 400 | PASS |



\## Verification



\- Backend syntax checks passed.

\- MongoDB schema syntax check passed.

\- Backend restarted successfully.

\- MongoDB connected successfully.

\- Redis connected successfully.

\- All seven negative API validation tests returned HTTP 400.

\- Invalid requests were rejected before transaction creation.



\## Files Updated



\- backend/controllers/ledgerController.js

\- backend/models/Ledger.js



\## Outcome



Successfully implemented and tested server-side payload security and validation for LedgerGuard transaction APIs.

