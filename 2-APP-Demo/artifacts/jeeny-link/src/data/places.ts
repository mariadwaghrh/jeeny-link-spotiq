import type { Hub, JourneyInput, Place } from '../types';
export const initialHubs: Hub[] = [
  { id:'abdali',name:'Abdali',lat:31.9585,lng:35.9100,count:8,forecast:{pred:6,low:3,high:9}},
  { id:'first-circle',name:'First Circle',lat:31.9525,lng:35.9230,count:6,forecast:{pred:4,low:2,high:7}},
  { id:'lweibdeh',name:'Lweibdeh',lat:31.9610,lng:35.9230,count:9,forecast:{pred:5,low:2,high:8}},
  { id:'ras-al-ain',name:'Ras Al-Ain',lat:31.9475,lng:35.9340,count:5,forecast:{pred:3,low:1,high:6}},
];
export const places: Place[] = [
  {id:'khalda',name:'Khalda',lat:31.9930,lng:35.8480},
  {id:'jubeiha',name:'Jubeiha',lat:32.0150,lng:35.8700},
  {id:'sweifieh',name:'Sweifieh',lat:31.9560,lng:35.8620},
  {id:'downtown',name:'Downtown (Al-Balad)',lat:31.9517,lng:35.9387},
  {id:'roman-theatre',name:'Roman Theatre',lat:31.9512,lng:35.9392},
  {id:'citadel',name:'Citadel',lat:31.9540,lng:35.9345},
  {id:'rainbow',name:'Rainbow Street',lat:31.9505,lng:35.9250},
  ...initialHubs,
];
export const scenarios: { name: string; description: string; input: JourneyInput }[] = [
  {name:'The morning commute',description:'Khalda → Downtown · 8:00 AM',input:{origin:'khalda',destination:'downtown',stops:[],time:'08:00',preference:'balanced'}},
  {name:'A little downtown exploring',description:'Roman Theatre → Al-Balad → Rainbow Street',input:{origin:'roman-theatre',destination:'rainbow',stops:['downtown'],time:'11:00',preference:'balanced'}},
];
export const getPlace = (id: string): Place => places.find(p=>p.id===id) ?? places[0]!;
