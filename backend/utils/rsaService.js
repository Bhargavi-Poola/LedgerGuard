const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const privateKeyPath = path.join(__dirname, '../keys/private.pem');
const publicKeyPath = path.join(__dirname, '../keys/public.pem');

const privateKey = fs.readFileSync(privateKeyPath, 'utf8');
const publicKey = fs.readFileSync(publicKeyPath, 'utf8');

// Generate RSA-SHA256 digital signature
function generateSignature(payload) {
    const signer = crypto.createSign('RSA-SHA256');

    signer.update(JSON.stringify(payload));
    signer.end();

    return signer.sign(privateKey, 'base64');
}

// Verify RSA-SHA256 digital signature
function verifySignature(payload, signature) {
    const verifier = crypto.createVerify('RSA-SHA256');

    verifier.update(JSON.stringify(payload));
    verifier.end();

    return verifier.verify(publicKey, signature, 'base64');
}

module.exports = {
    generateSignature,
    verifySignature
};