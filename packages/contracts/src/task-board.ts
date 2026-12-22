import { maxTasks, resourceLink } from './room';

export const storyPoints=[1,2,3,5,8,13,21] as const;
export const storyLimits={request:220,role:60,goal:110,benefit:140,criteria:300};
export type Story=Record<keyof typeof storyLimits,string>;
export type Proposal={
  id:number; story:Story; round:number; count:number; mine?:number; revealed?:number[]
};
export type Task={
  id:number; title:string; owner:string; done:boolean; revision:number; source?:string;
  story?:Story & {points:number}
};
export type BoardCommand=
  | {type:'add';title:string;source:string}
  | {type:'task';id:number;revision:number;action:'claim'|'release'|'done'|'reopen'|'remove'}
  | {type:'story';story:Story}
  | ({type:'estimate';id:number;round:number} & (
      {action:'vote'|'agree';points:number} | {action:'reveal'|'restart'|'discard'}
    ));

const keys=(obj:object,...allowed:string[])=>Object.keys(obj).every(key=>allowed.includes(key));
const clean=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max?
  value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim():'';

function parseStory(input:Story){
  const fields=Object.keys(storyLimits) as (keyof Story)[];
  if(!input||typeof input!=='object'||!keys(input,...fields))return;
  const story={} as Story;
  for(const field of fields){
    const value=input[field],limit=storyLimits[field];
    if(typeof value!=='string'||value.length>limit)return;
    const text=field==='criteria'?value.split('\n').map(line=>clean(line,limit)).filter(Boolean).join('\n'):clean(value,limit);
    if(!text)return;
    story[field]=text;
  }
  return story;
}

const full='Hay 40 tareas. Eliminá una terminada para agregar otra.';
const invalid='La acción no es válida.';

// Same rules for the individual board and the authoritative board of a room.
// Votes stay here. Only the requesting participant's own choice leaves before reveal.
export class TaskBoard {
  private next=0;
  readonly tasks:Task[]=[];
  private proposals=new Map<number,{
    story:Story;round:number;votes:Map<string,number>;revealed?:number[]
  }>();

  storiesFor(actor:string):Proposal[]{
    return Array.from(this.proposals,([id,{story,round,votes,revealed}])=>({
      id,story,round,count:revealed?.length??votes.size,mine:votes.get(actor),revealed
    })).reverse();
  }

  leave(actor:string){
    for(const task of this.tasks)if(task.owner===actor){task.owner='';task.revision++;}
    for(const proposal of this.proposals.values())proposal.votes.delete(actor);
  }

  apply(actor:string,event:BoardCommand):string|undefined{
    switch(event.type){
      case 'add':{
        const title=clean(event.title,110);
        const source=resourceLink(event.source);
        if(!title||!keys(event,'type','title','source')||(event.source!==''&&source?.kind!=='GitHub'))return invalid;
        if(this.tasks.length>=maxTasks)return full;
        if(source&&this.tasks.some(t=>t.source===source.url))return 'Ya agregaron esta tarea de GitHub.';
        this.tasks.unshift({id:++this.next,title,owner:'',done:false,revision:1,source:source?.url});
        return;
      }
      case 'task':{
        if(!keys(event,'type','id','revision','action'))return invalid;
        const task=this.tasks.find(t=>t.id===event.id);
        if(!task||task.revision!==event.revision)return 'Alguien ya cambió esa tarea. Revisá su estado.';
        if(event.action==='claim'&&!task.owner&&!task.done)task.owner=actor;
        else if(event.action==='release'&&task.owner===actor)task.owner='';
        else if(event.action==='done'&&!task.done&&(!task.owner||task.owner===actor))task.done=true;
        else if(event.action==='reopen'&&task.done)task.done=false;
        else if(event.action==='remove'&&task.done)this.tasks.splice(this.tasks.indexOf(task),1);
        else return 'Esa acción no está disponible para esta tarea.';
        task.revision++;
        return;
      }
      case 'story':{
        const story=parseStory(event.story);
        if(!keys(event,'type','story')||!story)return 'Completá todos los campos de la historia.';
        if(this.proposals.size>=12)return 'Ya hay 12 historias en planificación. Cerrá una estimación para seguir.';
        this.proposals.set(++this.next,{story,round:1,votes:new Map()});
        return;
      }
      case 'estimate':{
        const base=['type','id','round','action'];
        if(event.action==='vote'||event.action==='agree'){
          if(!keys(event,...base,'points')||!storyPoints.some(p=>p===event.points))return invalid;
        }else if(!keys(event,...base))return invalid;
        const proposal=this.proposals.get(event.id);
        if(!proposal||proposal.round!==event.round)return 'La historia cambió. Revisá la ronda actual.';
        const {votes,revealed,story}=proposal;
        if(event.action==='vote'&&!revealed){
          votes.set(actor,event.points);
        }else if(event.action==='reveal'&&!revealed&&votes.size){
          proposal.revealed=Array.from(votes.values()).sort((a,b)=>a-b);
        }else if(event.action==='restart'&&revealed){
          proposal.round++;
          votes.clear();
          proposal.revealed=undefined;
        }else if(event.action==='agree'&&revealed){
          if(this.tasks.length>=maxTasks)return full;
          this.tasks.unshift({id:event.id,title:story.goal,owner:'',done:false,revision:1,
            story:{...story,points:event.points}});
          this.proposals.delete(event.id);
        }else if(event.action==='discard'){
          this.proposals.delete(event.id);
        }else return 'Esa acción no está disponible en esta ronda.';
        return;
      }
    }
  }
}
