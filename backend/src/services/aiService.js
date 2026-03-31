const prisma = require('../config/database');
const env = require('../config/env');
const { createHttpError } = require('../utils/httpError');
const activityService = require('./activityService');
const realtimeService = require('./realtimeService');

const allowedStatuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
const allowedPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const truncatePrompt = (prompt) =>
  prompt
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 8)
    .join(' ');

const extractResponseText = (responsePayload) => {
  if (typeof responsePayload.output_text === 'string' && responsePayload.output_text) {
    return responsePayload.output_text;
  }

  return (responsePayload.output || [])
    .flatMap((item) => item.content || [])
    .filter((content) => content.type === 'output_text' || content.type === 'text')
    .map((content) => content.text || '')
    .join('');
};

class AiService {
  buildFallbackSuggestions(prompt, limit, categories, tasks) {
    const promptLabel = truncatePrompt(prompt) || 'this initiative';
    const categoryNames = categories.map((category) => category.name);
    const defaultCategory = categoryNames[0] || '';
    const blueprints = [
      {
        title: `Define success metrics for ${promptLabel}`,
        description: 'Clarify the outcome, audience, deadline, and measurable goals before work branches out.',
        status: 'TODO',
        priority: 'HIGH',
        categoryName: defaultCategory,
        rationale: 'Clear scope prevents rework and keeps follow-on tasks aligned.',
      },
      {
        title: `Break ${promptLabel} into milestones`,
        description: 'Split the goal into 3-5 concrete delivery checkpoints with owners and dates.',
        status: 'TODO',
        priority: 'HIGH',
        categoryName: categoryNames[1] || defaultCategory,
        rationale: 'Milestones make the plan actionable and easier to track on the Kanban board.',
      },
      {
        title: `Audit blockers and dependencies for ${promptLabel}`,
        description: 'List approvals, assets, external teams, and technical prerequisites that can slow delivery.',
        status: 'TODO',
        priority: 'MEDIUM',
        categoryName: categoryNames[2] || defaultCategory,
        rationale: 'Dependency mapping helps the team surface risk before execution stalls.',
      },
      {
        title: `Create a review checkpoint for ${promptLabel}`,
        description: 'Schedule a mid-stream review to confirm quality, timing, and stakeholder alignment.',
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        categoryName: defaultCategory,
        rationale: 'A planned checkpoint reduces surprises and keeps execution visible.',
      },
      {
        title: `Prepare launch checklist for ${promptLabel}`,
        description: 'Document final QA, communication, and handoff steps needed to finish confidently.',
        status: 'TODO',
        priority: 'MEDIUM',
        categoryName: categoryNames[1] || defaultCategory,
        rationale: 'A closeout checklist protects quality at the end of the workflow.',
      },
    ];

    return blueprints
      .filter((suggestion) =>
        !tasks.some((task) => task.title.toLowerCase().includes(suggestion.title.toLowerCase()))
      )
      .slice(0, limit);
  }

  async buildSuggestionsFromModel(prompt, normalizedLimit, categories, tasks) {
    if (!env.openaiApiKey) {
      return {
        suggestions: this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks),
        source: 'fallback',
      };
    }

    try {
      const response = await fetch(`${env.openaiBaseUrl}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: env.openaiModel,
          input: [
            {
              role: 'system',
              content: [
                {
                  type: 'input_text',
                  text: [
                    'You are an expert task planning assistant for a SaaS work management app.',
                    'Return concise, practical task suggestions grounded in the provided workspace context.',
                    'Avoid duplicates when the workspace already has similar tasks.',
                  ].join(' '),
                },
              ],
            },
            {
              role: 'user',
              content: [
                {
                  type: 'input_text',
                  text: JSON.stringify(
                    {
                      prompt,
                      limit: normalizedLimit,
                      categories,
                      recentTasks: tasks,
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          ],
          text: {
            format: {
              type: 'json_schema',
              name: 'task_suggestions',
              schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  suggestions: {
                    type: 'array',
                    minItems: 1,
                    maxItems: normalizedLimit,
                    items: {
                      type: 'object',
                      additionalProperties: false,
                      properties: {
                        title: { type: 'string' },
                        description: { type: 'string' },
                        status: { type: 'string', enum: allowedStatuses },
                        priority: { type: 'string', enum: allowedPriorities },
                        categoryName: { type: 'string' },
                        rationale: { type: 'string' },
                      },
                      required: ['title', 'description', 'status', 'priority', 'categoryName', 'rationale'],
                    },
                  },
                },
                required: ['suggestions'],
              },
              strict: true,
            },
          },
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        return {
          suggestions: this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks),
          source: 'fallback',
        };
      }

      return {
        suggestions: (() => {
          const text = extractResponseText(payload);

          if (!text) {
            return this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks);
          }

          try {
            const parsed = JSON.parse(text);
            return Array.isArray(parsed.suggestions)
              ? parsed.suggestions
              : this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks);
          } catch {
            return this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks);
          }
        })(),
        source: 'openai',
      };
    } catch {
      return {
        suggestions: this.buildFallbackSuggestions(prompt, normalizedLimit, categories, tasks),
        source: 'fallback',
      };
    }
  }

  async generateTaskSuggestions(userId, actorId, prompt, limit = 5) {
    const normalizedLimit = Math.min(Math.max(Number(limit) || 5, 1), 8);
    const [categories, tasks] = await Promise.all([
      prisma.category.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          color: true,
        },
        orderBy: [{ name: 'asc' }],
      }),
      prisma.task.findMany({
        where: { userId },
        select: {
          title: true,
          status: true,
          priority: true,
          dueDate: true,
          category: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [{ updatedAt: 'desc' }],
        take: 12,
      }),
    ]);

    const result = await this.buildSuggestionsFromModel(prompt, normalizedLimit, categories, tasks);
    const suggestions = result.suggestions;

    const activity = await activityService.log({
      userId,
      actorId,
      entityType: 'AI',
      action: 'SUGGESTIONS_GENERATED',
      summary: `Generated ${suggestions.length} AI task suggestions for "${prompt}".`,
      metadata: {
        prompt,
        count: suggestions.length,
        source: result.source,
      },
    });

    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });

    return suggestions;
  }
}

module.exports = new AiService();
