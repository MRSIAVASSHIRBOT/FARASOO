import type {
  ChatModelCatalogEntry,
  ChatModelDefinition,
  ChatProviderAdapter,
} from "./types";

const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;

export class ChatModelRegistry {
  private readonly models = new Map<string, ChatModelDefinition>();

  constructor(models: readonly ChatModelDefinition[] = []) {
    for (const model of models) {
      if (!MODEL_ID_PATTERN.test(model.id)) {
        throw new Error("Chat model registry contains an invalid model identifier.");
      }
      if (this.models.has(model.id)) {
        throw new Error("Chat model registry contains a duplicate model identifier.");
      }
      if (
        !Number.isInteger(model.limits.maxOutputTokens) ||
        model.limits.maxOutputTokens < 1 ||
        model.limits.maxOutputTokens > 2_048
      ) {
        throw new Error("Chat model registry contains an invalid output limit.");
      }
      this.models.set(model.id, Object.freeze({
        ...model,
        capabilities: Object.freeze({ ...model.capabilities }),
        limits: Object.freeze({ ...model.limits }),
      }));
    }
  }

  getGuestModel(modelId: string): ChatModelDefinition | undefined {
    const model = this.models.get(modelId);
    if (!model || !model.enabled || model.access !== "guest") {
      return undefined;
    }
    return model;
  }

  listGuestModels(): ChatModelCatalogEntry[] {
    return Array.from(this.models.values())
      .filter((model) => model.enabled && model.access === "guest")
      .map((model): ChatModelCatalogEntry => ({
        id: model.id,
        display_name: model.displayName,
        provider: {
          id: model.providerId,
          display_name: model.providerDisplayName,
        },
        execution: "cloud",
        access: "guest",
        status: model.status,
        capabilities: {
          text: true,
          multi_turn: true,
          // Streaming is not implemented by this foundation yet. Never
          // advertise a capability that the current Gateway cannot serve.
          streaming: false,
        },
        limits: {
          max_output_tokens: model.limits.maxOutputTokens,
          context_window_tokens: model.limits.contextWindowTokens,
        },
        disclosure_version: model.disclosureVersion,
      }));
  }
}

export class ChatProviderRegistry {
  private readonly providers = new Map<string, ChatProviderAdapter>();

  constructor(providers: readonly ChatProviderAdapter[] = []) {
    for (const provider of providers) {
      if (!provider.providerId || this.providers.has(provider.providerId)) {
        throw new Error("Chat provider registry contains an invalid or duplicate provider identifier.");
      }
      this.providers.set(provider.providerId, provider);
    }
  }

  get(providerId: string): ChatProviderAdapter | undefined {
    return this.providers.get(providerId);
  }
}
