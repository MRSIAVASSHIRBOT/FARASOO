import { describe, expect, it } from "vitest";
import {
  LEGACY_ACADEMY_ASSESSMENTS_KEY,
  readLegacyAcademyAssessmentState,
  saveLegacyAcademyAssessmentResult,
  toggleLegacyAcademyProjectDeliverable,
} from "./legacy-academy-assessment-storage";

function memoryStorage(initial: Record<string,string> = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem:(key:string)=>values.get(key)??null, setItem:(key:string,value:string)=>values.set(key,value) };
}

describe("legacy Academy assessment storage adapter",()=>{
  it("keeps the original result, history and project checklist key",()=>{
    const storage=memoryStorage();
    const saved=saveLegacyAcademyAssessmentResult(storage,"javascript",{score:80,correct:4,total:5,passed:true},new Date("2026-12-24T00:00:00.000Z"));
    expect(saved.results.javascript?.passed).toBe(true);
    expect(saved.results.javascript?.attempts).toBe(1);
    expect(saved.results.javascript?.history).toHaveLength(1);
    expect(JSON.parse(storage.getItem(LEGACY_ACADEMY_ASSESSMENTS_KEY)??"{}").results.javascript.score).toBe(80);
  });
  it("increments attempts and retains a bounded assessment history",()=>{
    const storage=memoryStorage();
    for(let i=0;i<22;i++) saveLegacyAcademyAssessmentResult(storage,"git",{score:80,correct:4,total:5,passed:true},new Date(2026,0,i+1));
    const state=readLegacyAcademyAssessmentState(storage);
    expect(state.results.git?.attempts).toBe(22);
    expect(state.results.git?.history).toHaveLength(20);
  });
  it("merges project deliverable markers and rejects out-of-range indexes",()=>{
    const storage=memoryStorage();
    toggleLegacyAcademyProjectDeliverable(storage,"linux",0,true);
    toggleLegacyAcademyProjectDeliverable(storage,"linux",2,true);
    toggleLegacyAcademyProjectDeliverable(storage,"linux",0,false);
    expect(readLegacyAcademyAssessmentState(storage).projects.linux).toEqual([2]);
    expect(()=>toggleLegacyAcademyProjectDeliverable(storage,"linux",99,true)).toThrow(/invalid/);
  });
});
