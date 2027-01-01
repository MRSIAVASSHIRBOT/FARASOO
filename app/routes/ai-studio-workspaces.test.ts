import {describe,expect,it} from "vitest";
import {workspaceTitles} from "./ai-studio-workspaces";
describe("AI Studio AS2/AS4/AS6/AS8 workspace metadata",()=>{
 it("defines all four advanced workspaces",()=>{
  expect(Object.keys(workspaceTitles).sort()).toEqual(["analytics","arena","knowledge","memory"]);
  expect(workspaceTitles.memory.phase).toBe("AS2");
  expect(workspaceTitles.arena.phase).toBe("AS4");
  expect(workspaceTitles.knowledge.phase).toBe("AS6");
  expect(workspaceTitles.analytics.phase).toBe("AS8");
 });
 it("provides a non-empty title and description for every workspace",()=>{
  for(const item of Object.values(workspaceTitles)){expect(item.title.length).toBeGreaterThan(3);expect(item.desc.length).toBeGreaterThan(20);}
 });
});
