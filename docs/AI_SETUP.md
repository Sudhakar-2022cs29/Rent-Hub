# AI setup (Ollama)

All AI calls run server-side in the Node API. The browser only calls `/api/ai/*` with the normal Bearer token; it never talks to Ollama directly.

## 1. Install and start Ollama

Local install: <https://ollama.com/download>. Verify with `ollama --version` (server v0.40.x is expected).

Pull the configured models:

```bash
ollama pull llama3.2
ollama pull qwen3-embedding:0.6b
```

For stronger tool calling, also run `ollama pull qwen3.5:9b` and set `OLLAMA_TOOLS_MODEL=qwen3.5:9b`. The default tools model is `llama3.2`, which already emits the `search_items`, `get_item` and `check_availability` calls used by the assistant.

`qwen3-embedding:0.6b` produces 1024-dimensional vectors.
 If your Ollama build does not serve it yet, use `nomic-embed-text` (768 dimensions) and set `OLLAMA_EMBED_MODEL=nomic-embed-text`; see the vector index note below.

Docker option:

```bash
docker run -d -p 11434:11434 -v ollama:/root/.ollama ollama/ollama
docker exec -it <container-name> ollama pull llama3.2
```

The API checks Ollama once at startup and logs a warning with the `ollama pull` commands if the host is unreachable or a model is missing. Model matching ignores case and a `:latest` suffix, so a local `Llama3.2:latest` satisfies `OLLAMA_CHAT_MODEL=llama3.2`. This never blocks startup, and the rest of RentIt keeps working.

## 2. Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in the existing app settings. AI settings:

| Variable | Default | Purpose |
|---|---|---|
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Local Ollama server or Ollama Cloud URL |
| `OLLAMA_CHAT_MODEL` | `llama3.2` | Listing writer (Slice 1) |
| `OLLAMA_TOOLS_MODEL` | `llama3.2` (falls back to `OLLAMA_CHAT_MODEL`) | Renter assistant with tool calling (Slice 3); `qwen3.5:9b` is an optional upgrade |
| `OLLAMA_EMBED_MODEL` | `qwen3-embedding:0.6b` | Semantic search embeddings (Slice 2) |
| `OLLAMA_API_KEY` | unset | Bearer token for Ollama Cloud; omitted for local use |
| `MONGO_VECTOR_INDEX` | unset | Atlas vector index name for `$vectorSearch` (Slice 2) |

Never commit `backend/.env`.

## 3. Endpoints and failure behaviour

| Slice | Endpoint | Access | Limit |
|---|---|---|---|
| 1 | `POST /api/ai/listing-description` | Any authenticated user (acting as owner) | 20 requests/minute per user |
| 2 | `GET /api/ai/search?q=&category=&maxPrice=&limit=` (planned) | Any authenticated user | 20 requests/minute per user |
| 3 | `POST /api/ai/assistant` | Any authenticated user | 20 requests/minute per user |

Every route uses `protect` plus `express-rate-limit`. If Ollama cannot be reached, AI routes respond with `503` and `{ "success": false, "message": "AI service unavailable", "errors": [] }`. A missing model responds with `503` and `AI model is not installed. Run: ollama pull <model>` so the fix is visible in the UI. Normal listing, booking and browsing endpoints are unaffected. Inputs are capped server-side (including 12 chat messages of at most 2,000 characters each with only `user`/`assistant` roles), and model calls use `think: false` with bounded `num_predict`.

### Assistant tools

`POST /api/ai/assistant` runs at most four tool-calling rounds with `OLLAMA_TOOLS_MODEL`. The tools are `search_items(query, category?, maxPricePerDay?)`, `get_item(itemId)` and `check_availability(itemId, startDate, endDate)`. Only public item fields are returned. `check_availability` combines owner blackout dates with `confirmed`/`ongoing` bookings; cancelled, rejected and pending bookings are ignored.

`search_items` currently searches active listings by title, description, sub-category and location keywords. Slice 2 will replace that helper with semantic search without changing the assistant request/response shape. The UI is a floating widget for logged-in users, with an **Ask AI about this item** shortcut on listing pages.

## 4. Atlas vector index (Slice 2)

When `MONGO_VECTOR_INDEX` is set, search uses Atlas `$vectorSearch`. Create an index on the `items` collection with this JSON (1024 dimensions matches the default embedding model):

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1024,
      "similarity": "cosine"
    },
    { "type": "filter", "path": "category" },
    { "type": "filter", "path": "pricePerDay" },
    { "type": "filter", "path": "status" }
  ]
}
```

The existing listing schema uses `status: 'active'` instead of an `isAvailable` field, so the availability filter targets `status`. With `nomic-embed-text`, use `numDimensions: 768` (and a separate index name if both models are used). Without `MONGO_VECTOR_INDEX`, search falls back to in-memory cosine similarity over active items and embedding values are never returned to the client.

## 5. Ollama Cloud for deployment

Set `OLLAMA_HOST=https://ollama.com` and `OLLAMA_API_KEY=<your key>`; the shared client adds `Authorization: Bearer <key>` to every request. Cloud model names may differ from local ones, so override `OLLAMA_CHAT_MODEL`, `OLLAMA_TOOLS_MODEL` and `OLLAMA_EMBED_MODEL` to the cloud-qualified tags you have access to. Keep the key in the backend environment only.

## 6. Tests

```bash
cd backend
npm test          # aiService tests with a mocked Ollama client
npm run ai:smoke  # real calls, skipped cleanly when Ollama is unavailable
```
