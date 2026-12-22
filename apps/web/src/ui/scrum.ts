import { storyLimits, storyPoints, type Story, type Proposal } from '@pixel-office/contracts';
import type { LiveRoom } from '../engine/live-room';
import { el, node, button } from './work-elements';

export function storyDetails(story:Story){
  const request=node('div','','story-request'),criteria=node('div','','story-criteria');
  request.append(node('b','Pedido del cliente'),story.request);
  criteria.append(node('b','Criterios de aceptación'),story.criteria);
  const title=node('strong','Como '+story.role+', quiero '+story.goal+' para '+story.benefit+'.');
  return [title,request,criteria];
}

export class Scrum {
  private form=el<HTMLFormElement>('story-form');
  private editor=el<HTMLDetailsElement>('story-editor');
  private awaiting=false;
  private fields=Object.keys(storyLimits) as (keyof Story)[];
  private field(name:keyof Story){
    return this.form.elements.namedItem(name) as HTMLInputElement|HTMLTextAreaElement;
  }
  constructor(private live:LiveRoom,private notice:(text:string)=>void,signal:AbortSignal){
    for(const key of this.fields)this.field(key).maxLength=storyLimits[key];
    this.form.addEventListener('submit',e=>{
      e.preventDefault();
      if(this.awaiting)return;
      const story={} as Story;
      for(const key of this.fields){
        const field=this.field(key);
        story[key]=field.value.trim();
        if(!story[key]){field.focus();return notice('Completá todos los campos de la historia.');}
      }
      this.awaiting=true;
      if(!live.changeBoard({type:'story',story}))this.awaiting=false;
    },{signal});
  }

  release(){this.awaiting=false;}

  update(event:string){
    const {stories,tasks,online}=this.live;
    if(event==='stories'&&stories.length&&!this.fields.some(key=>this.field(key).value))this.editor.open=false;
    if(event==='created'||event==='state'||event==='joined'){
      this.release();
      if(this.live.state!=='retrying'&&event!=='joined')this.form.reset();
      this.editor.open=!stories.length||this.fields.some(key=>this.field(key).value);
      if(event==='created'){
        this.notice('Historia creada.');
        el('work-scroll').scrollTop=0;
      }
    }
    el('scrum-note').textContent=online?
      'Estimá el esfuerzo con tu equipo. Las cartas se mantienen ocultas hasta revelar los votos.':
      'Este tablero es individual hasta salir al inicio o recargar. Para estimar en equipo, creá una sala desde Sala.';
    const points=tasks.reduce((sum,t)=>sum+(t.story?.points??0),0);
    const done=tasks.reduce((sum,t)=>sum+(t.done&&t.story?t.story.points:0),0);
    el('story-total').textContent=stories.length+' por estimar';
    const link=el('scrum-tasks');
    link.hidden=!points;
    link.textContent='Ver Tareas · '+done+' de '+points+' puntos completados';
    const list=el('stories');
    const focused=list.contains(document.activeElement)?document.activeElement?.id:'';
    // Keep a pending consensus choice while teammates vote on other stories.
    const selections=new Map(Array.from(list.querySelectorAll('select'),s=>[s.id,s.value]));
    list.replaceChildren(...stories.map(proposal=>this.card(proposal,selections)));
    if(focused)document.getElementById(focused)?.focus({preventScroll:true});
  }

  private card(proposal:Proposal,selections:Map<string,string>){
    const {id,round,story,count,mine,revealed}=proposal;
    const base={type:'estimate',id,round} as const;
    const send=(action:'reveal'|'restart'|'discard')=>this.live.changeBoard({...base,action});
    const card=node('article','','work-item story');
    const heading=node('div','','work-row');
    const discard=button('Descartar',()=>{
      if(confirm('¿Descartar la historia y sus votos?'))send('discard');
    });
    discard.classList.add('discard');
    heading.append(node('small','HU-'+id+' · Ronda '+round),discard);
    const poker=node('div','','poker');
    card.append(heading,...storyDetails(story),poker);
    const status=node('p','','work-note');
    status.setAttribute('role','status');
    const actions=node('div','','work-row');
    if(!revealed){
      status.textContent=count+(count===1?' voto':' votos')+(mine?' · Tu carta es '+mine:' · Elegí una carta');
      const cards=node('div','','point-cards');
      for(const points of storyPoints){
        const choice=button(String(points),()=>this.live.changeBoard({...base,action:'vote',points}));
        choice.id='vote-'+id+'-'+points;
        choice.setAttribute('aria-pressed',String(points===mine));
        choice.setAttribute('aria-label','Votar '+points+(points===1?' punto':' puntos'));
        cards.append(choice);
      }
      const reveal=button('Revelar votos',()=>send('reveal'));
      reveal.disabled=!count;
      actions.append(reveal,status);
      poker.append(node('h4','Puntos de historia'),cards,actions);
    }else{
      const select=node('select');
      select.id='consensus-'+id+'-'+round;
      select.setAttribute('aria-label','Puntaje acordado');
      select.add(new Option('Puntos…',''));
      for(const p of storyPoints)select.add(new Option(p+(p===1?' punto':' puntos'),String(p)));
      select.value=selections.get(select.id)??(revealed[0]===revealed.at(-1)?String(revealed[0]):'');
      const agree=button('Pasar a Tareas',()=>this.live.changeBoard({...base,action:'agree',points:Number(select.value)}));
      agree.classList.add('primary-button');
      agree.disabled=!select.value;
      select.onchange=()=>{agree.disabled=!select.value;};
      actions.append(select,agree,button('Otra ronda',()=>send('restart')));
      status.textContent='Acordá el puntaje final o volvé a votar.';
      poker.append(node('h4','Votos revelados'),node('div',revealed.join(' · '),'votes'),status,actions);
    }
    return card;
  }
}
