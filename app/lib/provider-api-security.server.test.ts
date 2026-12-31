import { describe, expect, it } from "vitest";
import { isSameOriginMutation, readBoundedJson } from "./provider-api-security.server";
describe("provider API request guards",()=>{
 it("accepts only matching FARASOO origins",()=>{
  expect(isSameOriginMutation(new Request("https://farasoo.cv/api/chat",{method:"POST",headers:{origin:"https://farasoo.cv"}}))).toBe(true);
  expect(isSameOriginMutation(new Request("https://farasoo.cv/api/chat",{method:"POST",headers:{origin:"https://evil.example"}}))).toBe(false);
  expect(isSameOriginMutation(new Request("https://farasoo.cv/api/chat",{method:"POST"}))).toBe(false);
 });
 it("parses bounded JSON bodies",async()=>{
  const request=new Request("https://farasoo.cv/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({hello:"world"})});
  await expect(readBoundedJson(request,100)).resolves.toEqual({hello:"world"});
  const oversized=new Request("https://farasoo.cv/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({value:"x".repeat(100)})});
  await expect(readBoundedJson(oversized,20)).rejects.toThrow("body_too_large");
 });
});
