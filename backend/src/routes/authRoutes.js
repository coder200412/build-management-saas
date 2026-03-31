const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('firstName').trim().notEmpty().isLength({ max: 80 }),
    body('lastName').trim().notEmpty().isLength({ max: 80 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    }),
    validate,
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    validate,
  ],
  authController.login
);

router.post(
  '/google/register',
  [
    body('code').trim().notEmpty().withMessage('Google authorization code is required.'),
    body('redirectUri').trim().notEmpty().withMessage('Google redirect origin is required.'),
    validate,
  ],
  authController.googleRegister
);

router.post(
  '/google/login',
  [
    body('code').trim().notEmpty().withMessage('Google authorization code is required.'),
    body('redirectUri').trim().notEmpty().withMessage('Google redirect origin is required.'),
    validate,
  ],
  authController.googleLogin
);

router.post(
  '/verify-code',
  [
    body('challengeId').isUUID(),
    body('code').trim().matches(/^\d{6}$/).withMessage('Verification code must be 6 digits.'),
    validate,
  ],
  authController.verifyCode
);

router.post(
  '/resend-code',
  [
    body('challengeId').isUUID(),
    validate,
  ],
  authController.resendCode
);

router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', auth, authController.me);

module.exports = router;
