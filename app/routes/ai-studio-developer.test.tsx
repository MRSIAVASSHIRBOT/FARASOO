import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import AiStudioDeveloper from "./ai-studio-developer";
describe("FARASOO Developer Studio AS7",()=>{
 it("renders the request workbench, JSON inspector and code sample",()=>{
  const html=renderToStaticMarkup(<AiStudioDeveloper/>);
  expect(html).toContain("FARASOO / AI STUDIO / AS7");
  expect(html).toContain("ویرایشگر درخواست");
  expect(html).toContain("JSON درخواست");
  expect(html).toContain("کد JavaScript");
  expect(html).toContain("کلیدهای API در مرورگر یا قطعه‌کد قرار نمی‌گیرند");
 });
 it("does not expose a credential input",()=>{
  const html=renderToStaticMarkup(<AiStudioDeveloper/>);
  expect(html).not.toContain('type="password"');
  expect(html).not.toContain("apiKey");
 });
});