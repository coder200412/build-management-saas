const aiService = require('../services/aiService');

class AiController {
  async suggestTasks(req, res, next) {
    try {
      const suggestions = await aiService.generateTaskSuggestions(
        req.user.id,
        req.user.id,
        req.body.prompt,
        req.body.limit
      );

      res.json({
        success: true,
        data: suggestions,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AiController();
