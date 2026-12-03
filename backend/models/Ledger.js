const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({

    transactionId: {
        type: String,
        required: true,
        unique: true
    },

    tenantId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    eventId: {
        type: String,
        required: true,
        unique: true
    },

    type: {
        type: String,
        enum: ['CREDIT', 'DEBIT'],
        required: true
    },

    amount: {
        type: Number,
        required: true,
        min: [0.01, 'Amount must be at least 0.01'],
        max: [1000000, 'Amount cannot exceed 1000000']
    },

    description: {
        type: String,
        trim: true,
        required: true,
        maxlength: [200, 'Description cannot exceed 200 characters']
    },

    signature: {
        type: String,
        required: true
    }

}, {
    timestamps: true
});

// Export schema for tenant-specific database usage
module.exports = ledgerSchema;