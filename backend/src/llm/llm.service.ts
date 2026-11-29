import { Inject, Injectable } from '@nestjs/common';
import { LLM_PROVIDER } from './llm.interface.js';
import type { LlmPrompt, LlmProvider, LlmResult } from './llm.interface.js';

@Injectable()
export class LlmService {
  constructor(
    @Inject(LLM_PROVIDER)
    private readonly provider: LlmProvider,
  ) {}

  /**
   * Délègue la génération au provider configuré (Gemini).
   */
  async generate(prompt: LlmPrompt): Promise<LlmResult> {
    return this.provider.generate(prompt);
  }
}
