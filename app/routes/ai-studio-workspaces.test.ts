import {describe,expect,it} from "vitest";
import {loader} from "./ai-studio-workspaces";
describe("AI Studio AS2/AS4/AS6/AS8 route mode loader",()=>{
 it.each(["memory","arena","knowledge","analytics"])("selects the %s workspace",async mode=>{
  const result=await loader({request:new Request("https://farasoo.cv/ai-studio/"+mode)} as never);
  expect(result).toEqual({mode});
 });
 it("falls back to memory for an unknown route suffix",async()=>{
  const result=await loader({request:new Request("https://farasoo.cv/ai-studio/unknown")} as never);
  expect(result).toEqual({mode:"memory"});
 });
});
