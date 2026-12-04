
const express = require('express');
const router = express.Router();
const { loginLimiter } = require('../middleware/rateLimiter');
const {
    registerUser,
    loginUser
} = require('../controllers/authController');

// Registration API
router.post('/register', registerUser);

// Login API
router.post('/login', loginLimiter, loginUser);
module.exports = router;