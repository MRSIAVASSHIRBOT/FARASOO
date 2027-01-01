/**
 * Fixed provider allowlist and HTTP adapters for the FARASOO server runtime.
 * Hosts and endpoint paths are constants: callers cannot supply arbitrary URLs.
 */
export type ProviderKey = "openai" | "anthropic" | "google" | "deepseek";
export type ChatRole = "system" | "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };
type ProviderDefinition = {
  key: ProviderKey; name: string; origin: string; modelsPath: string; chatPath: string;
  authHeader: string; authPrefix?: string; protocol: "openai" | "anthropic" | "google"; maxTokensField?: "max_tokens" | "max_completion_tokens";
};
export const PROVIDERS: Record<ProviderKey, ProviderDefinition> = {
  openai: { key:"openai", name:"OpenAI", origin:"https://api.openai.com", modelsPath:"/v1/models", chatPath:"/v1/chat/completions", authHeader:"Authorization", authPrefix:"Bearer ", protocol:"openai", maxTokensField:"max_completion_tokens" },
  anthropic: { key:"anthropic", name:"Anthropic", origin:"https://api.anthropic.com", modelsPath:"/v1/models", chatPath:"/v1/messages", authHeader:"x-api-key", protocol:"anthropic" },
  google: { key:"google", name:"Google", origin:"https://generativelanguage.googleapis.com", modelsPath:"/v1beta/models", chatPath:"/v1beta/models", authHeader:"x-goog-api-key", protocol:"google" },
  deepseek: { key:"deepseek", name:"DeepSeek", origin:"https://api.deepseek.com", modelsPath:"/models", chatPath:"/chat/completions", authHeader:"Authorization", authPrefix:"Bearer ", protocol:"openai", maxTokensField:"max_tokens" },
};
const MAX_MODELS_RESPONSE_BYTES = 512 * 1024;
const MAX_CHAT_RESPONSE_BYTES = 1024 * 1024;
const MAX_STREAM_RESPONSE_BYTES = 8 * 1024 * 1024;
const MAX_CHAT_CONTEXT_BYTES = 48 * 1024;
function definition(key: string): ProviderDefinition {
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, key)) throw new TypeError("Unsupported provider");
  return PROVIDERS[key as ProviderKey];
}
function headersFor(provider: ProviderDefinition, credential: string): Headers {
  const headers = new Headers({ Accept: "application/json" });
  headers.set(provider.authHeader, (provider.authPrefix || "") + credential);
  if (provider.protocol === "anthropic") headers.set("anthropic-version", "2023-06-01");
  return headers;
}
async function readJson(response: Response, maxBytes: number): Promise<Record<string, unknown>> {
  const length = Number(response.headers.get("content-length") || 0);
  if (length > maxBytes) throw new Error("Provider response too large");
  const raw = await response.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) throw new Error("Provider response too large");
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid provider response");
  return parsed as Record<string, unknown>;
}
function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}
export async function listProviderModels(providerKey: ProviderKey, credential: string, fetcher: typeof fetch = fetch): Promise<{id:string;name:string}[]> {
  const provider = definition(providerKey);
  if (typeof credential !== "string" || credential.length < 8 || credential.length > 8192) throw new TypeError("Invalid provider credential");
  const response = await fetcher(provider.origin + provider.modelsPath, {
    method:"GET", headers:headersFor(provider, credential), redirect:"error", signal:AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Provider model list unavailable");
  const payload = await readJson(response, MAX_MODELS_RESPONSE_BYTES);
  const rows = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.models) ? payload.models : [];
  const models = rows.flatMap((item) => {
    const model = record(item);
    if (!model) return [];
    if (provider.protocol === "google") {
      const name = typeof model.name === "string" ? model.name.replace(/^models\//, "") : "";
      const methods = Array.isArray(model.supportedGenerationMethods) ? model.supportedGenerationMethods : [];
      if (!name || !methods.includes("generateContent")) return [];
      return [{id:name,name:typeof model.displayName === "string" ? model.displayName : name}];
    }
    const id = typeof model.id === "string" ? model.id : "";
    if (!id || !/^[A-Za-z0-9._:-]{1,160}$/.test(id)) return [];
    return [{id,name:typeof model.display_name === "string" ? model.display_name : id}];
  });
  return models.slice(0,100);
}
export async function testProviderCredential(providerKey: ProviderKey, credential: string, fetcher: typeof fetch = fetch): Promise<{ok:true;modelsAvailable:number}|{ok:false;status:number}> {
  const provider = definition(providerKey);
  if (typeof credential !== "string" || credential.length < 8 || credential.length > 8192) throw new TypeError("Invalid provider credential");
  try {
    const response = await fetcher(provider.origin + provider.modelsPath, {
      method:"GET", headers:headersFor(provider, credential), redirect:"error", signal:AbortSignal.timeout(10_000),
    });
    if (!response.ok) return {ok:false,status:response.status};
    const payload = await readJson(response, MAX_MODELS_RESPONSE_BYTES);
    const data = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.models) ? payload.models : [];
    return {ok:true,modelsAvailable:data.length};
  } catch { return {ok:false,status:0}; }
}
function validateMessages(messages: ChatMessage[]): void {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 50) throw new RangeError("Message count is outside the supported range");
  let contextBytes = 0;
  const encoder = new TextEncoder();
  for (const message of messages) {
    if (!message || !["system","user","assistant"].includes(message.role) || typeof message.content !== "string" || message.content.length < 1 || message.content.length > 32_000) {
      throw new TypeError("Invalid chat message");
    }
    contextBytes += encoder.encode(message.content).byteLength + 32;
    if (contextBytes > MAX_CHAT_CONTEXT_BYTES) throw new RangeError("Chat context exceeds the supported size");
  }
}
function openAiText(payload: Record<string, unknown>): string {
  const choices = Array.isArray(payload.choices) ? payload.choices : [];
  const message = record(record(choices[0])?.message);
  const content = message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((p)=>record(p)?.text).filter((v):v is string=>typeof v==="string").join("\n");
  throw new Error("Provider returned no text");
}
function anthropicText(payload: Record<string, unknown>): string {
  const content = Array.isArray(payload.content) ? payload.content : [];
  const text = content.map((p)=>record(p)?.text).filter((v):v is string=>typeof v==="string").join("\n");
  if (!text) throw new Error("Provider returned no text");
  return text;
}
function googleText(payload: Record<string, unknown>): string {
  const candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
  const parts = record(record(candidates[0])?.content)?.parts;
  const text = (Array.isArray(parts) ? parts : []).map((p)=>record(p)?.text).filter((v):v is string=>typeof v==="string").join("\n");
  if (!text) throw new Error("Provider returned no text");
  return text;
}
export async function requestProviderChat(input: {
  providerKey: ProviderKey; credential: string; modelId: string; messages: ChatMessage[]; maxOutputTokens?: number;
}, fetcher: typeof fetch = fetch): Promise<{text:string;inputTokens?:number;outputTokens?:number}> {
  const provider = definition(input.providerKey);
  if (typeof input.credential !== "string" || input.credential.length < 8 || input.credential.length > 8192) throw new TypeError("Invalid provider credential");
  if (typeof input.modelId !== "string" || !/^[A-Za-z0-9._:-]{1,160}$/.test(input.modelId)) throw new TypeError("Invalid model identifier");
  validateMessages(input.messages);
  const maxOutputTokens = input.maxOutputTokens ?? 1024;
  if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 1 || maxOutputTokens > 4096) throw new RangeError("Output token limit is outside the supported range");
  let url = provider.origin + provider.chatPath;
  const headers = headersFor(provider, input.credential);
  headers.set("Content-Type","application/json");
  let body: Record<string, unknown>;
  if (provider.protocol === "openai") {
    body = {model:input.modelId,messages:input.messages,[provider.maxTokensField || "max_tokens"]:maxOutputTokens,stream:false};
  } else if (provider.protocol === "anthropic") {
    const system = input.messages.filter(m=>m.role==="system").map(m=>m.content).join("\n\n");
    body = {model:input.modelId,max_tokens:maxOutputTokens,...(system?{system}:{}),messages:input.messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.content}))};
  } else {
    url += "/" + encodeURIComponent(input.modelId) + ":generateContent";
    const system = input.messages.filter(m=>m.role==="system").map(m=>m.content).join("\n\n");
    body = {...(system?{systemInstruction:{parts:[{text:system}]}}:{}),contents:input.messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),generationConfig:{maxOutputTokens}};
  }
  try {
    const response = await fetcher(url,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(30_000)});
    if (!response.ok) throw new Error("Provider request failed");
    const payload = await readJson(response,MAX_CHAT_RESPONSE_BYTES);
    const text = provider.protocol==="openai" ? openAiText(payload) : provider.protocol==="anthropic" ? anthropicText(payload) : googleText(payload);
    const usage = record(payload.usage);
    return {text,...(typeof usage?.prompt_tokens==="number"?{inputTokens:usage.prompt_tokens}:{}),...(typeof usage?.completion_tokens==="number"?{outputTokens:usage.completion_tokens}:{})};
  } catch { throw new Error("Provider request failed"); }
}


/**
 * Normalized server-sent-event stream for all supported providers.
 * Provider credentials and upstream error bodies never cross this boundary.
 */
export async function streamProviderChat(input:{
  providerKey:ProviderKey;credential:string;modelId:string;messages:ChatMessage[];
  maxOutputTokens?:number;signal?:AbortSignal;
},fetcher:typeof fetch=fetch):Promise<ReadableStream<Uint8Array>> {
  const provider=definition(input.providerKey);
  if(typeof input.credential!=="string"||input.credential.length<8||input.credential.length>8192) throw new TypeError("Invalid provider credential");
  if(typeof input.modelId!=="string"||!/^[A-Za-z0-9._:-]{1,160}$/.test(input.modelId)) throw new TypeError("Invalid model identifier");
  validateMessages(input.messages);
  const maxOutputTokens=input.maxOutputTokens??1024;
  if(!Number.isInteger(maxOutputTokens)||maxOutputTokens<1||maxOutputTokens>4096) throw new RangeError("Output token limit is outside the supported range");
  const headers=headersFor(provider,input.credential);
  headers.set("Content-Type","application/json");
  let url=provider.origin+provider.chatPath;
  let body:Record<string,unknown>;
  if(provider.protocol==="openai") {
    body={model:input.modelId,messages:input.messages,[provider.maxTokensField||"max_tokens"]:maxOutputTokens,stream:true,...(input.providerKey==="openai"?{stream_options:{include_usage:true}}:{})};
  } else if(provider.protocol==="anthropic") {
    const system=input.messages.filter(m=>m.role==="system").map(m=>m.content).join("\n\n");
    body={model:input.modelId,max_tokens:maxOutputTokens,stream:true,...(system?{system}:{}),messages:input.messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.content}))};
  } else {
    url+="/"+encodeURIComponent(input.modelId)+":streamGenerateContent?alt=sse";
    const system=input.messages.filter(m=>m.role==="system").map(m=>m.content).join("\n\n");
    body={...(system?{systemInstruction:{parts:[{text:system}]}}:{}),contents:input.messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),generationConfig:{maxOutputTokens}};
  }
  const timeoutSignal=AbortSignal.timeout(120_000);
  const requestSignal=input.signal?AbortSignal.any([input.signal,timeoutSignal]):timeoutSignal;
  const upstream=await fetcher(url,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:requestSignal});
  if(!upstream.ok||!upstream.body) throw new Error("Provider stream unavailable");
  const reader=upstream.body.getReader();
  const decoder=new TextDecoder();
  const encoder=new TextEncoder();
  let buffer="";
  let receivedBytes=0;
  let inputTokens=0,outputTokens=0;
  const emit=(controller:ReadableStreamDefaultController<Uint8Array>,event:Record<string,unknown>)=>controller.enqueue(encoder.encode("data: "+JSON.stringify(event)+"\n\n"));
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const processLine=(line:string)=>{
        if(line.length>256*1024) throw new Error("Provider stream event exceeded the limit");
        if(!line.startsWith("data:")) return;
        const raw=line.slice(5).trim();
        if(!raw||raw==="[DONE]") return;
        let payload:Record<string,unknown>;
        try { const parsed:unknown=JSON.parse(raw); if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return; payload=parsed as Record<string,unknown>; } catch { return; }
        let delta="";
        if(provider.protocol==="openai") {
          const choices=Array.isArray(payload.choices)?payload.choices:[];
          const choice=record(choices[0]),message=record(choice?.delta);
          if(typeof message?.content==="string") delta=message.content;
          const usage=record(payload.usage);
          if(typeof usage?.prompt_tokens==="number")inputTokens=usage.prompt_tokens;
          if(typeof usage?.completion_tokens==="number")outputTokens=usage.completion_tokens;
        } else if(provider.protocol==="anthropic") {
          const piece=record(payload.delta);
          if(payload.type==="content_block_delta"&&typeof piece?.text==="string")delta=piece.text;
          const usage=record(payload.usage);
          const message=record(payload.message);
          const startUsage=record(message?.usage);
          if(typeof usage?.input_tokens==="number")inputTokens=usage.input_tokens;
          else if(payload.type==="message_start"&&typeof startUsage?.input_tokens==="number")inputTokens=startUsage.input_tokens;
          if(typeof usage?.output_tokens==="number")outputTokens=usage.output_tokens;
        } else {
          const candidates=Array.isArray(payload.candidates)?payload.candidates:[];
          const parts=record(record(candidates[0])?.content)?.parts;
          if(Array.isArray(parts))delta=parts.map(part=>record(part)?.text).filter((v):v is string=>typeof v==="string").join("");
          const usage=record(payload.usageMetadata);
          if(typeof usage?.promptTokenCount==="number")inputTokens=usage.promptTokenCount;
          if(typeof usage?.candidatesTokenCount==="number")outputTokens=usage.candidatesTokenCount;
        }
        if(delta)emit(controller,{type:"delta",text:delta});
      };
      try {
        while(true) {
          if(input.signal?.aborted) break;
          const {done,value}=await reader.read();
          if(done) break;
          receivedBytes+=value.byteLength;
          if(receivedBytes>MAX_STREAM_RESPONSE_BYTES) throw new Error("Provider stream exceeded the response limit");
          buffer+=decoder.decode(value,{stream:true});
          const firstLineEnd=buffer.indexOf("\n");
          if((firstLineEnd<0?buffer.length:firstLineEnd)>256*1024) throw new Error("Provider stream event exceeded the limit");
          let boundary:number;
          while((boundary=buffer.indexOf("\n"))>=0) {
            const line=buffer.slice(0,boundary).replace(/\r$/,"");
            buffer=buffer.slice(boundary+1);
            processLine(line);
          }
        }
        buffer+=decoder.decode();
        if(buffer.trim())processLine(buffer.trim());
        if(!input.signal?.aborted)emit(controller,{type:"done",usage:{inputTokens,outputTokens}});
        controller.close();
      } catch {
        if(!input.signal?.aborted)emit(controller,{type:"error",error:"پاسخ‌دهی مدل با خطا مواجه شد."});
        controller.close();
      } finally { try { await reader.cancel(); } catch { /* stream already closed */ } }
    },
    cancel() { void reader.cancel(); },
  });
}
