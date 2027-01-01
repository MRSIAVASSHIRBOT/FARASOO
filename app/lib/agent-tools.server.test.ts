import {describe,it,expect} from "vitest";
import {executeAgentTool,parseAgentDecision} from "./agent-tools.server";
describe("AS5 safe agent tools",()=>{
 it("calculates arithmetic without dynamic evaluation",()=>{
  expect(executeAgentTool("calculator",{expression:"(12 + 8) * 3 / 2"})).toMatchObject({ok:true,data:{result:30}});
  expect(executeAgentTool("calculator",{expression:"1 / 0"})).toMatchObject({ok:false});
  expect(executeAgentTool("calculator",{expression:"globalThis.process"})).toMatchObject({ok:false});
 });
 it("bounds and analyzes text",()=>{
  expect(executeAgentTool("text_analyze",{text:"one two\nthree"})).toMatchObject({ok:true,data:{words:3,lines:2}});
  expect(executeAgentTool("text_analyze",{text:"x".repeat(8001)})).toMatchObject({ok:false});
 });
 it("transforms text locally",()=>{
  expect(executeAgentTool("text_transform",{text:"  Hello  ",operation:"trim"})).toMatchObject({ok:true,data:{text:"Hello"}});
  expect(executeAgentTool("text_transform",{text:"abc",operation:"shell"})).toMatchObject({ok:false});
 });
 it("inspects JSON without executing it",()=>{
  expect(executeAgentTool("json_inspect",{json:'{"a":1,"b":2}'})).toMatchObject({ok:true,data:{valid:true,type:"object",keyCount:2}});
  expect(executeAgentTool("json_inspect",{json:"not-json"})).toMatchObject({ok:false});
 });
 it("returns deterministic time fields",()=>{
  expect(executeAgentTool("date_time",{},()=>new Date("2027-01-01T00:00:00.000Z"))).toMatchObject({ok:true,data:{iso:"2027-01-01T00:00:00.000Z",unixTimestamp:1798761600}});
 });
 it("accepts only structured allowlisted tool decisions",()=>{
  expect(parseAgentDecision('{"type":"tool_call","name":"calculator","arguments":{"expression":"2+2"}}')).toMatchObject({type:"tool_call",name:"calculator"});
  expect(parseAgentDecision('{"type":"tool_call","name":"shell","arguments":{}}')).toMatchObject({type:"final"});
  expect(parseAgentDecision('{"type":"final","answer":"done"}')).toEqual({type:"final",answer:"done"});
 });
});
