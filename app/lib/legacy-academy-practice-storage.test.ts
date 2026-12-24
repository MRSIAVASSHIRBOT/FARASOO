import { describe, expect, it } from "vitest";
import {
  readLegacyAcademyPractice,
  recordLegacyAcademyPracticeAttempt,
} from "./legacy-academy-practice-storage";
import { getAcademyPracticeStorageKey } from "./legacy-academy-practice.mjs";

function storage(initial:Record<string,string>={}){
 const values=new Map(Object.entries(initial));
 return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value)};
}
describe("legacy Academy JavaScript practice storage",()=>{
 it("uses the original key and normalizes prior completed challenges",()=>{
  const memory=storage({[getAcademyPracticeStorageKey()]:JSON.stringify({version:1,completed:["js-array","bad","js-array"],attempts:{"js-array":2}})});
  expect(readLegacyAcademyPractice(memory)).toEqual({version:1,completed:["js-array"],attempts:{"js-array":2}});
 });
 it("records attempts, preserves completed items and caps completion to known challenges",()=>{
  const memory=storage();
  recordLegacyAcademyPracticeAttempt(memory,"js-variables",true);
  const state=recordLegacyAcademyPracticeAttempt(memory,"js-variables",false);
  expect(state.completed).toEqual(["js-variables"]);
  expect(state.attempts["js-variables"]).toBe(2);
  expect(JSON.parse(memory.getItem(getAcademyPracticeStorageKey())??"{}")).toEqual(state);
 });
});
