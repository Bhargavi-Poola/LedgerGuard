const { randomUUID } = require('crypto');
const logTransaction = require('../utils/transactionLogger');

const ledgerSchema = require('../models/Ledger');
const { acquireLock, releaseLock } = require('../config/distributedLock');

const {
    generateSignature,
    verifySignature
} = require('../utils/rsaService');

// Calculate current balance
async function calculateBalance(Ledger, session = null) {
    let aggregation = Ledger.aggregate([
        {
            $group: {
                _id: null,
                totalCredits: {
                    $sum: {
                        $cond: [
                            { $eq: ['$type', 'CREDIT'] },
                            '$amount',
                            0
                        ]
                    }
                },
                totalDebits: {
                    $sum: {
                        $cond: [
                            { $eq: ['$type', 'DEBIT'] },
                            '$amount',
                            0
                        ]
                    }
                }
            }
        }
    ]);

    if (session) {
        aggregation = aggregation.session(session);
    }

    const result = await aggregation;

    const credits = result[0]?.totalCredits || 0;
    const debits = result[0]?.totalDebits || 0;

    return {
        totalCredits: Number(credits.toFixed(2)),
        totalDebits: Number(debits.toFixed(2)),
        balance: Number((credits - debits).toFixed(2))
    };
}

// Create Credit or Debit Transaction
async function createTransaction(req, res, type) {
    let lock = null;
    let session = null;

    const traceId = randomUUID();
    let transactionId = null;

    logTransaction('TRANSACTION_REQUESTED', {
        traceId,
        type,
        tenantId: req.user?.tenantId?.toString() || null
    });

    try {

        // Validate request body
        if (
            !req.body ||
            typeof req.body !== 'object' ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Request body must be a valid JSON object'
            });
        }

        const { amount, description } = req.body;

        // Validate authenticated tenant
        if (!req.user || !req.user.tenantId) {
            return res.status(401).json({
                success: false,
                message: 'Authenticated tenant information is missing'
            });
        }

        // Validate amount
        if (
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            amount > 1000000 ||
            Math.round(amount * 100) !== amount * 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be a positive number with up to 2 decimal places and maximum limit of 1000000'
            });
        }

        // Validate description
        if (
            typeof description !== 'string' ||
            !description.trim() ||
            description.trim().length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: 'Description must be a non-empty string with a maximum of 200 characters'
            });
        }

        const Ledger = req.tenantConnection.model(
            'Ledger',
            ledgerSchema
        );

        // Acquire distributed lock
        lock = await acquireLock(`ledger:${req.user.tenantId}`);

        if (lock) {
            logTransaction('TRANSACTION_LOCK_ACQUIRED', {
                traceId,
                tenantId: req.user.tenantId.toString(),
                type
            });
        }

        if (!lock) {
            logTransaction('TRANSACTION_REJECTED', {
                traceId,
                tenantId: req.user.tenantId.toString(),
                type,
                reason: 'Redis lock unavailable'
            });

            return res.status(409).json({
                success: false,
                message: 'Another transaction is being processed. Please try again.'
            });
        }

        // Start MongoDB session
        session = await req.tenantConnection.startSession();

        // Start transaction
        session.startTransaction();

        logTransaction('TRANSACTION_STARTED', {
            traceId,
            tenantId: req.user.tenantId.toString(),
            type
        });

        console.log('MongoDB transaction started');

        // Calculate current balance inside transaction
        const current = await calculateBalance(Ledger, session);

        // Check sufficient balance for debit
        if (type === 'DEBIT' && current.balance < amount) {

            await session.abortTransaction();

            logTransaction('TRANSACTION_REJECTED', {
                traceId,
                tenantId: req.user.tenantId.toString(),
                type,
                reason: 'Insufficient balance',
                currentBalance: current.balance,
                requestedAmount: amount
            });

            console.log('Transaction aborted: Insufficient balance');

            return res.status(400).json({
                success: false,
                message: 'Insufficient balance',
                currentBalance: current.balance
            });
        }

        // Prepare transaction payload
        transactionId = `txn_${randomUUID()}`;

        const transactionData = {
            transactionId,
            tenantId: req.user.tenantId.toString(),
            eventId: req.eventId || `evt_${randomUUID()}`,
            type,
            amount,
            description: description.trim()
        };

        // Generate RSA-SHA256 digital signature
        const signature = generateSignature(transactionData);

        // Save signed transaction
        const createdTransactions = await Ledger.create(
            [
                {
                    ...transactionData,
                    tenantId: req.user.tenantId,
                    signature
                }
            ],
            {
                session
            }
        );

        const transaction = createdTransactions[0];

        // Calculate updated balance inside transaction
        const updated = await calculateBalance(Ledger, session);

        // Commit transaction
        await session.commitTransaction();

        logTransaction('TRANSACTION_COMMITTED', {
            traceId,
            transactionId,
            tenantId: req.user.tenantId.toString(),
            type,
            amount,
            balance: updated.balance
        });

        console.log('MongoDB transaction committed successfully');

        return res.status(201).json({
            success: true,
            message: `${type} transaction created successfully`,
            transaction,
            balance: updated.balance
        });

    } catch (error) {

        logTransaction('TRANSACTION_FAILED', {
            traceId,
            transactionId,
            tenantId: req.user?.tenantId?.toString() || null,
            type,
            error: error.message
        });

        // Rollback transaction if an error occurs
        if (session && session.inTransaction()) {
            try {
                await session.abortTransaction();

                logTransaction('TRANSACTION_ROLLED_BACK', {
                    traceId,
                    transactionId,
                    tenantId: req.user?.tenantId?.toString() || null,
                    type
                });

                console.log('MongoDB transaction rolled back');

            } catch (rollbackError) {
                console.error('Rollback Error:', rollbackError.message);
            }
        }

        console.error('Ledger Transaction Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to process ledger transaction'
        });

    } finally {

        // End MongoDB session
        if (session) {
            try {
                await session.endSession();

                logTransaction('TRANSACTION_SESSION_ENDED', {
                    traceId,
                    transactionId,
                    tenantId: req.user?.tenantId?.toString() || null,
                    type
                });

                console.log('MongoDB session ended');

            } catch (error) {
                console.error('Session End Error:', error.message);
            }
        }

        // Release distributed lock
        if (lock) {
            try {
                await releaseLock(lock);

                logTransaction('TRANSACTION_LOCK_RELEASED', {
                    traceId,
                    transactionId,
                    tenantId: req.user?.tenantId?.toString() || null,
                    type
                });

                console.log('Distributed lock released');

            } catch (error) {
                console.error('Lock Release Error:', error.message);
            }
        }
    }
}

// Credit API
const createCredit = (req, res) => {
    return createTransaction(req, res, 'CREDIT');
};

// Debit API
const createDebit = (req, res) => {
    return createTransaction(req, res, 'DEBIT');
};

// Get Current Balance
const getBalance = async (req, res) => {
    try {
        const Ledger = req.tenantConnection.model(
            'Ledger',
            ledgerSchema
        );

        const balance = await calculateBalance(Ledger);

        return res.status(200).json({
            success: true,
            balance
        });

    } catch (error) {
        console.error('Get Balance Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch balance'
        });
    }
};

// Get Transaction History
const getTransactions = async (req, res) => {
    try {
        const Ledger = req.tenantConnection.model(
            'Ledger',
            ledgerSchema
        );

        const transactions = await Ledger.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: transactions.length,
            transactions
        });

    } catch (error) {
        console.error('Get Transactions Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch transactions'
        });
    }
};

// Verify Transaction Digital Signature
const verifyTransactionSignature = async (req, res) => {
    try {
        const { transactionId } = req.params;

        const Ledger = req.tenantConnection.model(
            'Ledger',
            ledgerSchema
        );

        const transaction = await Ledger.findOne({ transactionId });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        const payload = {
            transactionId: transaction.transactionId,
            tenantId: transaction.tenantId.toString(),
            eventId: transaction.eventId,
            type: transaction.type,
            amount: transaction.amount,
            description: transaction.description
        };

        const isValid = verifySignature(
            payload,
            transaction.signature
        );

        return res.status(200).json({
            success: true,
            transactionId,
            signatureValid: isValid
        });

    } catch (error) {
        console.error('Signature Verification Error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to verify transaction signature'
        });
    }
};

module.exports = {
    createCredit,
    createDebit,
    getBalance,
    getTransactions,
    verifyTransactionSignature
};