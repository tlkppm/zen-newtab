export type AIProvider = 'openai' | 'claude' | 'deepseek' | 'custom';

export interface AIConfig {
  provider: AIProvider;
  apiEndpoint: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  availableModels?: string[];
}

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  model?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface ModelInfo {
  id: string;
  name: string;
  description?: string;
}

abstract class AIAdapter {
  protected config: AIConfig;

  constructor(config: AIConfig) {
    this.config = config;
  }

  abstract chat(messages: AIMessage[]): Promise<AIResponse>;
  abstract listModels(): Promise<ModelInfo[]>;
  abstract validateConfig(): Promise<boolean>;
}

class OpenAIAdapter extends AIAdapter {
  async chat(messages: AIMessage[]): Promise<AIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    
    if (this.config.apiKey) {
      if (this.config.apiKey.startsWith('Bearer ')) {
        headers['Authorization'] = this.config.apiKey;
      } else {
        headers['Authorization'] = `Bearer ${this.config.apiKey}`;
      }
    }

    const requestBody: any = {
      model: this.config.model,
      messages: messages,
      temperature: this.config.temperature,
      max_tokens: this.config.maxTokens
    };

    if (!this.config.apiEndpoint.includes('anthropic')) {
      requestBody.stream = false;
    }

    const response = await fetch(this.config.apiEndpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API 错误 (${response.status}): ${error}`);
    }

    const data = await response.json();
    
    let content = '';
    if (data.choices && data.choices[0]) {
      content = data.choices[0].message?.content || data.choices[0].text || '';
    } else if (data.response) {
      content = data.response;
    } else if (data.result) {
      content = data.result;
    } else if (data.content) {
      if (Array.isArray(data.content)) {
        content = data.content[0]?.text || '';
      } else {
        content = data.content;
      }
    } else if (typeof data === 'string') {
      content = data;
    }

    return {
      content: content,
      model: data.model,
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens
      } : undefined
    };
  }

  async listModels(): Promise<ModelInfo[]> {
    try {
      const baseUrl = this.config.apiEndpoint.replace(/\/chat\/completions.*$/, '');
      const headers: Record<string, string> = {};
      
      if (this.config.apiKey) {
        if (this.config.apiKey.startsWith('Bearer ')) {
          headers['Authorization'] = this.config.apiKey;
        } else {
          headers['Authorization'] = `Bearer ${this.config.apiKey}`;
        }
      }

      const response = await fetch(`${baseUrl}/models`, { headers });

      if (!response.ok) {
        if (response.status === 404) {
          console.warn('模型列表端点不存在，请手动输入模型名称');
          return [];
        }
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data.data && Array.isArray(data.data)) {
        return data.data.map((model: any) => ({
          id: model.id,
          name: model.id,
          description: model.description
        }));
      } else if (data.models && Array.isArray(data.models)) {
        return data.models.map((model: any) => ({
          id: typeof model === 'string' ? model : model.id,
          name: typeof model === 'string' ? model : model.name || model.id,
          description: typeof model === 'object' ? model.description : undefined
        }));
      } else if (Array.isArray(data)) {
        return data.map((model: any) => ({
          id: typeof model === 'string' ? model : model.id,
          name: typeof model === 'string' ? model : model.name || model.id,
          description: typeof model === 'object' ? model.description : undefined
        }));
      }
      
      return [];
    } catch (error) {
      console.error('获取模型列表失败:', error);
      return [];
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      const models = await this.listModels();
      return models.length > 0;
    } catch {
      return false;
    }
  }
}

class ClaudeAdapter extends AIAdapter {
  async chat(messages: AIMessage[]): Promise<AIResponse> {
    const systemMessages = messages.filter(m => m.role === 'system');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    const response = await fetch(this.config.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: conversationMessages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content
        })),
        system: systemMessages.map(m => m.content).join('\n\n') || undefined,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Claude API 错误 (${response.status}): ${error}`);
    }

    const data = await response.json();
    return {
      content: data.content?.[0]?.text || '',
      model: data.model,
      usage: data.usage ? {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens,
        totalTokens: data.usage.input_tokens + data.usage.output_tokens
      } : undefined
    };
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', description: '最新最强模型' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', description: '快速响应模型' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', description: '高性能模型' },
      { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet', description: '平衡模型' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', description: '快速模型' }
    ];
  }

  async validateConfig(): Promise<boolean> {
    try {
      const testMessages: AIMessage[] = [
        { role: 'user', content: 'Hi' }
      ];
      await this.chat(testMessages);
      return true;
    } catch {
      return false;
    }
  }
}

class DeepSeekAdapter extends AIAdapter {
  async chat(messages: AIMessage[]): Promise<AIResponse> {
    const response = await fetch(this.config.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: messages,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
        stream: false
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`DeepSeek API 错误 (${response.status}): ${error}`);
    }

    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content || '',
      model: data.model,
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens
      } : undefined
    };
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: 'deepseek-chat', name: 'DeepSeek Chat', description: '通用对话模型' },
      { id: 'deepseek-coder', name: 'DeepSeek Coder', description: '代码专用模型' }
    ];
  }

  async validateConfig(): Promise<boolean> {
    try {
      const models = await this.listModels();
      return models.length > 0;
    } catch {
      return false;
    }
  }
}

export class AIService {
  private adapter: AIAdapter;

  constructor(config: AIConfig) {
    this.adapter = this.createAdapter(config);
  }

  private createAdapter(config: AIConfig): AIAdapter {
    switch (config.provider) {
      case 'openai':
        return new OpenAIAdapter(config);
      case 'claude':
        return new ClaudeAdapter(config);
      case 'deepseek':
        return new DeepSeekAdapter(config);
      case 'custom':
        return new OpenAIAdapter(config);
      default:
        return new DeepSeekAdapter(config);
    }
  }

  async chat(messages: AIMessage[]): Promise<AIResponse> {
    return this.adapter.chat(messages);
  }

  async listModels(): Promise<ModelInfo[]> {
    return this.adapter.listModels();
  }

  async validateConfig(): Promise<boolean> {
    return this.adapter.validateConfig();
  }

  updateConfig(config: AIConfig): void {
    this.adapter = this.createAdapter(config);
  }
}

export function detectProvider(endpoint: string): AIProvider {
  const url = endpoint.toLowerCase();
  if (url.includes('anthropic.com') || url.includes('claude')) {
    return 'claude';
  } else if (url.includes('openai.com') || url.includes('api.openai')) {
    return 'openai';
  } else if (url.includes('deepseek')) {
    return 'deepseek';
  }
  return 'custom';
}

export function getDefaultEndpoint(provider: AIProvider): string {
  switch (provider) {
    case 'openai':
      return 'https://api.openai.com/v1/chat/completions';
    case 'claude':
      return 'https://api.anthropic.com/v1/messages';
    case 'deepseek':
      return 'https://api.deepseek.com/v1/chat/completions';
    default:
      return '';
  }
}

export function normalizeEndpoint(endpoint: string, provider: AIProvider): string {
  if (!endpoint) return endpoint;
  
  const trimmed = endpoint.trim();
  
  if (trimmed.includes('/chat/completions') || 
      trimmed.includes('/messages') || 
      trimmed.includes('/completions')) {
    return trimmed;
  }
  
  let normalized = trimmed.replace(/\/+$/, '');
  
  if (provider === 'claude') {
    return `${normalized}/v1/messages`;
  } else {
    return `${normalized}/v1/chat/completions`;
  }
}

export function validateEndpoint(endpoint: string): { valid: boolean; error?: string } {
  if (!endpoint || endpoint.trim() === '') {
    return { valid: false, error: '端点不能为空' };
  }

  try {
    const url = new URL(endpoint);
    if (!url.protocol.startsWith('http')) {
      return { valid: false, error: '端点必须使用 HTTP 或 HTTPS 协议' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: '端点格式无效' };
  }
}

export function validateApiKey(apiKey: string, provider: AIProvider): { valid: boolean; error?: string } {
  if (!apiKey || apiKey.trim() === '') {
    return { valid: false, error: 'API 密钥不能为空' };
  }

  if (provider === 'openai' && !apiKey.startsWith('sk-')) {
    return { valid: false, error: 'OpenAI API 密钥应以 sk- 开头' };
  }

  if (apiKey.length < 20) {
    return { valid: false, error: 'API 密钥长度过短' };
  }

  return { valid: true };
}
