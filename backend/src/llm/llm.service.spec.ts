import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiLlmProvider } from './gemini-llm.provider.js';
import { LlmService } from './llm.service.js';

describe('LlmService & GeminiLlmProvider', () => {
  let provider: GeminiLlmProvider;
  let service: LlmService;
  let configServiceMock: any;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    configServiceMock = {
      get: vi.fn((key: string) => {
        if (key === 'GEMINI_API_KEY') return 'test-gemini-key';
        if (key === 'LLM_MODEL') return 'gemini-3.1-flash-lite';
        if (key === 'LLM_TIMEOUT_MS') return '5000';
        return undefined;
      }),
    };

    provider = new GeminiLlmProvider(configServiceMock as ConfigService);
    service = new LlmService(provider);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('fetch appelé avec l URL, le modèle et la configuration adéquats', async () => {
    const mockResponse = {
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [{ text: 'Voici la réponse générée [1].' }],
            },
          },
        ],
      }),
    };

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse);

    const result = await service.generate({
      systemInstruction: 'Consigne',
      userPrompt: 'Question',
    });

    expect(result.text).toBe('Voici la réponse générée [1].');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = (globalThis.fetch as any).mock.calls[0];
    expect(url).toContain('gemini-3.1-flash-lite:generateContent?key=test-gemini-key');
    expect(options.method).toBe('POST');
    const body = JSON.parse(options.body);
    expect(body.generationConfig.temperature).toBe(0.1);
    expect(body.systemInstruction.parts[0].text).toBe('Consigne');
    expect(body.contents[0].parts[0].text).toBe('Question');
  });

  it('erreur 429 → une nouvelle tentative puis ServiceUnavailableException générique', async () => {
    const mock429Response = {
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
    };

    globalThis.fetch = vi.fn().mockResolvedValue(mock429Response);

    await expect(
      service.generate({ userPrompt: 'Question' }),
    ).rejects.toThrow(ServiceUnavailableException);

    // Initial attempt + 1 retry = 2 fetch calls
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('erreur 429 avec réussite sur la seconde tentative', async () => {
    const mock429Response = {
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
    };

    const mockSuccessResponse = {
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [{ text: 'Réponse récupérée après retry [1].' }],
            },
          },
        ],
      }),
    };

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(mock429Response)
      .mockResolvedValueOnce(mockSuccessResponse);

    const result = await service.generate({ userPrompt: 'Question' });

    expect(result.text).toBe('Réponse récupérée après retry [1].');
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('erreur réseau ou timeout → une tentative puis ServiceUnavailableException', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network connection reset'));

    await expect(
      service.generate({ userPrompt: 'Question' }),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('clé absente → ServiceUnavailableException immédiate sans appel réseau', async () => {
    configServiceMock.get.mockImplementation((key: string) => {
      if (key === 'GEMINI_API_KEY') return undefined;
      return undefined;
    });

    const noKeyProvider = new GeminiLlmProvider(configServiceMock as ConfigService);
    const noKeyService = new LlmService(noKeyProvider);

    globalThis.fetch = vi.fn();

    await expect(
      noKeyService.generate({ userPrompt: 'Question' }),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
