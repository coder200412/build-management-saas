const express = require('express');
const { body, param } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/', categoryController.list);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  categoryController.getById
);

router.post(
  '/',
  [
    body('name').trim().notEmpty().isLength({ max: 100 }),
    body('description').optional({ nullable: true }).isString().isLength({ max: 300 }),
    body('color').optional().matches(/^#[0-9A-F]{6}$/i),
    validate,
  ],
  categoryController.create
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('description').optional({ nullable: true }).isString().isLength({ max: 300 }),
    body('color').optional().matches(/^#[0-9A-F]{6}$/i),
    validate,
  ],
  categoryController.update
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  categoryController.remove
);

module.exports = router;
