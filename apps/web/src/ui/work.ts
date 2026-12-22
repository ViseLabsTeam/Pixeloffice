import './work.css';
import { resourceLink, type Task } from '@pixel-office/contracts';
import { avatarCanvas,paintPreview } from '../avatar/atlas';
import type { LiveRoom } from '../engine/live-room';
import { el, node, button } from './work-elements';
import { Scrum, storyDetails } from './scrum';

const input=(id:string)=>el<HTMLInputElement>(id);
type Pane='chat'|'tasks'|'scrum'|'files'|'code';
function link(url:string,title:string){
  const a=node('a',title+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function card(){
  const item=node('article','','work-item'),row=node('div','','work-row');
  return {item,row};
}
type Issue={title:string;url:string;kind:string;number:number};
export class Work {
  private dialog=el<HTMLDialogElement>('work');
  private pane:Pane='chat';
  private unread=0;
  private timer=0;
  private request?:AbortController;
  private issues:Issue[]=[];
  private entered=false;
  private desk='';
  private lastStatus='';
  private scrum:Scrum;
  get atDesk(){return this.dialog.hasAttribute('data-desk');}
  clearDesk(){
    this.dialog.removeAttribute('data-desk');
    el('work-context').textContent='PIXEL OFFICE';
  }
  constructor(private live:LiveRoom,private blocked:(active:boolean)=>void,openBoard:()=>void,interact:()=>void,signal:AbortSignal){
    this.scrum=new Scrum(live,text=>this.notice(text),signal);
    const click=(id:string,fn:()=>void)=>el(id).addEventListener('click',fn,{signal});
    const submit=(id:string,fn:()=>void)=>el(id).addEventListener('submit',e=>{e.preventDefault();fn();},{signal});
    click('work-open',()=>this.open());
    click('scrum-tasks',()=>this.select('tasks'));
    click('desk-prompt',interact);
    click('work-close',()=>this.dialog.close());
    click('room-board',()=>{this.dialog.close();openBoard();});
    this.dialog.addEventListener('close',()=>{blocked(false);this.dialog.removeAttribute('data-desk');this.header();},{signal});
    for(const nav of this.dialog.querySelectorAll<HTMLButtonElement>('[data-pane]')){
      nav.addEventListener('click',()=>this.select(nav.dataset.pane as Pane),{signal});
    }
    click('room-create',()=>live.start(''));
    click('room-retry',()=>live.start(live.invite));
    click('exit-room',()=>{live.leave();this.select('chat');});
    click('copy-invite',()=>{void this.copyInvite();});
    submit('chat-form',()=>{
      const text=input('chat-input').value.trim();
      if(text&&live.send({type:'chat',text}))input('chat-input').value='';
    });
    submit('task-form',()=>{
      const title=input('task-input').value.trim();
      if(title&&live.changeBoard({type:'add',title,source:''}))input('task-input').value='';
    });
    submit('share-form',()=>{
      const title=input('file-name').value.trim(),resource=resourceLink(input('file-url').value.trim());
      if(!resource||!title)return this.notice('Usá un enlace de Docs, Sheets, Slides o GitHub.');
      if(live.send({type:'share',title,url:resource.url})){
        input('file-name').value='';input('file-url').value='';
      }
    });
    submit('repo-form',()=>{void this.queryRepo();});
    signal.addEventListener('abort',()=>{clearTimeout(this.timer);this.request?.abort();this.dialog.close();},{once:true});
    this.update('state');
  }
  enter(shared:boolean){
    this.entered=true;
    el('desk-prompt').hidden=!this.desk;
    if(shared){
      const invite=this.live.invite;
      this.live.start(invite);
      this.open('chat');
    }else this.live.leave();
    this.header();
  }
  exit(){
    this.entered=false;this.live.resetSoloBoard();this.live.leave();this.dialog.close();
    this.request?.abort();this.request=undefined;this.issues=[];this.renderIssues();
    el('repo-links').replaceChildren();el('repo-status').textContent='';
    for(const form of this.dialog.querySelectorAll('form'))form.reset();
    this.near('');this.header();
  }
  near(label:string){
    if(this.desk===label)return;
    this.desk=label;
    el('desk-prompt').hidden=!label||!this.entered;
    el('desk-prompt').textContent=label+' · Abrir con E o tocar';
  }
  open(pane:Pane='chat',context=''){
    if(!this.entered||this.dialog.open)return;
    this.dialog.toggleAttribute('data-desk',pane==='files'&&!!context);
    this.dialog.toggleAttribute('data-meeting',pane==='scrum'&&!!context);
    el('work-context').textContent=context.toUpperCase()||'PIXEL OFFICE';
    this.blocked(true);this.dialog.showModal();this.select(pane);
  }
  private select(pane:Pane){
    this.pane=pane;
    el('work-title').textContent=pane==='scrum'?'Planificación Scrum':'Espacio de trabajo';
    if(pane==='chat')this.unread=0;
    el('work-scroll').scrollTop=0;
    for(const nav of this.dialog.querySelectorAll<HTMLButtonElement>('[data-pane]')){
      nav.setAttribute('aria-pressed',String(nav.dataset.pane===pane));
    }
    this.header();
    if(pane==='chat')el('messages').scrollTop=el('messages').scrollHeight;
  }
  private header(){
    const live=this.live;
    const count=live.data.members.filter(m=>m.online).length;
    const status={online:'En línea',solo:'Individual',connecting:'Conectando…',retrying:'Reconectando…',failed:'Sin conexión'}[live.state];
    el('work-open').hidden=!this.entered;
    el('work-label').textContent=live.online?'Sala · '+count:live.state==='solo'?'Equipo':status;
    el('work-badge').hidden=!this.unread;el('work-badge').textContent=String(this.unread);
    el('presence-count').textContent=live.online?String(count):'';
    el('work-state').textContent=status;
    const team=this.pane==='chat'||(live.state!=='solo'&&(this.pane==='tasks'||this.pane==='scrum'));
    el('room-intro').hidden=live.online||!team;
    el('room-title').textContent=live.state==='solo'?'Trabajá con tu equipo':status;
    el('room-intro-text').textContent=live.state==='failed'?live.reason:live.state==='solo'?
      'Creá una sala temporal para invitar a otras personas, conversar y repartir tareas. También podés usar Archivos y Código por tu cuenta.':
      'Estamos conectando con la oficina. Tus controles estarán disponibles en un momento.';
    el('room-create').hidden=live.state!=='solo'&&live.state!=='failed';
    el('room-retry').hidden=live.state!=='failed';
    for(const key of ['chat','tasks','scrum','files','code']){
      el('pane-'+key).hidden=this.pane!==key||(team&&!live.online);
    }
    el('share-form').hidden=!live.online;
    el('file-note').textContent=live.online?
      'Pegá un enlace de Docs, Sheets, Slides o GitHub. Los permisos del archivo se gestionan en el servicio de origen.':
      'Creá una sala para compartir enlaces con tu equipo.';
  }
  notice(message:string){
    this.scrum.release();
    clearTimeout(this.timer);
    el('work-feedback').textContent=message;
    this.timer=window.setTimeout(()=>{el('work-feedback').textContent='';},4700);
  }
  private async copyInvite(){
    const field=input('invite-url');field.value=this.live.link;field.hidden=false;
    try{await navigator.clipboard.writeText(field.value);this.notice('Invitación copiada.');}
    catch{field.focus();field.select();this.notice('Copiá el enlace seleccionado.');}
  }
  update(event:string){
    const live=this.live;
    if(['stories','created','tasks','state','joined'].includes(event))this.scrum.update(event);
    if(event==='stories'||event==='created')return;
    if(event==='state'||event==='joined'){
      if(live.state==='connecting')input('task-input').value='';
      if(live.state==='solo'||live.state==='failed'){
        this.unread=0;
        for(const id of ['chat-input','task-input','file-name','file-url','invite-url'])input(id).value='';
        this.notice('');
      }
      el('invite-url').hidden=true;
      if(live.state==='failed'&&this.lastStatus!=='solo')this.open('chat');
      this.lastStatus=live.state;
      this.renderIssues();
    }
    if(event==='message'&&(!this.dialog.open||this.pane!=='chat')&&live.data.messages.at(-1)?.sender!==live.id)this.unread++;
    if(event!=='message'&&event!=='tasks'&&event!=='files'){
      el('members').replaceChildren(...live.data.members.map(member=>{
        const mine=member.id===live.id;
        const chip=node('span','','member'+(mine?' self':''));
        const face=node('canvas');paintPreview(face,avatarCanvas(member.look,true));
        chip.append(face,member.name+(mine?' · vos':member.online?'':' · reconectando'));
        return chip;
      }));
    }
    if(event!=='tasks'&&event!=='files'&&event!=='roster'){
      const box=el('messages');
      const bottom=box.scrollHeight-box.clientHeight-box.scrollTop<30;
      if(event!=='message')box.replaceChildren();
      const messages=live.data.messages;
      if(!messages.length)box.append(node('p','Los mensajes de esta sala van a aparecer acá.','work-note'));
      if(event==='message'&&messages.length===1)box.replaceChildren();
      for(const msg of event==='message'?messages.slice(-1):messages){
        const row=node('article','',msg.sender===live.id?'self':'');
        const time=new Date(msg.time).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'});
        row.append(node('strong',msg.author),node('time',time),node('p',msg.text));box.append(row);
      }
      if(messages.length&&box.childElementCount>messages.length)box.firstElementChild?.remove();
      if(bottom||event!=='message'||messages.at(-1)?.sender===live.id)box.scrollTop=box.scrollHeight;
    }
    if(event!=='message'){
      const tasks=live.tasks,done=tasks.filter(t=>t.done).length;
      el('task-total').textContent=done+' de '+tasks.length+' listas';
      el('task-meter').firstElementChild!.setAttribute('style','width:'+100*done/(tasks.length||1)+'%');
      el('tasks').replaceChildren(...tasks.map(task=>this.taskCard(task)));
      if(!tasks.length)el('tasks').append(node('p','Agregá una tarea o estimá una historia desde Scrum.','work-note'));
      el('resources').replaceChildren(...live.data.files.map(file=>{
        const {item,row}=card(),resource=resourceLink(file.url);
        if(!resource)return item;
        row.append(node('small',resource.kind+' · '+file.author),button('Quitar',()=>live.send({type:'unshare',id:file.id})));
        item.append(link(resource.url,file.title),row);return item;
      }));
    }
    this.header();
  }
  private taskCard(task:Task){
    const {item,row}=card(),live=this.live;
    const mine=task.owner===(live.online?live.id:'solo');
    const owner=mine?'vos':live.data.members.find(m=>m.id===task.owner)?.name;
    item.dataset.state=task.done?'done':owner?'active':'free';
    const state=task.done?'Terminada':owner?'En curso · '+owner:'Pendiente';
    if(task.story){
      const points=task.story.points;
      item.append(node('small','HU-'+task.id+' · '+points+(points===1?' punto':' puntos')+' · '+state),...storyDetails(task.story));
    }else item.append(node('small',state),node('strong',task.title));
    const act=(action:'claim'|'release'|'done'|'reopen'|'remove')=>live.changeBoard({type:'task',id:task.id,revision:task.revision,action});
    if(!task.done){
      if(!owner)row.append(button('Tomar',()=>act('claim')));
      if(mine)row.append(button('Soltar',()=>act('release')));
      if(mine||!owner)row.append(button('Terminar',()=>act('done')));
    }else row.append(button('Reabrir',()=>act('reopen')),button('Eliminar',()=>act('remove')));
    const source=task.source&&resourceLink(task.source);
    if(source)row.append(link(source.url,'GitHub'));
    if(row.childElementCount)item.append(row);
    return item;
  }
  private renderIssues(){
    el('issues').replaceChildren(...this.issues.map(issue=>{
      const {item,row}=card();
      item.append(node('small',issue.kind+' #'+issue.number),link(issue.url,issue.title));
      if(this.live.online){
        row.append(button('Agregar al tablero',()=>{
          this.live.send({type:'add',title:('#'+issue.number+' '+issue.title).slice(0,110),source:issue.url});
          this.select('tasks');
        }));
        item.append(row);
      }
      return item;
    }));
  }
  private async queryRepo(){
    this.request?.abort();this.request=undefined;this.issues=[];this.renderIssues();
    const repo=input('repo-input').value.trim(),status=el('repo-status');
    const links=el('repo-links');links.replaceChildren();
    const direct=resourceLink(repo);
    if(direct?.kind==='GitHub'){
      const [,owner,name,kind,number]=new URL(direct.url).pathname.split('/');
      if(!kind){input('repo-input').value=owner+'/'+name;return void this.queryRepo();}
      this.issues=[{title:owner+'/'+name,kind:kind==='pull'?'Pull request':'Issue',number:Number(number),url:direct.url}];
      status.textContent='Enlace directo. GitHub controla el acceso al contenido.';
      this.renderIssues();return;
    }
    if(!/^[\w-]{1,39}\/[a-z0-9._-]{1,100}$/i.test(repo)||!resourceLink('https://github.com/'+repo)){
      status.textContent='Ingresá un repositorio con el formato organización/proyecto.';return;
    }
    links.append(link('https://github.com/'+repo,'Ver en GitHub'),link('https://github.dev/'+repo,'Abrir en VS Code'));
    status.textContent='Consultando GitHub…';
    const request=this.request=new AbortController();
    const timer=window.setTimeout(()=>request.abort(),12000);
    try{
      const res=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=10&sort=updated',{
        credentials:'omit',referrerPolicy:'no-referrer',signal:request.signal
      });
      if(this.request!==request)return;
      if(!res.ok){
        status.textContent=res.status===404?'No se encontró ese repositorio público.':
          res.status===403||res.status===429?'GitHub limitó las consultas. Podés pegar el enlace de un issue o PR arriba.':'No se pudo consultar el repositorio.';
        return;
      }
      const data=await res.json();
      if(this.request!==request)return;
      if(!Array.isArray(data))throw new Error();
      for(const result of data.slice(0,10)){
        if(!Number.isSafeInteger(result?.number)||typeof result.title!=='string')continue;
        const pr=!!result.pull_request;
        const url='https://github.com/'+repo+(pr?'/pull/':'/issues/')+result.number;
        if(resourceLink(url))this.issues.push({title:result.title,url,kind:pr?'Pull request':'Issue',number:result.number});
      }
      status.textContent=this.issues.length?'Actualizados recientemente':'Sin issues ni pull requests abiertos.';
      this.renderIssues();
    }catch{
      if(this.request===request)status.textContent='No se pudo conectar a GitHub. Revisá tu conexión y volvé a intentar.';
    }finally{clearTimeout(timer);}
  }
}
