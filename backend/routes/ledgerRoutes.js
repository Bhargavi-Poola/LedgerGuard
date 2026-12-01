const express = require('express');
const router = express.Router();

const { getAnalytics } = require('../controllers/analyticsController');
const { getMonthlyUsage } = require('../controllers/usageController');
const verifyToken = require('../middleware/authMiddleware');
const identifyTenant = require('../middleware/tenantMiddleware');
const idempotencyMiddleware = require('../middleware/idempotencyMiddleware');

const {
    createCredit,
    createDebit,
    getBalance,
    getTransactions,
    verifyTransactionSignature
} = require('../controllers/ledgerController');

// Credit transaction
router.post(
    '/credit',
    verifyToken,
    identifyTenant,
    idempotencyMiddleware,
    createCredit
);

// Debit transaction
router.post(
    '/debit',
    verifyToken,
    identifyTenant,
    idempotencyMiddleware,
    createDebit
);

// Get current balance
router.get(
    '/balance',
    verifyToken,
    identifyTenant,
    getBalance
);

// Get transaction history
router.get(
    '/transactions',
    verifyToken,
    identifyTenant,
    getTransactions
);
// Verify Transaction Signature
router.get(
    '/verify/:transactionId',
    verifyToken,
    identifyTenant,
    verifyTransactionSignature
);

// Get Ledger Analytics
router.get(
    '/analytics',
    verifyToken,
    identifyTenant,
    getAnalytics
);
// Get Monthly Resource Usage
router.get(
    '/usage',
    verifyToken,
    identifyTenant,
    getMonthlyUsage
);
module.exports = router;