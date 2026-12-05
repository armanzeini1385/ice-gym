import type { ChatMessage } from '@/types';

export interface RemoteAgentRequest {
  agentCode: string;
  workflowId: string;
  promptVersion: number;
  systemPrompt: string;
  model: string;
  userId: string;
  messages: ChatMessage[];
  timeoutSec: number;
}

export interface RemoteAgentResponse {
  text: string;
  structured?: unknown;
  usage?: { tokensIn?: number; tokensOut?: number; costUsd?: number };
}

export function resolveRemoteEndpoint(provider: 'local' | 'n8n' | 'openai'): string | null {
  if (provider === 'n8n') {
    return (import.meta.env.VITE_N8N_AI_WEBHOOK as string | undefined)?.trim() || null;
  }
  if (provider === 'openai') {
    return (import.meta.env.VITE_OPENAI_PROXY_URL as string | undefined)?.trim() || null;
  }
  return null;
}

export async function callRemoteAgent(
  endpoint: string,
  request: RemoteAgentRequest
): Promise<RemoteAgentResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(5, request.timeoutSec) * 1000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentCode: request.agentCode,
        workflowId: request.workflowId,
        promptVersion: request.promptVersion,
        systemPrompt: request.systemPrompt,
        model: request.model,
        userId: request.userId,
        messages: request.messages.map((m) => ({ role: m.role, content: m.content }))
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`REMOTE_HTTP_${response.status}`);
    }
    const data = (await response.json()) as Record<string, unknown>;
    const nested = (data.result ?? {}) as Record<string, unknown>;
    const text =
      (typeof data.text === 'string' && data.text) ||
      (typeof data.output === 'string' && data.output) ||
      (typeof data.answer === 'string' && data.answer) ||
      (typeof nested.text === 'string' && nested.text);
    if (!text) throw new Error('REMOTE_EMPTY_RESPONSE');
    const usage = (data.usage ?? {}) as Record<string, unknown>;
    return {
      text,
      structured: data.structured ?? nested.structured,
      usage: {
        tokensIn: typeof usage.tokensIn === 'number' ? usage.tokensIn : undefined,
        tokensOut: typeof usage.tokensOut === 'number' ? usage.tokensOut : undefined,
        costUsd: typeof usage.costUsd === 'number' ? usage.costUsd : undefined
      }
    };
  } finally {
    clearTimeout(timer);
  }
}
