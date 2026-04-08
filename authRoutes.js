const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { registerValidation, loginValidation } = require('../validators/userValidator');

// Public
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);

// Protected
router.get('/me', protect, getMe);

module.exports = router;
