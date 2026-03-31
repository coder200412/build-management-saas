const express = require('express');
const { body, param, query } = require('express-validator');
const taskController = require('../controllers/taskController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional({ checkFalsy: true }).isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    query('priority').optional({ checkFalsy: true }).isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    query('categoryId').optional({ checkFalsy: true }).isUUID(),
    query('search').optional({ checkFalsy: true }).isString().trim(),
    query('dueFrom').optional({ checkFalsy: true }).isISO8601(),
    query('dueTo').optional({ checkFalsy: true }).isISO8601(),
    query('sortBy').optional({ checkFalsy: true }).isIn(['createdAt', 'updatedAt', 'dueDate', 'title', 'priority']),
    query('sortOrder').optional({ checkFalsy: true }).isIn(['asc', 'desc']),
    validate,
  ],
  taskController.list
);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  taskController.getById
);

router.post(
  '/',
  [
    body('title').trim().notEmpty().isLength({ max: 200 }),
    body('description').optional({ nullable: true }).isString().isLength({ max: 4000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
    body('reminderAt').optional({ nullable: true }).isISO8601(),
    body('categoryId').optional({ nullable: true }).isUUID(),
    validate,
  ],
  taskController.create
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional({ nullable: true }).isString().isLength({ max: 4000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
    body('reminderAt').optional({ nullable: true }).isISO8601(),
    body('categoryId').optional({ nullable: true }).isUUID(),
    body('position').optional().isInt({ min: 0 }),
    validate,
  ],
  taskController.update
);

router.post(
  '/reorder',
  [
    body('updates').isArray({ min: 1 }),
    body('updates.*.id').isUUID(),
    body('updates.*.status').isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    body('updates.*.position').isInt({ min: 0 }),
    validate,
  ],
  taskController.reorder
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  taskController.remove
);

module.exports = router;
