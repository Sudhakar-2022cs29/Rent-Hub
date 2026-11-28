const ApiError = require('../utils/ApiError');
const ollamaConfig = require('../config/ollama');
const aiTools = require('./aiTools');

const LISTING_FORMAT = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    highlights: { type: 'array', items: { type: 'string' } },
    suggestedTags: { type: 'array', items: { type: 'string' } },
  },
  required: ['title', 'description', 'highlights', 'suggestedTags'],
};

const LISTING_SYSTEM_PROMPT = [
  'You write rental listing drafts for RentIt.',
  'Use only the facts supplied by the owner. Never invent specs, prices, deposits, fees, policies, availability, or ratings.',
  'Write plain UK English, concisely and factually.',
  'Return only JSON matching the requested schema.',
].join(' ');

const ASSISTANT_SYSTEM_PROMPT = [
  'You are the RentIt assistant. Help renters find and understand rental listings.',
  'Only recommend items returned by tools in this conversation. Never invent items, prices, deposits, availability, or policies.',
  'Never quote a price or availability unless a tool returned it in this conversation.',
  'You cannot book, pay, or hold items. Direct the user to the item page for checkout.',
  'Be concise and use plain UK English.',
].join(' ');

const AI_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_items',
      description: 'Search active rental listings by keywords, category, and maximum daily price.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What the renter is looking for' },
          category: { type: 'string', description: 'Optional category name or id' },
          maxPricePerDay: { type: 'number', description: 'Optional maximum price per day' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_item',
      description: 'Get public details for one rental listing.',
      parameters: {
        type: 'object',
        properties: {
          itemId: { type: 'string', description: 'The listing id' },
        },
        required: ['itemId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'check_availability',
      description: 'Check whether a listing is free for a start and end date range.',
      parameters: {
        type: 'object',
        properties: {
          itemId: { type: 'string', description: 'The listing id' },
          startDate: { type: 'string', description: 'ISO date, e.g. 2026-12-01' },
          endDate: { type: 'string', description: 'ISO date, e.g. 2026-12-05' },
        },
        required: ['itemId', 'startDate', 'endDate'],
      },
    },
  },
];

const formatFacts = (facts) =>
  [
    `Name: ${facts.name}`,
    `Category: ${facts.category}`,
    `Condition: ${facts.condition}`,
    `Specs: ${facts.specs || 'Not provided'}`,
    `Price per day: ${facts.pricePerDay}`,
    `Location: ${facts.location}`,
  ].join('\n');

const parseJsonObject = (content) => {
  const text = typeof content === 'string' ? content.trim() : '';
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new ApiError(502, 'AI returned an invalid response', ['Expected a JSON object']);

  try {
    const parsed = JSON.parse(match[0]);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Not an object');
    }
    return parsed;
  } catch (error) {
    throw new ApiError(502, 'AI returned an invalid response', ['Could not parse JSON']);
  }
};

const cleanArray = (value) =>
  Array.isArray(value) ? value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean) : [];

const fallbackDraft = (facts) => {
  const name = readString(facts.name, 120);
  const category = readString(facts.category, 60);
  const condition = readString(facts.condition, 60);
  const specs = readString(facts.specs, 500);
  const location = readString(facts.location, 120);
  const specHighlights = specs
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const highlights = [...new Set([condition, ...specHighlights, location, category].filter(Boolean))].slice(0, 5);
  const description = [
    name ? `${name} for rent${location ? ` in ${location}` : ''}.` : '',
    condition ? `Offered in ${condition.toLowerCase()} condition.` : '',
    specs ? `Specs: ${specs}.` : '',
    facts.pricePerDay ? `Price: ${facts.pricePerDay} per day.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    title: name,
    description,
    highlights,
    suggestedTags: [...new Set([category, name, location].filter(Boolean))].slice(0, 8),
  };
};

const validateListingDraft = (draft) => {
  const errors = [];
  const title = typeof draft.title === 'string' ? draft.title.trim() : '';
  const description = typeof draft.description === 'string' ? draft.description.trim() : '';
  const wordCount = description ? description.split(/\s+/).length : 0;
  const highlights = cleanArray(draft.highlights).slice(0, 5);
  const suggestedTags = cleanArray(draft.suggestedTags).slice(0, 8);

  if (!title || title.length > 120) errors.push('title must be 1-120 characters');
  if (!description || wordCount > 120) errors.push('description must be 1-120 words');
  if (highlights.length < 3 || highlights.some((item) => item.length > 120)) {
    errors.push('highlights must contain 3-5 short strings');
  }
  if (!suggestedTags.length || suggestedTags.some((tag) => tag.length > 30)) {
    errors.push('suggestedTags must contain at least one short tag');
  }

  if (errors.length) throw new ApiError(502, 'AI returned an invalid response', errors);

  return { title, description, highlights, suggestedTags };
};

const readString = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const translateChatError = (error, model = '') => {
  if (error.status_code === 404) {
    const hint = model ? ` Run: ollama pull ${model}` : '';
    throw new ApiError(503, `AI model is not installed.${hint}`);
  }
  if (ollamaConfig.isOllamaDown(error)) {
    throw new ApiError(503, 'AI service unavailable');
  }
  throw error;
};

const normaliseMessages = (messages) =>
  (Array.isArray(messages) ? messages : [])
    .slice(-12)
    .map((message) => ({ role: message.role, content: String(message.content || '').trim().slice(0, 2000) }));

const executeToolCall = async (call, handlers) => {
  const name = call?.function?.name || call?.name || '';
  const rawArgs = call?.function?.arguments;
  let args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
  if (typeof rawArgs === 'string') {
    try {
      args = JSON.parse(rawArgs);
    } catch (error) {
      args = {};
    }
  }
  const maxPrice = args.maxPricePerDay === undefined || args.maxPricePerDay === '' ? NaN : Number(args.maxPricePerDay);

  try {
    if (name === 'search_items') {
      const result = await handlers.search_items({
        query: readString(args.query, 120),
        category: readString(args.category, 60),
        maxPricePerDay: Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : undefined,
      });
      return { result, items: Array.isArray(result?.items) ? result.items : [] };
    }

    if (name === 'get_item') {
      const result = await handlers.get_item({ itemId: readString(args.itemId, 120) });
      return { result, items: result?.item ? [result.item] : [] };
    }

    if (name === 'check_availability') {
      const result = await handlers.check_availability({
        itemId: readString(args.itemId, 120),
        startDate: readString(args.startDate, 40),
        endDate: readString(args.endDate, 40),
      });
      return { result, items: [] };
    }

    return { result: { error: `Unknown tool: ${name}` }, items: [] };
  } catch (error) {
    return { result: { error: error.message || 'Tool failed' }, items: [] };
  }
};

const createAIService = (client, handlers = {}) => {
  const activeClient = client || ollamaConfig.getOllamaClient();
  const toolHandlers = { ...aiTools, ...handlers };

  return {
    generateListingDraft: async (facts) => {
      let response;

      try {
        response = await activeClient.chat({
          model: ollamaConfig.MODELS.chat,
          stream: false,
          think: false,
          format: LISTING_FORMAT,
          options: { num_predict: 400, temperature: 0.2 },
          messages: [
            { role: 'system', content: LISTING_SYSTEM_PROMPT },
            {
              role: 'user',
              content: `Write a rental listing draft from these facts only:\n${formatFacts(facts)}`,
            },
          ],
        });
      } catch (error) {
        translateChatError(error, ollamaConfig.MODELS.chat);
      }

      const parsed = parseJsonObject(response?.message?.content);
      const fallback = fallbackDraft(facts);
      const modelHighlights = cleanArray(parsed.highlights);
      const modelTags = cleanArray(parsed.suggestedTags);
      const highlights =
        modelHighlights.length >= 3
          ? modelHighlights.slice(0, 5)
          : [...new Set([...modelHighlights, ...fallback.highlights])].slice(0, 5);
      const suggestedTags = modelTags.length ? modelTags.slice(0, 8) : fallback.suggestedTags;

      return validateListingDraft({
        title: readString(parsed.title, 120) || fallback.title,
        description: readString(parsed.description, 5000) || fallback.description,
        highlights,
        suggestedTags,
      });
    },

    runAssistant: async (messages) => {
      const workingMessages = [
        { role: 'system', content: ASSISTANT_SYSTEM_PROMPT },
        ...normaliseMessages(messages),
      ];
      const items = [];

      for (let round = 0; round < 4; round += 1) {
        let response;

        try {
          response = await activeClient.chat({
            model: ollamaConfig.MODELS.tools,
            stream: false,
            think: false,
            tools: AI_TOOLS,
            options: { num_predict: 700, temperature: 0.2 },
            messages: workingMessages,
          });
        } catch (error) {
          translateChatError(error, ollamaConfig.MODELS.tools);
        }

        const message = response?.message || {};
        const content = typeof message.content === 'string' ? message.content.trim() : '';
        const calls = Array.isArray(message.tool_calls) ? message.tool_calls.slice(0, 4) : [];

        if (!calls.length) {
          if (!content) throw new ApiError(502, 'AI returned an invalid response', ['Empty assistant reply']);
          return { reply: content, items };
        }

        workingMessages.push({ role: 'assistant', content, tool_calls: calls });

        for (const call of calls) {
          const { result, items: toolItems } = await executeToolCall(call, toolHandlers);
          toolItems.forEach((item) => {
            if (item?._id && !items.some((existing) => existing._id === item._id)) items.push(item);
          });
          workingMessages.push({
            role: 'tool',
            tool_name: call?.function?.name || call?.name || '',
            content: JSON.stringify(result),
          });
        }
      }

      throw new ApiError(502, 'AI returned an invalid response', ['Assistant used too many tool rounds']);
    },
  };
};

const generateListingDraft = (facts) => createAIService().generateListingDraft(facts);
const runAssistant = (messages) => createAIService().runAssistant(messages);

module.exports = {
  createAIService,
  generateListingDraft,
  runAssistant,
  parseJsonObject,
  validateListingDraft,
  AI_TOOLS,
  normaliseMessages,
};
