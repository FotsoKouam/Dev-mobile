export interface LlmPrompt {
  systemInstruction?: string;
  userPrompt: string;
}

export interface LlmResult {
  text: string;
  model?: string;
  temperature?: number;
}

export interface LlmProvider {
  generate(prompt: LlmPrompt): Promise<LlmResult>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
