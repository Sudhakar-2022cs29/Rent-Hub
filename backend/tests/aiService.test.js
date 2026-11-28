const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  createAIService,
  parseJsonObject,
  validateListingDraft,
  normaliseMessages,
  AI_TOOLS,
} = require('../src/services/aiService');
const { MODELS } = require('../src/config/ollama');

const facts = {
  name: 'Canon EOS camera',
  category: 'Cameras',
  condition: 'like-new',
  specs: '24MP, two lenses, carrying case',
  pricePerDay: 25,
  location: 'London',
};

const validDraft = {
  title: 'Canon EOS camera hire',
  description: 'A well-kept camera with two lenses and a carrying case. Collection in London.',
  highlights: ['24MP sensor', 'Two lenses included', 'Carrying case included'],
  suggestedTags: ['camera', 'london'],
};

const clientReturning = (content, requests = []) => ({
  chat: async (request) => {
    requests.push(request);
    return { message: { content: typeof content === 'string' ? content : JSON.stringify(content) } };
  },
});

const clientWithResponses = (responses, requests = []) => ({
  chat: async (request) => {
    requests.push(request);
    return responses[requests.length - 1];
  },
});

test('generateListingDraft parses and validates structured output', async () => {
  const requests = [];
  const service = createAIService(clientReturning(validDraft, requests));

  const result = await service.generateListingDraft(facts);

  assert.deepEqual(result, validDraft);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].model, MODELS.chat);
  assert.equal(requests[0].think, false);
  assert.equal(requests[0].stream, false);
  assert.equal(requests[0].options.num_predict, 400);
  assert.deepEqual(requests[0].format.required, ['title', 'description', 'highlights', 'suggestedTags']);
  assert.deepEqual(
    requests[0].messages.map((message) => message.role),
    ['system', 'user']
  );
  assert.match(requests[0].messages[1].content, /Canon EOS camera hire|Canon EOS camera/);
});

test('generateListingDraft accepts fenced JSON from the model', async () => {
  const service = createAIService(clientReturning(`\`\`\`json\n${JSON.stringify(validDraft)}\n\`\`\``));
  assert.deepEqual(await service.generateListingDraft(facts), validDraft);
});

test('generateListingDraft fills incomplete model output from owner facts', async () => {
  const incomplete = {
    title: 'Canon EOS camera',
    description: '',
    highlights: ['Two lenses included'],
    suggestedTags: [],
  };
  const service = createAIService(clientReturning(incomplete));

  const result = await service.generateListingDraft(facts);

  assert.match(result.description, /Canon EOS camera/);
  assert.ok(result.highlights.length >= 3);
  assert.ok(result.suggestedTags.length > 0);
});

test('validateListingDraft rejects too few highlights', () => {
  assert.throws(
    () => validateListingDraft({ ...validDraft, highlights: ['Only one'] }),
    (error) => error.statusCode === 502 && error.errors.some((item) => item.includes('highlights'))
  );
});

test('parseJsonObject rejects non-JSON model output', () => {
  assert.throws(
    () => parseJsonObject('Here is your draft'),
    (error) => error.statusCode === 502 && error.message === 'AI returned an invalid response'
  );
});

test('generateListingDraft maps an unreachable Ollama host to 503', async () => {
  const offlineClient = {
    chat: async () => {
      const error = new Error('fetch failed');
      error.cause = { code: 'ECONNREFUSED' };
      throw error;
    },
  };

  await assert.rejects(
    () => createAIService(offlineClient).generateListingDraft(facts),
    (error) => error.statusCode === 503 && error.message === 'AI service unavailable'
  );
});

test('generateListingDraft reports a missing model with a pull hint', async () => {
  const missingClient = {
    chat: async () => {
      const error = new Error('model not found');
      error.status_code = 404;
      throw error;
    },
  };

  await assert.rejects(
    () => createAIService(missingClient).generateListingDraft(facts),
    (error) => error.statusCode === 503 && error.message.includes('ollama pull')
  );
});

test('runAssistant executes tools, collects items, and returns the final reply', async () => {
  const item = { _id: 'item-1', title: 'Canon camera', pricePerDay: 20, location: 'London' };
  const calls = [];
  const requests = [];
  const responses = [
    {
      message: {
        content: '',
        tool_calls: [
          { function: { name: 'search_items', arguments: { query: 'camera', maxPricePerDay: 30 } } },
        ],
      },
    },
    { message: { content: 'I found a camera at ₹20 per day. Open its item page to book.' } },
  ];
  const handlers = {
    search_items: async (args) => {
      calls.push(args);
      return { items: [item, item], total: 2 };
    },
  };

  const result = await createAIService(clientWithResponses(responses, requests), handlers).runAssistant([
    { role: 'user', content: 'Any cameras under 30?' },
  ]);

  assert.equal(result.reply, 'I found a camera at ₹20 per day. Open its item page to book.');
  assert.deepEqual(result.items, [item]);
  assert.deepEqual(calls[0], { query: 'camera', category: '', maxPricePerDay: 30 });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].model, MODELS.tools);
  assert.equal(requests[0].think, false);
  assert.deepEqual(requests[0].tools, AI_TOOLS);

  const toolMessage = requests[1].messages.at(-1);
  assert.equal(toolMessage.role, 'tool');
  assert.equal(toolMessage.tool_name, 'search_items');
  assert.deepEqual(JSON.parse(toolMessage.content).items, [item, item]);
});

test('runAssistant stops after four tool rounds', async () => {
  const repeating = {
    message: {
      content: '',
      tool_calls: [{ function: { name: 'get_item', arguments: { itemId: 'item-1' } } }],
    },
  };
  const requests = [];
  const service = createAIService(clientWithResponses(Array(4).fill(repeating), requests), {
    get_item: async () => ({ item: { _id: 'item-1' } }),
  });

  await assert.rejects(
    () => service.runAssistant([{ role: 'user', content: 'Tell me about item-1' }]),
    (error) => error.statusCode === 502 && error.errors[0].includes('too many tool rounds')
  );
  assert.equal(requests.length, 4);
});

test('runAssistant maps an unreachable Ollama host to 503', async () => {
  const offlineClient = {
    chat: async () => {
      const error = new Error('fetch failed');
      error.cause = { code: 'ECONNREFUSED' };
      throw error;
    },
  };

  await assert.rejects(
    () => createAIService(offlineClient).runAssistant([{ role: 'user', content: 'Hello' }]),
    (error) => error.statusCode === 503 && error.message === 'AI service unavailable'
  );
});

test('normaliseMessages caps history and message length', () => {
  const messages = Array.from({ length: 15 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: 'x'.repeat(2100),
  }));

  const result = normaliseMessages(messages);

  assert.equal(result.length, 12);
  assert.equal(result[0].content.length, 2000);
});
