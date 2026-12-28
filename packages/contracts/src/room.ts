import type { Appearance } from './appearance';
import type { Paper, Ink, DrawingChange } from './drawing';
import type { Direction, Point } from './map';
import type { Layout } from './layout';
import type { BoardCommand, Proposal, Task } from './task-board';

export const roomPath = '/office/live';
export const functionPath = '/api/live';
export const maxSignalBytes = 32 * 1024;
export type MediaState = {
  call:boolean; mic:boolean; camera:boolean;
  presentation:'off'|'reserved'|'live'; sound:boolean; watching:string;
};
export const quiet = ():MediaState=>({call:false,mic:false,camera:false,presentation:'off',sound:false,watching:''});
export type MediaLink = {
  key:string; peer:string; offer:boolean; screen:boolean; audio:boolean; video:boolean;
};
export type MediaView = {
  type:'media'; self:MediaState; presenter:string; live:boolean; links:MediaLink[]; error:string;
};
export type Signal = {type:'signal'; key:string} & (
  | {kind:'offer'|'answer'; sdp:string}
  | {kind:'ice'; candidate:string; mid:string}
);
export type IceServer = {urls:string; username?:string; credential?:string};
export const invitePattern = /^[A-Za-z0-9_-]{24}$/;
export const maxChat = 60;
export const maxTasks = 40;
export const maxFiles = 20;
export type Profile = { name:string; look:Appearance };
export type Pose = { id:string; position:Point; direction:Direction; moving:boolean; seq:number };
export type Member = Profile & Pose & { online:boolean; desk:string };
export type Message = { id:number; author:string; sender:string; text:string; time:number };
export type Resource = { id:number; title:string; url:string; author:string };
export type RoomData = { members:Member[]; messages:Message[]; tasks:Task[]; stories:Proposal[]; files:Resource[]; paper:Paper; layout?:Layout };
export type Step = { type:'step'; x:number; y:number; dt:number; seq:number };
export type ClientEvent =
  | { type:'media'; state:MediaState }
  | Signal
  | { type:'enter'; invite:string; token:string; profile:Profile; map:string; layout?:Layout }
  | { type:'profile'; profile:Profile }
  | { type:'desk'; id:string }
  | Step | { type:'reset' | 'leave' }
  | { type:'preview'; ink:Ink|null }
  | { type:'ink'; ink:Ink }
  | { type:'edit'; action:'undo'|'redo'|'clear'; last:number }
  | { type:'chat'; text:string }
  | BoardCommand
  | { type:'share'; title:string; url:string }
  | { type:'unshare'; id:number };
export type ServerEvent =
  | { type:'joined'; id:string; invite:string; token:string; requestId:number; data:RoomData; ice:IceServer[] }
  | MediaView | Signal
  | { type:'roster'; members:Member[] }
  | { type:'motion'; poses:Pose[] }
  | { type:'preview'; author:string; ink:Ink|null }
  | { type:'drawing'; change:DrawingChange }
  | { type:'message'; message:Message }
  | { type:'tasks'; tasks:Task[] }
  | { type:'stories'; stories:Proposal[]; created:boolean }
  | { type:'files'; files:Resource[] }
  | { type:'error'; message:string; rejectedInk?:boolean }
  | { type:'closed'; message:string };

// URLs are reconstructed from a small set of document paths, never reflected verbatim.
export function resourceLink(raw:string) {
  if (typeof raw !== 'string' || raw.length>1024) return;
  let url:URL;
  try { url=new URL(raw); } catch { return; }
  if (url.protocol!=='https:' || url.port || url.username || url.password) return;
  if(url.hostname==='docs.google.com'){
    const match=/^\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([\w-]{10,200})(?:\/(?:edit|view|preview|copy|present)?)?$/.exec(url.pathname);
    if(!match)return;
    const kind=match[1]==='document'?'Docs':match[1]==='spreadsheets'?'Sheets':'Slides';
    return {kind,url:'https://docs.google.com/'+match[1]+'/d/'+match[2]+'/edit'};
  }
  if(url.hostname==='github.com'){
    const match=/^\/([a-z0-9-]{1,39})\/([a-z0-9_.-]{1,100})(?:\/(issues|pull)\/([1-9]\d{0,9}))?\/?$/i.exec(url.pathname);
    if(!match)return;
    return {kind:'GitHub',url:'https://github.com/'+match[1]+'/'+match[2]+(match[3]?'/'+match[3]+'/'+match[4]:'')};
  }
}
