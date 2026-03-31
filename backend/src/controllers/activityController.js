const activityService = require('../services/activityService');

class ActivityController {
  async list(req, res, next) {
    try {
      const activities = await activityService.list(req.user.id, req.query);
      res.json({
        success: true,
        data: activities,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ActivityController();
