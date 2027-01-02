import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LlmPrompt, LlmProvider, LlmResult } from './llm.interface.js';

const TEMPERATURE = 0.1;

@Injectable()
export class GeminiLlmProvider implements LlmProvider {
  private readonly logger = new Logger(GeminiLlmProvider.name);
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly maxRetries = 1; // 1 nouvelle tentative sur erreur réseau/timeout/429

  private readonly apiBase = 'https://generativelanguage.googleapis.com/v1beta/models';

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('GEMINI_API_KEY');
    this.model = configService.get<string>('LLM_MODEL') || 'gemini-3.1-flash-lite';
    this.timeoutMs = Number.parseInt(
      configService.get<string>('LLM_TIMEOUT_MS') || '20000',
      10,
    );
  }

  /**
   * Appelle l'API Gemini de génération de contenu avec temperature basse (0.1).
   */
  async generate(prompt: LlmPrompt): Promise<LlmResult> {
    if (!this.apiKey) {
      this.logger.error('GEMINI_API_KEY absente : génération impossible.');
      throw new ServiceUnavailableException('La génération de réponse est temporairement indisponible.');
    }

    const endpoint = `${this.apiBase}/${this.model}:generateContent?key=${this.apiKey}`;

    const requestBody: any = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt.userPrompt }],
        },
      ],
      generationConfig: {
        temperature: TEMPERATURE,
      },
    };

    if (prompt.systemInstruction) {
      requestBody.systemInstruction = {
        parts: [{ text: prompt.systemInstruction }],
      };
    }

    let lastError: any = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        let response: Response;
        try {
          response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeoutId);
        }

        // Cas 429 ou 5xx : retryable
        if (response.status === 429 || response.status >= 500) {
          const statusText = response.statusText;
          this.logger.warn(`Gemini LLM HTTP ${response.status} (${statusText}) sur tentative ${attempt + 1}/${this.maxRetries + 1}`);
          lastError = new Error(`HTTP ${response.status}`);
          if (attempt < this.maxRetries) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            continue;
          }
          break;
        }

        if (!response.ok) {
          this.logger.error(`Gemini LLM HTTP ${response.status} non réessayable.`);
          throw new ServiceUnavailableException('La génération de réponse est temporairement indisponible.');
        }

        const data: any = await response.json();
        const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (typeof generatedText !== 'string') {
          this.logger.error('Réponse Gemini LLM : structure de contenu invalide.');
          throw new ServiceUnavailableException('La génération de réponse est temporairement indisponible.');
        }

        return { text: generatedText, model: this.model, temperature: TEMPERATURE };
      } catch (err: any) {
        lastError = err;
        const isAbort = err?.name === 'AbortError';
        this.logger.warn(
          `Erreur appel Gemini LLM (tentative ${attempt + 1}/${this.maxRetries + 1}): ${isAbort ? 'Timeout' : err?.message || 'Erreur réseau'}`,
        );

        if (attempt < this.maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    }

    this.logger.error(`Échec final appel Gemini LLM: ${lastError?.message || lastError}`);
    throw new ServiceUnavailableException('La génération de réponse est temporairement indisponible.');
  }
}
