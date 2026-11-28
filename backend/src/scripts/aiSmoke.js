require('dotenv').config();
const { MODELS, getOllamaClient, isOllamaDown, normaliseModel } = require('../config/ollama');
const aiService = require('../services/aiService');

const main = async () => {
  let installed = new Set();

  try {
    const { models = [] } = await getOllamaClient().list();
    installed = new Set(models.flatMap((model) => [model.name, model.model].filter(Boolean)).map(normaliseModel));
  } catch (error) {
    if (isOllamaDown(error)) {
      console.log('Ollama is not reachable; skipping the AI smoke test.');
      return;
    }
    throw error;
  }

  const missing = [MODELS.chat, MODELS.tools].filter((model) => !installed.has(normaliseModel(model)));
  if (missing.length) {
    console.log(`Missing configured models: ${missing.join(', ')}`);
    console.log(missing.map((model) => `  ollama pull ${model}`).join('\n'));
    return;
  }

  const draft = await aiService.generateListingDraft({
    name: 'Mountain bike',
    category: 'Bikes',
    condition: 'good',
    specs: '27.5 inch wheels, front suspension',
    pricePerDay: 18,
    location: 'Bristol',
  });

  console.log(JSON.stringify(draft, null, 2));
};

main().catch((error) => {
  console.error(`AI smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
