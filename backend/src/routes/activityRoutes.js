const express = require('express');
const { query } = require('express-validator');
const activityController = require('../controllers/activityController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(auth);

router.get(
  '/',
  [
    query('limit').optional().isInt({ min: 1, max: 50 }),
    validate,
  ],
  activityController.list
);

module.exports = router;
