import {test} from "node:test";
import assert from "node:assert/strict";
import {compare, fromHash, fragment} from "../web/box-model.mjs";
test("size order, exact thresholds and upper limits",()=>{
  assert.deepEqual(compare([8,10,76,100],100).charges,[0,0]);
  assert.deepEqual(compare([8,10,76.1,100],100).charges,[2100,3000]);
  assert.deepEqual(compare([8,101,30,20],1).charges,[21,30]);
  assert.equal(compare([8,100,60,40],1).overLimit,false);
  assert.equal(compare([8,100,60,40.1],1).charges,null);
});
test("Canada Post volume example and equal scale reading",()=>{
  assert.deepEqual(compare([8,100,60,20],1).rates.map(r=>r.space),[24,20]);
  assert.deepEqual(compare([20,100,60,20],1).rates.map(r=>r.driver),["volume","tie"]);
  assert.deepEqual(compare([26,100,60,20],1).rates.map(r=>r.driver),["weight","weight"]);
});
test("only four validated box values pass between pages",()=>{
  const box=[1.001,20.1,30,9];
  assert.deepEqual(fromHash(fragment(box)),box);
  for(const hash of ["#christmas","#box=1,2,3,4,5","#box=31,2,3,4","#box=1,2,3,0","#box=1,2,3,4.01"])
    assert.equal(fromHash(hash),null);
});
