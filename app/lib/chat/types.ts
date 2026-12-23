export type ChatRole = "user" | "assistant";
export type ChatLocale = "fa" | "en";
export type ChatUsageSource = "provider_reported" | "estimated" | "unavailable";
export type ChatFinishReason = "stop" | "length" | "content_filter";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type ChatConsent = {
  accepted: true;
  provider_id: string;
  disclosure_version: string;
};

export type ChatRequest = {
  model_id: string;
  messages: ChatMessage[];
  stream: boolean;
  max_output_tokens?: number;
  locale: ChatLocale;
  cloud_data_consent: ChatConsent;
};

export type ChatUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  source: ChatUsageSource;
};

export type ChatGenerationRequest = {
  modelId: string;
  messages: ChatMessage[];
  maxOutputTokens: number;
  locale: ChatLocale;
  signal?: AbortSignal;
};

export type ChatProviderResult = {
  content: string;
  finishReason: ChatFinishReason;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    source: ChatUsageSource;
  };
};

export interface ChatProviderAdapter {
  readonly providerId: string;
  generate(request: ChatGenerationRequest): Promise<ChatProviderResult>;
}

export type ChatModelDefinition = {
  id: string;
  displayName: string;
  providerId: string;
  providerDisplayName: string;
  execution: "cloud";
  access: "guest" | "account";
  enabled: boolean;
  status: "available" | "temporarily_unavailable";
  capabilities: {
    text: true;
    multiTurn: true;
    streaming: boolean;
  };
  limits: {
    maxOutputTokens: number;
    contextWindowTokens: number | null;
  };
  disclosureVersion: string;
};

export type ChatModelCatalogEntry = {
  id: string;
  display_name: string;
  provider: {
    id: string;
    display_name: string;
  };
  execution: "cloud";
  access: "guest";
  status: "available" | "temporarily_unavailable";
  capabilities: {
    text: true;
    multi_turn: true;
    streaming: boolean;
  };
  limits: {
    max_output_tokens: number;
    context_window_tokens: number | null;
  };
  disclosure_version: string;
};

export type ChatQuotaReservation = {
  commit(usage: ChatUsage): Promise<void>;
  release(): Promise<void>;
};

export type ChatQuotaReservationResult =
  | { allowed: true; reservation: ChatQuotaReservation }
  | { allowed: false; retryAfterSeconds?: number };

export interface ChatQuotaManager {
  reserve(input: {
    guestSessionDigest: string;
    modelId: string;
    providerId: string;
    maxOutputTokens: number;
    inputCharacters: number;
  }): Promise<ChatQuotaReservationResult>;
}

export type ChatGatewayContext = {
  /**
   * A one-way digest of the opaque, validated Guest cookie.
   * Raw cookie values must never be passed into this module.
   */
  guestSessionDigest: string | null;
  signal?: AbortSignal;
};

export type ChatCompletionResponse = {
  request_id: string;
  model: {
    id: string;
    provider_id: string;
  };
  message: {
    role: "assistant";
    content: string;
  };
  finish_reason: ChatFinishReason;
  usage: ChatUsage;
};
