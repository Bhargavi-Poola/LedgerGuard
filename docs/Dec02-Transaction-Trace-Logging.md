\# Day 2 – Transaction Trace Logging



\## Objective

Implemented structured JSON logging to trace ledger transaction execution and monitor its complete lifecycle.



\## Implementation

\- Created `backend/utils/transactionLogger.js`.

\- Implemented unique UUID-based trace IDs.

\- Integrated transaction logging into `ledgerController.js`.

\- Logs are stored in `backend/logs/transactions.log`.

\- Transaction events are displayed in the backend console.

\- Updated `.gitignore` to exclude transaction log files.



\## Events Logged

\- TRANSACTION\_REQUESTED

\- TRANSACTION\_LOCK\_ACQUIRED

\- TRANSACTION\_STARTED

\- TRANSACTION\_REJECTED

\- TRANSACTION\_COMMITTED

\- TRANSACTION\_FAILED

\- TRANSACTION\_ROLLED\_BACK

\- TRANSACTION\_SESSION\_ENDED

\- TRANSACTION\_LOCK\_RELEASED



\## Testing and Verification

\- Standalone logger test passed.

\- JSON log file creation verified.

\- Successful DEBIT transaction logging verified.

\- Same trace ID maintained across transaction lifecycle events.

\- Transaction ID, tenant ID, amount and updated balance recorded.

\- Git ignore verification passed.



\## Security

\- Transaction logs are excluded from Git.

\- Sensitive credentials and private RSA keys are not logged.



\## Pending Verification

\- Insufficient-balance rejection flow.

