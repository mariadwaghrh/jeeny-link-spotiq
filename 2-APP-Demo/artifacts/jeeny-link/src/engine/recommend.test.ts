import test from 'node:test';
import assert from 'node:assert/strict';
import { planJourney, scoreSegment, availability } from './recommend';
import { getPlace, initialHubs, scenarios, places } from '../data/places';
import { weights } from './config';

test('default calibrated journey preserves presentation totals and segment sums',()=>{
  const {link,direct}=planJourney(scenarios[0]!.input,initialHubs,false);
  assert.equal(link.hub?.id,'first-circle');
  assert.equal(link.time,43);assert.equal(link.cost,4.19);
  assert.equal(direct.time,59);assert.equal(direct.cost,4.54);assert.equal(link.saved,16);
  assert.equal(link.segments.reduce((n,s)=>n+s.recommended.time,0),43);
  assert.ok(Math.abs(link.segments.reduce((n,s)=>n+s.recommended.cost,0)-4.19)<0.001);
  assert.ok(link.segments.some(s=>s.recommended.mode==='scooter'&&s.to.id===link.returnHub?.id));
  assert.equal(link.segments.at(-1)?.to.id,'downtown');
});
test('empty First Circle immediately switches to Lweibdeh at 47 minutes',()=>{
  const hubs=initialHubs.map(h=>({...h,count:h.id==='first-circle'?0:h.count}));
  const {link}=planJourney(scenarios[0]!.input,hubs,false);
  assert.equal(link.hub?.id,'lweibdeh');assert.equal(link.time,47);
});
test('all empty hubs cannot start scooter journey',()=>{
  const hubs=initialHubs.map(h=>({...h,count:0}));
  const result=planJourney(scenarios[0]!.input,hubs,false);
  assert.equal(result.link.kind,'direct');
  assert.ok(result.link.segments.every(s=>s.recommended.mode!=='scooter'));
});
test('rain always switches to direct car',()=>{
  for(const scenario of scenarios){
    const {link}=planJourney(scenario.input,initialHubs,true);
    assert.equal(link.kind,'direct');assert.ok(link.segments.every(s=>s.recommended.mode==='car'));
  }
});
test('very short visitor segment selects walking even for fastest preference',()=>{
  const s=scoreSegment(getPlace('roman-theatre'),getPlace('downtown'),{...scenarios[1]!.input,preference:'fastest'},initialHubs,false);
  assert.equal(s.recommended.mode,'walking');assert.equal(s.recommended.cost,0);
});
test('visitor route visits ordered stops and ends at final destination',()=>{
  const {link}=planJourney(scenarios[1]!.input,initialHubs,false);
  assert.equal(link.segments[0]?.to.id,'downtown');
  assert.equal(link.segments[0]?.recommended.mode,'walking');
  assert.equal(link.segments.at(-1)?.to.id,'rainbow');
});
test('forecast demand informs availability, zero stock is impossible',()=>{
  const h=initialHubs[0]!;
  assert.equal(availability({...h,count:0}),0);
  assert.ok(availability({...h,count:1})<availability({...h,count:9}));
  assert.ok(availability({...h,count:1,forecast:{pred:20,low:10,high:30}})<availability({...h,count:1,forecast:{pred:1,low:0,high:2}}));
  assert.ok(Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)<0.001);
});
test('all origin-destination combinations yield finite nonnegative values and alternatives',()=>{
  for(const a of places)for(const b of places){
    const {link}=planJourney({...scenarios[0]!.input,origin:a.id,destination:b.id},initialHubs,false);
    assert.ok(Number.isFinite(link.time)&&link.time>=0);
    assert.ok(Number.isFinite(link.cost)&&link.cost>=0);
    for(const s of link.segments){
      assert.ok(s.alternative);
      assert.ok(Object.values(s.recommended.factors).every(v=>v>=0&&v<=100));
    }
  }
});
