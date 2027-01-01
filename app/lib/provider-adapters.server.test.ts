import { describe, expect, it } from "vitest";
import { listProviderModels, requestProviderChat, testProviderCredential } from "./provider-adapters.server";
function jsonResponse(payload:unknown,status=200){return new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json"}});}
describe("fixed provider HTTP adapters",()=>{
 it("tests a provider key through its fixed models endpoint",async()=>{
  let calledUrl="";
  const result=await testProviderCredential("openai","sk-test-secret",async(input)=>{calledUrl=String(input);return jsonResponse({data:[{id:"model-a"},{id:"model-b"}]});});
  expect(result).toEqual({ok:true,modelsAvailable:2});expect(calledUrl).toBe("https://api.openai.com/v1/models");
 });
 it("rejects unknown providers and encodes model identifiers as a path segment",async()=>{
  await expect(testProviderCredential("custom" as never,"sk-test-secret",fetch)).rejects.toThrow("Unsupported provider");
  let calledUrl="";
  await requestProviderChat({providerKey:"google",credential:"google-test-secret",modelId:"gemini-test",messages:[{role:"user",content:"hello"}]},async(input)=>{calledUrl=String(input);return jsonResponse({candidates:[{content:{parts:[{text:"ok"}]}}]});});
  expect(calledUrl).toContain("generativelanguage.googleapis.com");
  expect(calledUrl).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
 });
 it("lists only generative Google models",async()=>{
  const models=await listProviderModels("google","google-test-secret",async()=>jsonResponse({models:[{name:"models/gemini-1",displayName:"Gemini One",supportedGenerationMethods:["generateContent"]},{name:"models/embed-1",supportedGenerationMethods:["embedContent"]}]}));
  expect(models).toEqual([{id:"gemini-1",name:"Gemini One"}]);
 });
 it("maps OpenAI-compatible response and usage to plain text",async()=>{
  const result=await requestProviderChat({providerKey:"deepseek",credential:"sk-test-secret",modelId:"deepseek-chat",messages:[{role:"user",content:"سلام"}]},async(input,init)=>{
   expect(String(input)).toBe("https://api.deepseek.com/chat/completions");
   expect(new Headers(init?.headers).get("authorization")).toBe("Bearer sk-test-secret");
   return jsonResponse({choices:[{message:{content:"پاسخ آزمایشی"}}],usage:{prompt_tokens:4,completion_tokens:7}});
  });
  expect(result).toEqual({text:"پاسخ آزمایشی",inputTokens:4,outputTokens:7});
 });
 it("maps Anthropic response and system prompt",async()=>{
  const result=await requestProviderChat({providerKey:"anthropic",credential:"sk-ant-test-secret",modelId:"claude-test",messages:[{role:"system",content:"system rule"},{role:"user",content:"hello"}]},async(input,init)=>{
   expect(String(input)).toBe("https://api.anthropic.com/v1/messages");
   expect(new Headers(init?.headers).get("x-api-key")).toBe("sk-ant-test-secret");
   expect(JSON.parse(String(init?.body)).system).toBe("system rule");
   return jsonResponse({content:[{type:"text",text:"hello from anthropic"}]});
  });
  expect(result.text).toBe("hello from anthropic");
 });
 it("maps Google response and keeps the key in a header",async()=>{
  const result=await requestProviderChat({providerKey:"google",credential:"google-test-secret",modelId:"gemini-test",messages:[{role:"user",content:"hello"}]},async(input,init)=>{
   expect(String(input)).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
   expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("google-test-secret");
   return jsonResponse({candidates:[{content:{parts:[{text:"hello from gemini"}]}}]});
  });
  expect(result.text).toBe("hello from gemini");
 });
 it("bounds input and hides upstream error details",async()=>{
  await expect(requestProviderChat({providerKey:"openai",credential:"sk-test-secret",modelId:"gpt-test",messages:[{role:"user",content:"x".repeat(32_001)}]})).rejects.toThrow("Invalid chat message");
  await expect(requestProviderChat({providerKey:"openai",credential:"sk-test-secret",modelId:"gpt-test",messages:[{role:"user",content:"hello"}]},async()=>new Response("private provider error details",{status:401}))).rejects.toThrow("Provider request failed");
 });
});


it("normalizes OpenAI SSE chunks and usage into a safe text stream",async()=>{
 const source="data: "+JSON.stringify({choices:[{delta:{content:"سلام "}}]})+"\\n\\n"+
 "data: "+JSON.stringify({choices:[{delta:{content:"فراسو"}}]})+"\\n\\n"+
 "data: "+JSON.stringify({choices:[],usage:{prompt_tokens:3,completion_tokens:5}})+"\\n\\n"+
 "data: [DONE]\\n\\n";
 const stream=await (await import("./provider-adapters.server")).streamProviderChat({
  providerKey:"openai",credential:"sk-test-secret",modelId:"gpt-test",
  messages:[{role:"user",content:"سلام"}],
 },async()=>new Response(source,{headers:{"content-type":"text/event-stream"}}));
 const text=await new Response(stream).text();
 expect(text).toContain('"text":"سلام "');
 expect(text).toContain('"text":"فراسو"');
 expect(text).toContain('"inputTokens":3');
 expect(text).toContain('"outputTokens":5');
 expect(text).toContain('"type":"done"');
});
