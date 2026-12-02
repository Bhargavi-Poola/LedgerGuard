const fs = require('fs');
const path = require('path');

const logDirectory = path.join(__dirname, '../logs');
const logFile = path.join(logDirectory, 'transactions.log');

function logTransaction(event, details = {}) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        event,
        ...details
    };

    try {
        fs.mkdirSync(logDirectory, { recursive: true });

        fs.appendFileSync(
            logFile,
            JSON.stringify(logEntry) + '\n',
            'utf8'
        );

        console.log('[TRANSACTION TRACE]', JSON.stringify(logEntry));
    } catch (error) {
        console.error('Transaction logging failed:', error.message);
    }
}

module.exports = logTransaction;
