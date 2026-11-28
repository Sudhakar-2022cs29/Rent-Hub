const { Ollama } = require('ollama');

const MODELS = {
  chat: process.env.OLLAMA_CHAT_MODEL || 'llama3.2',
  tools: process.env.OLLAMA_TOOLS_MODEL || process.env.OLLAMA_CHAT_MODEL || 'llama3.2',
  embed: process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b',
};

const normaliseModel = (model) => String(model || '').trim().toLowerCase().replace(/:latest$/, '');

let client;

const getOllamaClient = () => {
  if (!client) {
    client = new Ollama({
      host: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
      ...(process.env.OLLAMA_API_KEY
        ? { headers: { Authorization: `Bearer ${process.env.OLLAMA_API_KEY}` } }
        : {}),
    });
  }
  return client;
};

const isOllamaDown = (error) => {
  if (!error) return false;

  const status = error.status_code || error.status;
  if (status >= 500) return true;

  const code = error.code || error.cause?.code;
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'].includes(code)) {
    return true;
  }

  const message = `${error.message || ''} ${error.cause?.message || ''}`.toLowerCase();
  return ['fetch failed', 'network', 'timeout', 'econnrefused', 'service unavailable'].some((fragment) =>
    message.includes(fragment)
  );
};

const pullCommands = (models) => models.map((model) => `  ollama pull ${model}`).join('\n');

const checkOllama = async () => {
  const host = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';

  try {
    const { models = [] } = await getOllamaClient().list();
    const installed = new Set(
      models.flatMap((model) => [model.name, model.model].filter(Boolean)).map(normaliseModel)
    );
    const missing = Object.values(MODELS).filter((model) => !installed.has(normaliseModel(model)));

    if (missing.length) {
      console.warn(`[Ollama] Missing configured models: ${missing.join(', ')}`);
      console.warn(`[Ollama] Pull them with:\n${pullCommands(missing)}`);
    } else {
      console.log('[Ollama] Configured models are available');
    }
  } catch (error) {
    console.warn(`[Ollama] Could not reach ${host}: ${error.message}`);
    console.warn(`[Ollama] Start Ollama, then pull the configured models:\n${pullCommands(Object.values(MODELS))}`);
  }
};

module.exports = { MODELS, getOllamaClient, checkOllama, isOllamaDown, normaliseModel };
