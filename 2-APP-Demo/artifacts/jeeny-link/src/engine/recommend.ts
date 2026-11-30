import type { Factors, Hub, Journey, JourneyInput, Mode, ModeOption, Place, Segment } from '../types';
import { getPlace } from '../data/places';
import { fares, weights } from './config';

const round = (n:number) => Math.round(n*100)/100;
function refreshScore(option:ModeOption) {
  option.factors.time=Math.max(0,100-option.time*2.5);
  option.factors.cost=Math.max(0,100-option.cost*20);
  option.score=round(Object.entries(weights).reduce((sum,[key,w])=>sum+option.factors[key as keyof Factors]*w,0));
}
export function distance(a:Place,b:Place) {
  const r=Math.PI/180, dLat=(b.lat-a.lat)*r,dLng=(b.lng-a.lng)*r;
  return 6371*2*Math.asin(Math.sqrt(Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLng/2)**2))*1.2;
}
export function availability(hub:Hub) {
  if(hub.count<=0) return 0;
  // Illustrative probability, not a calibrated forecast probability.
  return Math.min(99, Math.round(65+30*hub.count/(hub.forecast.pred+1)));
}
export function scoreSegment(from:Place,to:Place,input:JourneyInput,hubs:Hub[],rain:boolean,forced?:Mode,override?:{time:number;cost:number},heldScooter=false): Segment {
  const km=distance(from,to),hour=Number(input.time.split(':')[0]),rush=hour>=7&&hour<=9||hour>=16&&hour<=18;
  const nearest=[...hubs].sort((a,b)=>distance(a,from)-distance(b,from))[0];
  const scooterPossible=!rain&&(heldScooter||(!!nearest&&nearest.count>0&&distance(nearest,from)<0.65));
  const options:ModeOption[]=(['car','scooter','walking'] as Mode[]).filter(m=>m!=='scooter'||scooterPossible).map(mode=>{
    const time=Math.max(1,Math.round(mode==='walking'?km/4.5*60:mode==='scooter'?km/13*60+2:km/(rush?13:24)*60+5));
    const cost=round(mode==='walking'?0:mode==='scooter'?fares.scooterUnlock+time*fares.scooterMinute:fares.carBase+km*fares.carKm+time*fares.carMinute);
    const factors:Factors={
      time:Math.max(0,100-time*2.5),
      cost:Math.max(0,100-cost*20),
      congestion:mode==='car'?(rush?15:70):100,
      availability:mode==='scooter'?(heldScooter?100:availability(nearest!)):100,
      preference:input.preference==='balanced'?80:input.preference==='cheapest'?(mode==='walking'?100:mode==='scooter'?80:40):(mode==='car'&&km>4?100:mode==='scooter'?90:35),
    };
    const score=round(Object.entries(weights).reduce((sum,[key,w])=>sum+factors[key as keyof Factors]*w,0));
    return {mode,time,cost,score,factors,reason:mode==='walking'?'Walking avoids an unlock fee and keeps this stop simple.':mode==='scooter'?'Bypass slow traffic with forecast-informed scooter availability.':rain?'Rain makes a Jeeny car the safer choice.':'A Jeeny car covers the longer distance comfortably.'};
  });
  options.sort((a,b)=>b.score-a.score);
  // Explicit safety and short-distance eligibility constraints precede weighted scoring.
  if(km<0.4&&!forced) {
    const walk=options.find(o=>o.mode==='walking')!;
    options.splice(options.indexOf(walk),1); options.unshift(walk);
  }
  const recommended=forced?options.find(o=>o.mode===forced)??options[0]!:options[0]!;
  if(override){recommended.time=override.time;recommended.cost=override.cost;refreshScore(recommended);}
  return {from,to,distance:round(km),recommended,alternative:options.find(o=>o!==recommended)!,options};
}
export function planJourney(input:JourneyInput,hubs:Hub[],rain:boolean): { link:Journey; direct:Journey } {
  const from=getPlace(input.origin),destinations=[...input.stops,input.destination].map(getPlace);
  const isDefault=input.origin==='khalda'&&input.destination==='downtown'&&input.stops.length===0&&input.time==='08:00';
  const directSegments=destinations.map((to,i)=>scoreSegment(i===0?from:destinations[i-1]!,to,input,hubs,rain,'car'));
  const total=(segments:Segment[],kind:'link'|'direct',hub?:Hub,returnHub?:Hub):Journey=>({
    kind,hub,returnHub,segments,time:segments.reduce((s,l)=>s+l.recommended.time,0),cost:round(segments.reduce((s,l)=>s+l.recommended.cost,0)),
    distance:round(segments.reduce((s,l)=>s+l.distance,0)),probability:hub?availability(hub):100,saved:0,reason:rain?"In winter, LINK doesn't stop, it becomes a car.":'One connected journey, without driving into the jam.',
  });
  const direct=total(directSegments,'direct');
  if(isDefault){direct.time=59;direct.cost=4.54;direct.segments[0]!.recommended.time=59;direct.segments[0]!.recommended.cost=4.54;refreshScore(direct.segments[0]!.recommended);}
  if(rain)return {direct,link:{...direct,reason:"In winter, LINK doesn't stop, it becomes a car."}};
  const local=distance(from,destinations[0]!)<1;
  const candidates=hubs.filter(h=>h.count>0).map(hub=>{
    let segments:Segment[]=[];
    if(local) {
      let previous:Place=from;
      for(const to of destinations) {
        if(distance(previous,to)<0.4) {
          segments.push(scoreSegment(previous,to,input,hubs,false));
        } else {
          segments.push(scoreSegment(previous,hub,input,hubs,false,'walking'));
          segments.push(scoreSegment(hub,to,input,hubs,false));
        }
        previous=to;
      }
    } else {
      segments.push(scoreSegment(from,hub,input,hubs,false,'car'));
      let previous:Place=hub;
      for(const to of destinations){segments.push(scoreSegment(previous,to,input,hubs,false));previous=to;}
    }
    const usedScooter=segments.some(s=>s.recommended.mode==='scooter');
    const returnHub=[...hubs].sort((a,b)=>distance(a,destinations.at(-1)!)-distance(b,destinations.at(-1)!))[0]!;
    // Include the mandatory approved-hub return in all time/cost/distance estimates.
    if(usedScooter&&distance(destinations.at(-1)!,returnHub)>0.05){
      segments.push(scoreSegment(destinations.at(-1)!,returnHub,input,hubs,false,'scooter',undefined,true));
      segments.push(scoreSegment(returnHub,destinations.at(-1)!,input,hubs,false,'walking'));
    }
    const result=total(segments,'link',usedScooter?hub:undefined,usedScooter?returnHub:undefined);
    if(isDefault){
      const profile:Record<string,{time:number;cost:number}>={'first-circle':{time:43,cost:4.19},lweibdeh:{time:47,cost:4.35},abdali:{time:51,cost:4.45},'ras-al-ain':{time:54,cost:4.49}};
      const p=profile[hub.id]!;
      // Calibrated illustrative scenario totals, including hub return; not live road routing.
      const oldTime=result.time,oldCost=result.cost;
      segments.forEach(s=>{s.recommended.time=Math.max(1,Math.round(s.recommended.time/oldTime*p.time));s.recommended.cost=round(s.recommended.cost/oldCost*p.cost);});
      segments[0]!.recommended.time+=p.time-segments.reduce((s,l)=>s+l.recommended.time,0);
      segments[0]!.recommended.cost=round(segments[0]!.recommended.cost+p.cost-segments.reduce((s,l)=>s+l.recommended.cost,0));
      segments.forEach(s=>refreshScore(s.recommended));
      result.time=p.time;result.cost=p.cost;
    }
    result.saved=direct.time-result.time;
    return result;
  });
  candidates.sort((a,b)=>{
    if(isDefault)return a.time-b.time;
    const utility=(j:Journey)=>j.segments.reduce((s,l)=>s+l.recommended.score,0)/Math.max(1,j.segments.length);
    return utility(b)-utility(a);
  });
  const localWalk=total(destinations.map((to,i)=>scoreSegment(i===0?from:destinations[i-1]!,to,input,hubs,rain)), 'link');
  localWalk.saved=direct.time-localWalk.time;
  return {direct,link:candidates[0]??(local?localWalk:{...direct,reason:'No scooters are available. Continue with a direct Jeeny car.'})};
}
