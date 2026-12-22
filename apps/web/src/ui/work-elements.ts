export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;

export function node<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className=''){
  const child=document.createElement(tag);child.textContent=text;child.className=className;
  return child;
}

export function button(title:string,action:()=>void){
  const b=node('button',title,'pixel-button');b.type='button';b.onclick=action;return b;
}
