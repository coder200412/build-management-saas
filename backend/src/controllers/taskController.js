const taskService = require('../services/taskService');

class TaskController {
  async list(req, res, next) {
    try {
      const result = await taskService.getTasks(req.user.id, req.query);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const task = await taskService.getTaskById(req.params.id, req.user.id);
      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const task = await taskService.createTask(req.user.id, req.body);
      res.status(201).json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const task = await taskService.updateTask(req.params.id, req.user.id, req.body);
      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await taskService.deleteTask(req.params.id, req.user.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async reorder(req, res, next) {
    try {
      await taskService.reorderTasks(req.user.id, req.body.updates);
      res.json({
        success: true,
        data: { message: 'Tasks reordered successfully.' },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TaskController();
