const express = require('express');
const { body, param, query } = require('express-validator');
const userController = require('../controllers/userController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = express.Router();

router.use(auth);
router.use(requireRole('ADMIN'));

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isString().trim(),
    validate,
  ],
  userController.list
);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  userController.getById
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('firstName').optional().trim().notEmpty().isLength({ max: 80 }),
    body('lastName').optional().trim().notEmpty().isLength({ max: 80 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('role').optional().isIn(['USER', 'ADMIN']),
    body('password').optional().isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    }),
    validate,
  ],
  userController.update
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  userController.remove
);

router.patch(
  '/:id/toggle-status',
  [param('id').isUUID(), validate],
  userController.toggleStatus
);

module.exports = router;
