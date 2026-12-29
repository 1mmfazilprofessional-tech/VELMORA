export interface AIProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs?: number;
}

export interface GroundedAIMessage {
  explanation: string;
  productIds: string[];
  caveats: string[];
}

export interface AIProvider {
  readonly name: string;
  complete(systemPrompt: string, userPrompt: string): Promise<string>;
}

export class AIProviderError extends Error {
  constructor(message: string, readonly code: 'configuration' | 'timeout' | 'upstream' | 'invalid_response') {
    super(message);
    this.name = 'AIProviderError';
  }
}

export function createOpenAICompatibleProvider(
  config: AIProviderConfig,
  fetcher: typeof fetch = fetch,
): AIProvider {
  let endpoint: URL;
  try {
    endpoint = new URL(config.baseUrl);
  } catch {
    throw new AIProviderError('AI provider URL is invalid.', 'configuration');
  }
  if (endpoint.protocol !== 'https:' || !config.apiKey.trim() || !config.model.trim()) {
    throw new AIProviderError('AI provider requires an HTTPS endpoint, API key and model.', 'configuration');
  }
  endpoint.pathname = endpoint.pathname.replace(/\/$/, '').replace(/\/chat\/completions$/, '') + '/chat/completions';
  endpoint.search = '';
  endpoint.hash = '';

  return {
    name: 'openai-compatible',
    async complete(systemPrompt, userPrompt) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 15000);
      try {
        const response = await fetcher(endpoint.toString(), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: 'Bearer ' + config.apiKey,
          },
          body: JSON.stringify({
            model: config.model,
            temperature: 0.2,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw new AIProviderError('AI provider returned a non-success response.', 'upstream');
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== 'object') throw new AIProviderError('AI provider response was invalid.', 'invalid_response');
        const choices = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices;
        const content = choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) {
          throw new AIProviderError('AI provider returned no message.', 'invalid_response');
        }
        return content;
      } catch (error) {
        if (error instanceof AIProviderError) throw error;
        if (controller.signal.aborted) throw new AIProviderError('AI provider timed out.', 'timeout');
        throw new AIProviderError('AI provider could not be reached.', 'upstream');
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

export function parseGroundedAIMessage(
  raw: string,
  allowedProductIds: readonly string[],
): GroundedAIMessage {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AIProviderError('AI provider returned malformed structured content.', 'invalid_response');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AIProviderError('AI provider returned malformed structured content.', 'invalid_response');
  }
  const value = parsed as Record<string, unknown>;
  if (typeof value.explanation !== 'string' || value.explanation.length > 1800 ||
      !Array.isArray(value.productIds) || !Array.isArray(value.caveats) ||
      value.productIds.some(id => typeof id !== 'string') ||
      value.caveats.some(item => typeof item !== 'string')) {
    throw new AIProviderError('AI provider returned an invalid response schema.', 'invalid_response');
  }
  const allowed = new Set(allowedProductIds);
  const productIds = [...new Set((value.productIds as string[]).filter(id => allowed.has(id)))];
  const caveats = (value.caveats as string[]).filter(item => item.length <= 240).slice(0, 8);
  return {
    explanation: value.explanation,
    productIds,
    caveats: [...caveats, ...(productIds.length !== value.productIds.length ? ['Some suggested product references were excluded because they were not in the retrieved catalogue.'] : [])],
  };
}
