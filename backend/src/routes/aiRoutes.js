const express = require('express');
const { body } = require('express-validator');
const aiController = require('../controllers/aiController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(auth);

router.post(
  '/task-suggestions',
  [
    body('prompt').trim().notEmpty().isLength({ max: 1200 }),
    body('limit').optional().isInt({ min: 1, max: 8 }),
    validate,
  ],
  aiController.suggestTasks
);

module.exports = router;
