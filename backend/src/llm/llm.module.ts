import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GeminiLlmProvider } from './gemini-llm.provider.js';
import { LlmService } from './llm.service.js';
import { LLM_PROVIDER } from './llm.interface.js';

@Module({
  imports: [ConfigModule],
  providers: [
    GeminiLlmProvider,
    {
      provide: LLM_PROVIDER,
      useExisting: GeminiLlmProvider,
    },
    LlmService,
  ],
  exports: [LlmService, LLM_PROVIDER],
})
export class LlmModule {}
