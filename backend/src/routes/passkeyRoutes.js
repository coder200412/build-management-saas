const express = require('express');
const { body, param } = require('express-validator');
const auth = require('../middleware/auth');
const passkeyController = require('../controllers/passkeyController');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/registration/options', auth, passkeyController.getRegistrationOptions);

router.post(
  '/registration/verify',
  [
    auth,
    body('response').isObject().withMessage('Passkey registration response is required.'),
    validate,
  ],
  passkeyController.verifyRegistration
);

router.post('/authentication/options', passkeyController.getAuthenticationOptions);

router.post(
  '/authentication/verify',
  [
    body('response').isObject().withMessage('Passkey authentication response is required.'),
    validate,
  ],
  passkeyController.verifyAuthentication
);

router.get('/', auth, passkeyController.listPasskeys);

router.delete(
  '/:id',
  [
    auth,
    param('id').isUUID(),
    validate,
  ],
  passkeyController.deletePasskey
);

module.exports = router;
