import { describe, expect, it } from "vitest";
import {
  createPromptTemplate,
  createStarterPrompts,
  extractPromptVariables,
  parsePromptLibraryImport,
  renderPromptTemplate,
  savePromptVersion,
  serializePromptLibrary,
  validatePromptLibrary,
} from "./ai-prompt-lab";

describe("AI Prompt Lab library",()=>{
  it("creates a bounded starter library with stable categories",()=>{
    const prompts=createStarterPrompts("2027-01-01T00:00:00.000Z");
    expect(prompts).toHaveLength(6);
    expect(prompts[0].category).toBe("research");
    expect(validatePromptLibrary(prompts)).toHaveLength(6);
  });

  it("extracts unique template variables and renders values safely",()=>{
    const content="موضوع {{topic}} برای {{ audience }} و دوباره {{topic}}";
    expect(extractPromptVariables(content)).toEqual(["topic","audience"]);
    expect(renderPromptTemplate(content,{topic:"امنیت",audience:"دانشجو"}))
      .toBe("موضوع امنیت برای دانشجو و دوباره امنیت");
    expect(()=>renderPromptTemplate(content,{topic:"امنیت",audience:""})).toThrow("audience");
  });

  it("creates immutable content snapshots when a prompt is edited",()=>{
    const first=createPromptTemplate({
      id:"prompt_0001",name:"قالب",category:"general",content:"نسخهٔ اول",
      now:"2027-01-01T00:00:00.000Z",
    });
    const second=savePromptVersion(first,{
      name:"قالب پیشرفته",category:"engineering",description:"شرح",
      content:"نسخهٔ دوم",note:"اصلاح ساختار",now:"2027-01-02T00:00:00.000Z",
    });
    expect(first.content).toBe("نسخهٔ اول");
    expect(second.versions).toHaveLength(2);
    expect(second.versions[0].content).toBe("نسخهٔ اول");
    expect(second.versions[1].content).toBe("نسخهٔ دوم");
  });

  it("round-trips versioned JSON exports",()=>{
    const prompts=createStarterPrompts("2027-01-01T00:00:00.000Z");
    const exported=serializePromptLibrary(prompts,"2027-01-02T00:00:00.000Z");
    expect(parsePromptLibraryImport(exported)).toEqual(prompts);
  });

  it("rejects oversized, malformed, incompatible and duplicate imports",()=>{
    expect(()=>parsePromptLibraryImport("x".repeat(110*1024))).toThrow();
    expect(()=>parsePromptLibraryImport("{")).toThrow("JSON");
    expect(()=>parsePromptLibraryImport(JSON.stringify({schema:"other",version:1,prompts:[]}))).toThrow("سازگار نیست");
    const prompt=createPromptTemplate({id:"prompt_0001",name:"A",category:"general",content:"x"});
    expect(()=>validatePromptLibrary([prompt,prompt])).toThrow("Duplicate");
  });

  it("rejects a prompt whose current content does not match its latest snapshot",()=>{
    const prompt=createPromptTemplate({id:"prompt_0001",name:"A",category:"general",content:"old"});
    expect(()=>validatePromptLibrary([{...prompt,content:"tampered"}])).toThrow("Latest prompt version");
  });
});
