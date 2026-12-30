// ==UserScript==
// @name         SPHubs - Contatos no Z-PRO
// @namespace    caio-sp-segmed
// @version      0.5.1
// @description  Ao lado da conversa do Z-PRO, mostra a empresa do contato no CRM e grava nome, Empresa e CNPJ no contato com um clique. Na tela Contatos, inicia o atendimento de RNV ou Comercial. Na conversa, copia as mensagens novas
// @match        https://app.sphubs.com.br/*
// @match        https://app.crmsphubs.com.br/admin/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      app.crmsphubs.com.br
// @noframes
// @updateURL    https://raw.githubusercontent.com/kazeeki-byte/sphubs-zpro/main/sphubs-zpro.user.js
// @downloadURL  https://raw.githubusercontent.com/kazeeki-byte/sphubs-zpro/main/sphubs-zpro.user.js
// ==/UserScript==
// Separado do Gerenciador de propósito: roda no Z-PRO, e se der problema é só desligar este.
// Grava só depois do clique e só no Z-PRO: nome, Empresa e CPF/CNPJ do contato, e o início do atendimento pelos botões RNV e Comercial. No CRM ele só lê, direto do Tampermonkey.
// Nas páginas do CRM ele só espera o pedido de abrir um card: não lê nem muda a página.
// Nunca envia mensagem e não marca nada como lido. Só abre conversa pelos botões RNV e Comercial; fora isso, olha a que a pessoa já abriu.
(()=>{
'use strict';
const API='https://api1.sphubs.com.br',CRM='https://app.crmsphubs.com.br/admin/';
// ---- Abrir o card na janela onde está o CRM. O Chrome só abre aba na janela de quem pede, então quem abre é uma página do CRM.
// O Z-PRO pergunta quem está aí, cada página do CRM responde quando foi usada, e a mais recente abre.
const digits=v=>String(v??'').replace(/\D/g,'');
const cardUrl=(card,funnel)=>CRM+(digits(funnel)?'crm_kanban360/kanban?pipeline_id='+digits(funnel)+'&opportunity_id='+digits(card):'crm_kanban360/opportunities/detail/'+digits(card));
const NEW_TAB={active:true,insert:true,setParent:true},newId=()=>Date.now()+'-'+Math.random();
if(location.origin===new URL(CRM).origin){
 const me=newId();let used=document.hasFocus()?Date.now():0;
 for(const e of ['focus','pointerdown'])addEventListener(e,()=>{used=Date.now();},true);
 GM_addValueChangeListener('card-procura',(k,old,ask,remote)=>{if(remote&&ask)GM_setValue('card-janela',{id:ask.id,window:me,used});});
 GM_addValueChangeListener('card-abre',(k,old,ask,remote)=>{
  if(!remote||ask?.window!==me)return;
  try{GM_openInTab(cardUrl(ask.card,ask.funnel),NEW_TAB);}catch{return;}
  GM_setValue('card-aberto',{id:ask.id});
 });
 return;
}
// <pure>
// Telefone brasileiro: DDD e os 8 últimos dígitos. O nono dígito e o 55 variam de um cadastro para outro.
function phoneKey(raw){
 let d=String(raw??'').replace(/\D/g,'');
 if((d.length===12||d.length===13)&&d.startsWith('55'))d=d.slice(2);
 if(d.length===10||d.length===11)return {ddd:d.slice(0,2),n:d.slice(-8)};
 if(d.length===8||d.length===9)return {ddd:'',n:d.slice(-8)};
 return null;
}
function samePhone(a,b){const x=phoneKey(a),y=phoneKey(b);return !!x&&!!y&&x.n===y.n&&(!x.ddd||!y.ddd||x.ddd===y.ddd);}
// O CRM procura o texto como foi digitado: "8888" acha "9999-8888", mas não acha "9 9998-888", que é como ele guarda número de 10 dígitos.
function phoneSearches(raw){const k=phoneKey(raw);return k?[k.n.slice(-4),k.n.slice(-4,-3)+'-'+k.n.slice(-3)]:[];}
const tidy=s=>String(s??'').replace(/\s+/g,' ').trim();
const plain=s=>tidy(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Nome da empresa para usar no contato: sem CNPJ ou CPF grudado e sem LTDA, ME e parecidos no fim.
function companyName(raw){
 let s=tidy(raw).replace(/^\d{2}\.?\d{3}\.?\d{3}(\/?\d{4}-?\d{2})?\s*[-–]?\s+/,'').replace(/\s+\d{11}$/,''),before;
 do{before=s;s=s.replace(/[\s,.-]+(ltda|me|epp|eireli|s\/?a|mei)\.?$/i,'');}while(s!==before);
 return tidy(s)||tidy(raw);
}
// "Joana | Hotel" -> pessoa "Joana". Se o nome salvo é o da própria empresa, a pessoa vem do CRM.
function personName(zproName,company,crmName){
 const own=tidy(String(zproName??'').split('|')[0]);
 return own&&/[a-zà-ú]/i.test(own)&&plain(own)!==plain(company)&&plain(own)!==plain(companyName(company))?own:tidy(crmName);
}
const joinName=(person,company)=>[tidy(person).replace(/\|/g,' '),tidy(company).replace(/\|/g,' ')].map(tidy).filter(Boolean).join(' | ');
// CNPJ sem pontuação. Desde julho de 2026 os 12 primeiros podem ter letras; a conta do dígito é a mesma, com o código da letra menos 48.
const bareDoc=s=>String(s??'').toUpperCase().replace(/[^0-9A-Z]/g,'');
function formatDoc(raw){
 const d=bareDoc(raw);
 if(/^\d{11}$/.test(d))return d.replace(/(...)(...)(...)(..)/,'$1.$2.$3-$4');
 if(!/^[0-9A-Z]{12}\d\d$/.test(d)||/^(.)\1+$/.test(d))return '';
 const digit=t=>{let w=2,sum=0;for(let i=t.length-1;i>=0;i--){sum+=(t.charCodeAt(i)-48)*w;w=w===9?2:w+1;}const x=sum%11;return x<2?0:11-x;};
 const a=digit(d.slice(0,12));if(d.slice(12)!==''+a+digit(d.slice(0,12)+a))return '';
 return d.replace(/(..)(...)(...)(....)(..)/,'$1.$2.$3/$4-$5');
}
// O Z-PRO guarda campo vazio ora como null, ora como "".
const sameField=(k,a,b)=>k==='cpf'?bareDoc(a)===bareDoc(b):(a??'')===(b??'');
const changesOf=(contact,target)=>Object.keys(target).filter(k=>!sameField(k,contact[k],target[k]));
// Para o registro: mostra o formato do texto sem mostrar de quem é. "Ana Reis" vira "A•• R•••".
const mask=s=>tidy(s).replace(/[\p{L}\d]+/gu,w=>w[0]+'•'.repeat(w.length-1));
const hasCompany=(name,company)=>!!plain(companyName(company))&&plain(name).includes(plain(companyName(company)));
// ---- Copiar conversa. A marca guarda até onde foi copiado, sem guardar nenhum texto: a hora, os códigos das últimas mensagens e o dia.
// A folga de 10 minutos cobre mensagem que chega fora de ordem; os códigos evitam repetir o que já foi.
const CHAT_GAP=600000,sentAt=m=>new Date(m.createdAt).getTime()||0,two=n=>String(n).padStart(2,'0');
const dayOf=t=>{const d=new Date(t);return two(d.getDate())+'/'+two(d.getMonth()+1)+'/'+d.getFullYear();};
const codesOf=m=>[m.id,m.idFront].filter(Boolean).map(String);
// Anotação interna, aviso do sistema e mensagem apagada não são da conversa com o cliente.
const isTalk=m=>!m.isDeleted&&!['notes','callNotes','transfer','reactionMessage','reaction'].includes(m.mediaType)&&!String(m.messageId||'').startsWith('sched_notice');
const lastDay=list=>new Date(Math.max(...list.map(sentAt))).setHours(0,0,0,0);
// Sem marca, vale o último dia da conversa.
function chatNew(list,mark){
 const talk=list.filter(isTalk).sort((a,b)=>sentAt(a)-sentAt(b));if(!talk.length)return [];
 const from=mark?mark.from:lastDay(talk),known=new Set(mark?.ids);
 return talk.filter(m=>sentAt(m)>=from&&!codesOf(m).some(c=>known.has(c)));
}
function chatMark(copied,base){
 const last=Math.max(...copied.map(sentAt));
 return {from:Math.max(base?.from||0,last-CHAT_GAP),ids:[...base?.ids||[],...copied.flatMap(codesOf)].slice(-200),day:dayOf(last),before:base?{from:base.from,ids:base.ids,day:base.day,first:base.first}:{from:lastDay(copied),ids:[],first:true}};
}
const MEDIA=[[/audio/i,'áudio'],[/image|^media$/i,'foto'],[/video/i,'vídeo'],[/sticker/i,'figurinha'],[/location/i,'localização'],[/contact|vcard/i,'contato']];
// O Z-PRO põe o nome do atendente em negrito na primeira linha e um espaço antes do texto. É por isso que dá para separar a assinatura
// de um título em negrito escrito pela pessoa: ou o nome é conhecido, ou tem dois pontos e o espaço que o site coloca.
const EDGE=/^[\s\u200b-\u200f\u2060\ufeff]+|[\s\u200b-\u200f\u2060\ufeff]+$/g,trimAll=t=>String(t??'').replace(EDGE,'');
function signed(m,agent=''){
 const body=trimAll(m.body),s=m.fromMe&&/^\*([^*\n]{1,60}?)(:?)\*(:?)[ \t]*\n+([^]*)$/.exec(body);if(!s)return {name:'',body};
 const known=[m.user?.name,agent].some(n=>n&&plain(n)===plain(s[1])),site=(s[2]||s[3])&&/^[\s\u200b-\u200f\u2060\ufeff]/.test(s[4]);
 return known||site?{name:tidy(s[1]),body:trimAll(s[4])}:{name:'',body};
}
function chatBody(m,agent){
 const {body}=signed(m,agent),type=m.mediaType||'chat';
 if(['chat','conversation','extendedTextMessage'].includes(type))return /^[[{]\s*[{"]/.test(body)?'(mensagem com botões)':body;
 if(type==='transcription')return body&&'(transcrição do áudio) '+body;
 // Sem legenda, o texto é o nome do arquivo ou só "Áudio", "Imagem".
 const isName=/^\S*\.\w{2,5}$/.test(body)||/^[^\p{L}\d]*(áudio|audio|imagem|image|foto|vídeo|video|figurinha|sticker|documento|document|localização|contato)$/iu.test(body)||body===m.fileName||/^https?:\S+$/.test(body),kind=MEDIA.find(([re])=>re.test(type))?.[1];
 if(kind)return '('+kind+')'+(body&&!isName&&!/^[[{]|^BEGIN:/.test(body)?' '+body:'');
 if(m.mediaUrl){const name=m.fileName||(/\.\w{2,5}$/.test(body)?body:'');return '(arquivo'+(name?': '+name:'')+')'+(body&&!isName&&body!==name?' '+body:'');}
 return /^[[{]\s*[{"]/.test(body)?'(mensagem com botões)':body;
}
// O nome do cliente só vai na primeira cópia, e a data só quando muda. Mensagens seguidas da mesma pessoa viram um bloco.
function chatText(list,{title='',day='',agent=''}={}){
 const out=title?['Conversa no WhatsApp\n'+title]:[];let who='',last=0;
 for(const m of list){
  const body=chatBody(m,agent);if(!body)continue;
  const at=sentAt(m),name=m.fromMe?(signed(m,agent).name||tidy(m.user?.name)||tidy(agent)).split(' ')[0]||'Atendente':m.groupName||'Cliente';
  if(dayOf(at)!==day){day=dayOf(at);out.push(day);who='';}
  if(name===who&&at-last<CHAT_GAP)out[out.length-1]+='\n'+body;
  else{const d=new Date(at);out.push('['+two(d.getHours())+':'+two(d.getMinutes())+'] '+name+': '+body);}
  who=name;last=at;
 }
 return out.join('\n\n');
}
// </pure>

// ---- Registro do teste, só neste navegador, até a pessoa baixar. Não guarda telefone, e-mail, CNPJ, nem nome por extenso.
const LOG_MAX=400;let entries=GM_getValue('registro',[]);if(!Array.isArray(entries))entries=[];
const version=typeof GM_info==='object'&&GM_info?.script?.version||'';
function log(event,data={}){entries.push({quando:new Date().toISOString(),versao:version,evento:event,...data});entries=entries.slice(-LOG_MAX);GM_setValue('registro',entries);}
const since=t=>Math.round(performance.now()-t);
const route=path=>path.replace(/([?&](?:q|search)=)[^&]*/,'$1#').replace(/\d+/g,'#').replace('kanban#','kanban360');
function exportLog(){
 const time={};for(const e of entries)if(e.evento==='pedido'){const k=e.site+' '+e.metodo+' '+e.caminho,t=time[k]??={vezes:0,falhas:0,soma:0,maior:0};t.vezes++;t.soma+=e.ms;t.maior=Math.max(t.maior,e.ms);if(!(e.status>=200&&e.status<300))t.falhas++;}
 for(const t of Object.values(time)){t.media=Math.round(t.soma/t.vezes);delete t.soma;}
 const url=URL.createObjectURL(new Blob([JSON.stringify({script:'SPHubs - Contatos no Z-PRO',versao:version,baixadoEm:new Date().toISOString(),navegador:navigator.userAgent,janela:[innerWidth,innerHeight],tempos:time,registro:entries},null,1)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='sphubs-zpro-registro-'+new Date().toISOString().slice(0,16).replace(/[T:]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
// ---- Z-PRO: usa a sessão de quem está logado, do mesmo jeito que a própria página.
async function zpro(path,body,method=body?'POST':'GET'){
 let token='';try{token=JSON.parse(localStorage.getItem('token')||'""');}catch{}
 if(!token)throw Error('Entre no Z-PRO e recarregue a página.');
 let r;const at=performance.now(),done=status=>log('pedido',{site:'zpro',metodo:method,caminho:route(path),status,ms:since(at)});
 try{r=await fetch(API+path,{method,cache:'no-store',signal:AbortSignal.timeout(20000),body:body&&JSON.stringify(body),
  headers:{Authorization:'Bearer '+token,'X-Requested-With':'XMLHttpRequest',...(body?{'Content-Type':'application/json'}:{})}});}
 catch{done(0);throw Error('O Z-PRO não respondeu. Tente de novo.');}
 done(r.status);
 if(r.status===401||r.status===403)throw Error('O Z-PRO recusou o acesso. Recarregue a página e tente de novo.');
 if(!r.ok)throw Object.assign(Error('O Z-PRO devolveu um erro ('+r.status+').'),{status:r.status,data:await r.json().catch(()=>null)});
 return r.json().catch(()=>null);
}
// A memória da tela do Z-PRO: a lista, a conversa aberta e as mensagens já carregadas. Procurar é caro, então fica guardada depois de achada.
let foundStore=null;
function pageStore(){
 if(foundStore)return foundStore;
 let need;unsafeWindow.webpackChunk_N_E.push([[Symbol()],{},r=>{need=r;}]);
 const id=Object.keys(need.m).find(i=>{const t=String(need.m[i]);return t.includes('updateTicket:')&&t.includes('signalTicketListRefresh:');});
 return foundStore=Object.values(need(id)).find(x=>typeof x?.getState?.()?.updateTicket==='function');
}
// O Z-PRO não avisa a própria tela quando o nome muda. Aqui o nome já conferido entra na lista e no topo da conversa, pela função que a página usa.
// Só mexe no que está na tela. Se o site mudar por dentro, devolve false e o painel pede o F5.
function showName(contactId,name){
 try{
  const store=pageStore(),mine=t=>t?.contactId===contactId;
  const s=store.getState(),tickets=new Map([...s.tickets,s.currentTicket].filter(mine).map(t=>[t.id,t]));
  for(const t of tickets.values())s.updateTicket({id:t.id,name,contact:{...t.contact,name}});
  const now=store.getState();return tickets.size>0&&[...now.tickets,now.currentTicket].filter(mine).every(t=>t.contact.name===name);
 }catch{return false;}
}
// ---- CRM
function crm(path,form){
 const at=performance.now(),done=status=>log('pedido',{site:'crm',metodo:form?'POST':'GET',caminho:route(path),status,ms:since(at)});
 return new Promise((ok,no)=>GM_xmlhttpRequest({
  method:form?'POST':'GET',url:CRM+path,data:form&&String(form),timeout:25000,
  headers:{'X-Requested-With':'XMLHttpRequest',...(form?{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}:{})},
  onload:r=>{
   done(r.status);
   if([401,403,419].includes(r.status)||/\/authentication/.test(r.finalUrl||''))return no(Object.assign(Error('Entre no CRM neste navegador e tente de novo.'),{login:true}));
   if(r.status<200||r.status>299)return no(Error('O CRM devolveu um erro ('+r.status+').'));
   ok(r.responseText);
  },
  onerror:()=>{done(0);no(Error('Não consegui falar com o CRM.'));},ontimeout:()=>{done(0);no(Error('O CRM demorou para responder. Tente de novo.'));},
 }));
}
const asJSON=t=>{try{return JSON.parse(t);}catch{throw Error('Entre no CRM neste navegador e tente de novo.');}};
const html=t=>new DOMParser().parseFromString(t,'text/html').body;
// As listas do CRM pedem o código de segurança da sessão. Esta é a consulta mais leve que o devolve.
let csrf=null,asking=null;
const getCsrf=()=>csrf?Promise.resolve(csrf):asking??=(async()=>{
 const c=asJSON(await crm('crm_kanban360/kanban/cards-status')).csrf;if(!c?.hash)throw Error('Entre no CRM neste navegador e tente de novo.');return csrf=c;
})().finally(()=>{asking=null;});
async function crmTable(path,search,columns){
 const send=async()=>{
  const {token_name,name,hash}=await getCsrf();
  const f=new URLSearchParams({draw:1,start:0,length:200,'search[value]':search,'search[regex]':'false','order[0][column]':0,'order[0][dir]':'asc'});
  for(let i=0;i<columns;i++){f.set(`columns[${i}][data]`,i);f.set(`columns[${i}][searchable]`,'true');f.set(`columns[${i}][orderable]`,'true');f.set(`columns[${i}][search][value]`,'');}
  f.set(token_name||name,hash);
  return asJSON(await crm(path,f)).aaData;
 };
 let rows;
 try{rows=await send();}catch(e){if(!e.login||!csrf)throw e;csrf=null;rows=await send();}
 if(!Array.isArray(rows))throw Error('O CRM respondeu num formato diferente do esperado.');
 return rows;
}
// Contatos de empresas com este telefone.
async function contactsByPhone(number){
 for(const q of phoneSearches(number)){
  const found=(await crmTable('clients/all_contacts',q,12)).map(r=>{
   // A mesma célula traz o nome no primeiro link e, embaixo, os links "Editar | DELETE".
  const a=html(r[0]),ids=/contact\((\d+),\s*(\d+)\)/.exec(a.innerHTML)||[];
   return {client:ids[1],contact:ids[2],name:tidy((a.querySelector('a')?.textContent||'')+' '+html(r[1]).textContent),email:tidy(html(r[2]).textContent),company:tidy(html(r[3]).textContent),phone:tidy(html(r[4]).textContent),active:/checked/.test(r[7])};
  }).filter(c=>c.client&&samePhone(c.phone,number));
  if(found.length)return found;
 }
 return [];
}
async function searchCompanies(text){
 return (await crmTable('clients/table',text,15)).map(r=>{const a=html(r[2]).querySelector('a[href*="clients/client/"]');return {client:/client\/(\d+)/.exec(a?.getAttribute('href')||'')?.[1],company:tidy(a?.textContent)};}).filter(c=>c.client&&c.company);
}
// CNPJ do cadastro da empresa. A página é lida como texto: nada dela é executado. {text:''} = o CRM não tem um CNPJ válido.
const docs=new Map();
async function clientDoc(client){
 if(docs.has(client))return docs.get(client);
 const at=performance.now(),vat=html(await crm('clients/client/'+client)).querySelector('input[name="vat"]');
 if(!vat)throw Error('Não achei o CNPJ na ficha da empresa.');
 const raw=vat.getAttribute('value')||'',doc={text:formatDoc(raw),invalid:!!bareDoc(raw)&&!formatDoc(raw)};
 log('cnpj',{empresa:client,preenchido:!!bareDoc(raw),caracteres:bareDoc(raw).length,valido:!!doc.text,ms:since(at)});docs.set(client,doc);return doc;
}
// Cards com este telefone, abertos ou não. Serve para o lead que ainda não virou cliente. Esta lista do CRM só traz os cards de quem está logado.
async function cardsByPhone(number){
 const k=phoneKey(number);if(!k)return {cards:[],funnels:new Map()};
 const page=html(await crm('crm_kanban360/opportunities?per_page=75&q='+k.n));
 // O filtro da mesma página diz o número de cada funil, que o endereço do Kanban pede.
 const funnels=new Map([...page.querySelectorAll('select[name="pipeline_id"] option')].map(o=>[tidy(o.textContent),o.value]));
 const cards=[...page.querySelectorAll('table tbody tr')].map(tr=>{
  const a=tr.querySelector('a[href*="opportunities/detail/"]'),t=i=>tidy(tr.children[i]?.textContent);
  return {id:/detail\/(\d+)/.exec(a?.getAttribute('href')||'')?.[1],title:t(0),funnel:t(1),funnelId:funnels.get(t(1))||'',stage:t(2),status:t(3),owner:t(4)};
 }).filter(c=>c.id);
 return {cards,funnels};
}
// Cards abertos da empresa, de todos os responsáveis: só o Kanban traz os dos outros, e ele acha pelo nome da empresa, não pelo telefone.
async function cardsOfCompany(client,company,funnels,known){
 const out=[],names=[...funnels].filter(([name,id])=>id&&!/old/i.test(name));if(!names.length)throw Error('O CRM não disse quais são os funis.');
 for(const [funnel,funnelId] of names){
  const stages=asJSON(await crm('crm_kanban360/kanban/data?'+new URLSearchParams({pipeline_id:funnelId,limit:100,search:tidy(company)}))).data?.board?.stages;
  if(!Array.isArray(stages))throw Error('O CRM respondeu num formato diferente do esperado.');
  for(const s of stages)for(const c of s.cards||[]){
   const same=c.renewal_block?.client_id?String(c.renewal_block.client_id)===client:plain(c.company_display_name)===plain(company);
   if(same&&!known.has(String(c.id)))out.push({id:String(c.id),title:tidy(c.title),funnel,funnelId,stage:tidy(s.stage?.name),status:c.status==='open'?'Aberto':'',ownerId:String(c.owner_id||'')});
  }
 }
 for(const c of out)c.owner=c.ownerId?await ownerName(c.ownerId,c.id):'Sem responsável';
 return out;
}
// O Kanban só manda o número do responsável. O nome vem do card, uma vez, e fica guardado.
async function ownerName(id,card){
 let name=GM_getValue('responsavel-'+id,'');
 if(!name)try{name=tidy(asJSON(await crm('crm_kanban360/opportunity_center/bootstrap/'+card)).data?.opportunity?.owner_name);if(name)GM_setValue('responsavel-'+id,name);}catch{}
 return name||'outro responsável';
}

const pause=ms=>new Promise(r=>setTimeout(r,ms));
let answers=[],openedId='';
GM_addValueChangeListener('card-janela',(k,old,v,remote)=>{if(remote&&v)answers.push(v);});
GM_addValueChangeListener('card-aberto',(k,old,v,remote)=>{if(remote&&v)openedId=v.id;});
async function openCard(card){
 if(S.opened?.busy)return;// Clique duplo não abre duas abas.
 const run=seq,id=newId(),at=performance.now(),say=(text,busy=false)=>{if(run===seq)set({opened:{card:card.id,text,busy}});};
 answers=[];say('Abrindo…',true);GM_setValue('card-procura',{id});await pause(400);
 const windows=answers.filter(a=>a.id===id).sort((a,b)=>b.used-a.used);
 if(windows[0]){GM_setValue('card-abre',{id,window:windows[0].window,card:card.id,funnel:card.funnelId});for(let i=0;i<20&&openedId!==id;i++)await pause(100);}
 const there=openedId===id;if(!there)GM_openInTab(cardUrl(card.id,card.funnelId),NEW_TAB);
 log('abrirCard',{card:card.id,paginasDoCrm:windows.length,naJanelaDoCrm:there,ms:since(at)});
 say(there?'Abri na janela do CRM.':windows.length?'A janela do CRM não respondeu. Abri nesta janela.':'O CRM não estava aberto. Abri nesta janela.');
}

// ---- Qual conversa está aberta: o clique na lista, o endereço da página ou as mensagens que a própria página acabou de pedir.
let openTicket=0,openAt=0;
function sawTicket(idText,at){const n=Number(idText);if(!n||at<openAt)return;openAt=at;if(n!==openTicket){openTicket=n;if(on())load();}}
new PerformanceObserver(l=>{for(const e of l.getEntries()){const m=e.name.startsWith(API+'/messages/')&&/^\/messages\/(\d+)$/.exec(new URL(e.name).pathname);if(m)sawTicket(m[1],e.startTime);}}).observe({type:'resource',buffered:true});
document.addEventListener('click',e=>{const m=/#(\d{4,8})\b/.exec(e.target.closest?.('[role="button"]')?.innerText||'');if(m)sawTicket(m[1],performance.now());},true);

// ---- Painel
const host=document.createElement('div');host.id='sphubs-zpro-contatos';
const root=host.attachShadow({mode:'closed'});
// As cores vêm do tema do próprio Z-PRO, então acompanham o modo escuro e o claro. O valor depois da vírgula só vale se o site tirar a variável.
const TEMA=`:host{all:initial;--bg:hsl(var(--card,240 6% 7%));--fg:hsl(var(--foreground,0 0% 98%));--dim:hsl(var(--muted-foreground,240 5% 65%));--soft:hsl(var(--secondary,240 4% 16%));--line:hsl(var(--border,240 4% 16%));--main:hsl(var(--primary,0 0% 98%));--on-main:hsl(var(--primary-foreground,240 6% 10%));--focus:hsl(var(--ring,240 5% 84%));--good:var(--success,142 76% 36%);--warn:var(--warning,38 92% 50%)}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}`;
const style=document.createElement('style');style.textContent=TEMA+`
*{box-sizing:border-box}
.p{position:fixed;top:0;right:0;bottom:0;width:360px;background:var(--bg);color:var(--fg);font:15px/1.45 Inter,system-ui,sans-serif;display:flex;flex-direction:column;z-index:2147483000;border-left:1px solid var(--line)}
.p.away{top:auto;left:auto;bottom:96px;right:12px;width:auto;border-radius:12px;overflow:hidden}
header{border-bottom:1px solid var(--line);padding-left:18px;display:flex;align-items:center;flex:none}header strong{flex:1}
main{padding:16px 18px 24px;overflow:auto;display:flex;flex-direction:column;gap:14px}
button,a.b{font:inherit;font-weight:700;border:0;border-radius:12px;min-height:46px;padding:0 14px;cursor:pointer;background:var(--soft);color:var(--fg);text-align:center;text-decoration:none;display:grid;place-items:center}
header button{background:none}.go{background:var(--main);color:var(--on-main);min-height:50px}button:disabled{background:var(--soft);color:var(--dim);cursor:default}
button.pick{display:block;text-align:left;padding:10px 14px;background:none;border:1px solid var(--dim);width:100%}
.box{border-radius:14px;padding:14px 16px;background:var(--soft)}.box.ok{background:hsl(var(--good)/.16);box-shadow:inset 3px 0 hsl(var(--good))}.box.warn{background:hsl(var(--warn)/.14);box-shadow:inset 3px 0 hsl(var(--warn))}.box strong{display:block;font-size:18px;line-height:1.3}
table{color:inherit;width:100%;border-collapse:collapse;table-layout:fixed}th,td{text-align:left;vertical-align:top;padding:8px 8px 8px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}th{font-weight:400;color:var(--dim)}td{font-weight:600}th:first-child{width:78px}
label{display:block;font-weight:600}input{font:inherit;width:100%;min-height:46px;margin-top:4px;padding:0 12px;border:1px solid var(--dim);border-radius:12px;background:none;color:var(--fg)}
a.card{display:block;color:var(--fg);font-weight:700;text-underline-offset:3px;padding:4px 0}
small{font-size:14px;color:var(--dim)}h2{font-size:16px;margin:6px 0 0}p{margin:0}`;
const box=document.createElement('section');box.className='p';box.setAttribute('aria-label','Contato no CRM');root.append(style,box);
function el(tag,props={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(props))if(k in e&&typeof v!=='string'||k==='className'||k==='textContent'||k==='value')e[k]=v;else e.setAttribute(k,v);e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e;}
const btn=(text,onclick,className='')=>el('button',{type:'button',textContent:text,onclick,className});
const note=(kind,title,text)=>el('div',{className:'box '+kind,role:'status'},el('strong',{},title),text);

let S={view:'empty'},seq=0,folded=GM_getValue('recolhido',false);
const on=()=>location.pathname.startsWith('/atendimento')&&!folded;
function set(next){S={...S,...next};draw();}
// Lê o contato da conversa aberta e procura o telefone no CRM.
async function load(){
 const run=++seq,ticket=openTicket,at=performance.now();
 if(!ticket)return set({view:'empty'});
 S={view:'loading'};draw();
 try{
  const t=await zpro('/tickets/'+ticket);if(run!==seq)return;
  if(t?.isGroup)return set({view:'group'});
  if(!t?.contactId)throw Error('O Z-PRO não informou o contato desta conversa.');
  getCsrf().catch(()=>{});// Adianta o código do CRM enquanto o Z-PRO responde. Se falhar, a busca abaixo pede de novo e avisa.
  const c=await zpro('/contacts/'+t.contactId);if(run!==seq)return;
  if(!c?.id||!phoneKey(c.number))return set({view:'nophone',contact:c});
  S={view:'loading',contact:c};draw();
  const found=await contactsByPhone(c.number);if(run!==seq)return;
  const clients=[...new Map(found.map(f=>[f.client,f])).values()],saved=GM_getValue('empresa-'+c.id,null);
  const known=saved&&clients.find(f=>f.client===saved.client)||(clients.length===1?clients[0]:!clients.length&&saved);
  set({view:'ready',found,clients,cards:null,cardsError:'',funnels:null,team:null,teamOf:'',teamError:''});
  log('busca',{contato:c.id,contatosNoCrm:found.length,empresas:clients.length,escolhaLembrada:!!saved,nomeZpro:mask(c.name),nomesCrm:found.map(f=>mask(f.name)).slice(0,5),zproTem:{empresa:!!c.businessName,cnpj:!!c.cpf,email:!!c.email},ms:since(at)});
  if(known)choose(known,false);
  const got=await cardsByPhone(c.number).catch(e=>e),cards=got instanceof Error?got:got.cards;if(run!==seq)return;
  log('cards',{contato:c.id,achados:cards instanceof Error?null:cards.length,erro:cards.message,msDesdeAbrir:since(at)});
  set(cards instanceof Error?{cardsError:cards.message}:{cards,funnels:got.funnels});readTeam();
 }catch(e){log('erro',{onde:'busca',texto:e.message,ms:since(at)});if(run===seq)set({view:'error',error:e.message});}
}
function choose(c,remember=true){
 const crmName=S.found.find(f=>f.client===c.client)?.name||'',now=S.contact.name,rest=tidy(now.split('|').slice(1).join(' '));
 if(remember)GM_setValue('empresa-'+S.contact.id,{client:c.client,company:c.company});
 // Se o nome já traz a empresa, fica como está.
 set({company:c,person:personName(now,c.company,crmName),label:rest&&hasCompany(rest,c.company)?rest:companyName(c.company),result:null,options:null,changing:false,copied:false,doc:null,docError:''});
 const run=seq,mine=()=>run===seq&&S.company===c;
 clientDoc(c.client).then(doc=>{if(mine())set({doc});},e=>{log('erro',{onde:'cnpj',empresa:c.client,texto:e.message});if(mine())set({docError:e.message});});
 readTeam();
}
// Depois dos seus cards, os da empresa que estão com outras pessoas. Uma vez por empresa.
async function readTeam(){
 const run=seq,c=S.company,at=performance.now();if(!c||!S.funnels||S.teamOf===c.client)return;
 const mine=()=>run===seq&&S.company?.client===c.client;set({team:null,teamOf:c.client,teamError:''});
 try{
  const team=await cardsOfCompany(c.client,c.company,S.funnels,new Set(S.cards.map(x=>x.id)));
  log('cardsDaEmpresa',{empresa:c.client,achados:team.length,ms:since(at)});if(mine())set({team});
 }catch(e){log('erro',{onde:'cardsDaEmpresa',texto:e.message,ms:since(at)});if(mine())set({teamError:e.message});}
}
const FIELDS={name:'Nome',businessName:'Empresa',cpf:'CNPJ'};
// O que o contato deve ter. Sem CNPJ válido no CRM, o do Z-PRO fica como está.
const wanted=()=>({name:joinName(S.person,S.label),businessName:tidy(S.company.company),...(S.doc?.text?{cpf:S.doc.text}:{})});
// Campos que o próprio Z-PRO atualiza sozinho e não dizem nada sobre a gravação.
const OWN=/^(updatedAt|profilePicUrl|pushname|isWAContact|lid|aiSummary.*)$/;
const flat=v=>Array.isArray(v)?JSON.stringify(v.map(x=>JSON.stringify(x)).sort()):JSON.stringify(v??'');
// Grava só o que muda e só diz que gravou depois de reler. Se alguém mudou o contato nesse meio tempo, não grava.
async function save(target,undoing){
 const run=seq,was=S.contact,at=performance.now(),fields=changesOf(was,target),before=Object.fromEntries(fields.map(k=>[k,was[k]??'']));set({saving:true,result:null});
 const info={contato:was.id,empresa:S.company?.client,desfazer:!!undoing,campos:fields};
 try{
  const now=await zpro('/contacts/'+was.id);
  if(!now||now.number!==was.number||Object.keys(FIELDS).some(k=>!sameField(k,now[k],was[k])))throw Error('O contato mudou enquanto você via. Nada foi gravado. Abra a conversa de novo.');
  let failed='';const sent=performance.now(),onlyName=fields.length===1&&fields[0]==='name';
  // O mesmo pedido do formulário "Editar Contato", só com o que muda. O que não vai no pedido o Z-PRO não mexe, e isso é conferido abaixo.
  await (onlyName?zpro('/contactsUpdateName/'+was.id,{name:target.name}):zpro('/contacts/'+was.id,{number:now.number,name:target.name??now.name,...Object.fromEntries(fields.map(k=>[k,target[k]]))},'PUT')).catch(e=>{failed=e.message;});
  info.msGravar=since(sent);
  const after=await zpro('/contacts/'+was.id).catch(()=>null);
  if(!after)throw Error('Não deu para confirmar se gravou. Confira o contato no Z-PRO.');
  const saved=fields.filter(k=>sameField(k,after[k],target[k])),lost=fields.filter(k=>!saved.includes(k));
  const others=[...new Set([...Object.keys(now),...Object.keys(after)])].filter(k=>!fields.includes(k)&&!OWN.test(k)&&flat(now[k])!==flat(after[k]));
  const shown=!saved.includes('name')||showName(was.id,target.name);
  log('gravacao',{...info,gravados:saved,naoGravados:lost,outrosCamposQueMudaram:others,nomeEnviado:mask(target.name),nomeLido:mask(after.name),apareceuNaTela:shown,erro:failed||undefined,ms:since(at)});
  if(run!==seq)return;
  set({saving:false,contact:after,result:{ok:!lost.length,undone:undoing,shown,saved,lost,others,text:failed,before:undoing||!saved.length?null:Object.fromEntries(saved.map(k=>[k,before[k]]))}});
 }catch(e){log('gravacao',{...info,gravados:[],erro:e.message,ms:since(at)});if(run===seq)set({saving:false,result:{ok:false,lost:fields,saved:[],others:[],text:e.message}});}
}
async function findCompany(text){
 const run=seq;set({searching:true,options:null,searchError:'',searchText:text});
 try{const options=await searchCompanies(text);if(run===seq)set({searching:false,options});}
 catch(e){if(run===seq)set({searching:false,searchError:e.message});}
}
function searchForm(){
 const input=el('input',{type:'search',value:S.searchText||'',placeholder:'Nome da empresa',oninput:()=>{S.searchText=input.value;}});
 return el('form',{onsubmit:e=>{e.preventDefault();const t=tidy(input.value);if(t.length>2)findCompany(t);}},el('label',{},'Procurar a empresa no CRM',input),
  el('button',{type:'submit',disabled:!!S.searching,style:'width:100%;margin-top:8px'},S.searching?'Procurando…':'Procurar'),
  S.searchError&&el('p',{role:'alert'},S.searchError),
  S.options&&el('div',{style:'display:grid;gap:8px;margin-top:8px'},S.options.length?S.options.slice(0,8).map(c=>el('button',{type:'button',className:'pick',onclick:()=>choose(c)},c.company)):'Nenhuma empresa com esse nome.',
   S.options.length>8&&el('small',{},'Mostrando 8 de '+S.options.length+'. Escreva mais do nome.')));
}
function readyView(){
 const c=S.contact,k=S.company,out=[];
 if(!k){
  out.push(S.changing?note('ok','Escolha a empresa',c.name+', '+c.number):S.clients.length?note('warn','Este telefone está em '+S.clients.length+' empresas','Escolha com qual você está falando.'):note('warn','Este telefone não está em nenhuma empresa do CRM',c.name+', '+c.number));
  out.push(...S.clients.map(x=>el('button',{type:'button',className:'pick',onclick:()=>choose(x)},x.company,el('br'),el('small',{},x.name))));
  if(!S.clients.length||S.changing)out.push(searchForm());
  return [...out,...cardsView()];
 }
 const inCrm=S.found.filter(f=>f.client===k.client),p=inCrm[0],r=S.result,names=l=>l.map(f=>FIELDS[f]).join(', ');
 const reading=!S.doc&&!S.docError,lacks=[!hasCompany(c.name,k.company)&&'empresa no nome',!sameField('businessName',c.businessName,tidy(k.company))&&'campo Empresa',S.doc?.text&&!sameField('cpf',c.cpf,S.doc.text)&&'CNPJ'].filter(Boolean);
 if(r){
  if(r.ok)out.push(note('ok',r.undone?'Voltou como estava':'Contato atualizado no Z-PRO',names(r.saved)+(r.shown?'.':'. Aperte F5 para ver o nome novo na lista.')));
  else out.push(note('warn',r.saved.length?'Gravei só uma parte':'Não gravei',(r.saved.length?'Gravado: '+names(r.saved)+'. Faltou: '+names(r.lost)+'. ':'')+(r.text||'O Z-PRO não aceitou a mudança.')));
  if(r.others.length)out.push(note('warn','Outros campos também mudaram','Confira o contato no Z-PRO: '+r.others.join(', ')+'.'));
  if(r.before)out.push(btn('Desfazer',()=>save(r.before,true)));
 }else if(reading)out.push(el('p',{role:'status'},'Lendo o CNPJ no CRM…'));
 else out.push(!lacks.length&&inCrm.length?note('ok','Os dois cadastros batem',''):note('warn','Falta acertar o cadastro',[lacks.length&&'Falta no Z-PRO: '+lacks.join(', ')+'.',!inCrm.length&&'Este telefone ainda não está nesta empresa no CRM.'].filter(Boolean).join(' ')));
 const doc=t=>t&&t.includes('/')?[t.split('/')[0]+'/',el('wbr'),t.split('/')[1]]:t;
 const line=(h,a,b)=>el('tr',{},el('th',{scope:'row'},h),el('td',{},a||'Não consta'),el('td',{},b||'Não consta'));
 out.push(el('table',{},el('tr',{},el('th'),el('th',{scope:'col'},'No Z-PRO'),el('th',{scope:'col'},'No CRM')),
  line('Nome',c.name,p?.name&&p.name+(p.active?'':' (inativo)')),line('Empresa',c.businessName,k.company),line('CNPJ',doc(c.cpf),S.docError?'Não consegui ler':reading?'Lendo…':S.doc.invalid?'Inválido no CRM':doc(S.doc.text)),line('E-mail',c.email,p?.email)));
 if(S.docError)out.push(btn('Tentar ler o CNPJ de novo',()=>choose(k,false)));
 const person=el('input',{value:S.person}),label=el('input',{value:S.label}),show=el('div',{style:'display:grid;gap:4px'}),go=btn('',()=>save(wanted()),'go');
 const fresh=()=>{
  S.person=person.value;S.label=label.value;const t=wanted(),diff=changesOf(c,t);
  show.replaceChildren(el('p',{},'Vai ficar: '+t.name),...diff.filter(f=>f!=='name').map(f=>el('p',{},FIELDS[f]+': '+(c[f]?c[f]+' → ':'')+t[f])));
  go.textContent=S.saving?'Gravando…':reading?'Lendo o CNPJ…':diff.length?'Atualizar no Z-PRO':'O contato já está assim';go.disabled=!!S.saving||reading||!tidy(S.person)||!tidy(S.label)||!diff.length;
 };
 person.oninput=label.oninput=fresh;fresh();
 out.push(el('label',{},'Pessoa',person),el('label',{},'Empresa no nome',label),show,go,el('small',{},'A mudança vale para todos que usam o Z-PRO.'));
 if(!inCrm.length)out.push(el('h2',{},'No CRM'),el('p',{},'Inclua a pessoa nos contatos da empresa. O CRM pede o e-mail.'),
  btn(S.copied?'Copiado':'Copiar nome e telefone',async()=>{try{await navigator.clipboard.writeText(tidy(S.person)+'\t'+c.number);set({copied:true});}catch{set({copied:false});}}));
 out.push(el('a',{className:'b',href:CRM+'clients/client/'+k.client+'?group=contacts',target:'_blank',rel:'noopener noreferrer'},'Abrir contatos da empresa no CRM'),
  btn('Trocar a empresa',()=>{GM_setValue('empresa-'+c.id,null);set({company:null,result:null,changing:true});}));
 return [...out,...cardsView()];
}
function cardView(x){
 return el('div',{className:'box'},
  el('a',{className:'card',href:cardUrl(x.id,x.funnelId),target:'_blank',rel:'noopener noreferrer',title:'Abrir o card no CRM',onclick:e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();openCard(x);}},x.title||'Card '+x.id),
  [x.funnel,x.stage,x.status,x.owner].filter(Boolean).join(', '),S.opened?.card===x.id&&el('small',{role:'status',style:'display:block;margin-top:4px'},S.opened.text));
}
function cardsView(){
 const head=el('h2',{},'Cards deste cliente');
 if(S.cardsError)return [head,el('p',{},S.cardsError)];
 if(!S.cards)return [el('small',{},'Procurando os cards…')];
 const team=S.company&&S.teamOf===S.company.client?S.team:null,open=x=>x.status==='Aberto'?0:1,all=[...S.cards,...team||[]].sort((a,b)=>open(a)-open(b)),out=[head,...all.slice(0,5).map(cardView)];
 if(all.length>5)out.push(el('small',{},'Mostrando 5 de '+all.length+'.'));
 if(!S.company)out.push(all.length?null:el('p',{},'Nenhum no seu nome com este telefone.'),el('small',{},'Os cards dos outros responsáveis aparecem depois de escolher a empresa.'));
 else if(S.teamError)out.push(el('p',{role:'alert'},'Não consegui procurar os cards dos outros responsáveis. '+S.teamError));
 else if(!team)out.push(el('small',{role:'status'},'Procurando os cards dos outros responsáveis…'));
 else if(!all.length)out.push(el('p',{},'Não achei card aberto desta empresa, nem com outros responsáveis.'));
 return out;
}
// Abre espaço ao lado, em vez de cobrir a conversa e o botão de enviar.
function makeRoom(){document.body.style.marginRight=on()&&innerWidth>=1100?'360px':'';}
// Recolhido, o botão fica na barra do topo da conversa, antes dos ícones: a barra encurta o nome em vez de cobrir alguma coisa.
const opener=document.createElement('span');opener.id='sphubs-zpro-abrir';opener.style.cssText='flex:none;margin-right:6px';
const openerBtn=btn('Contato no CRM',()=>fold(false));openerBtn.setAttribute('aria-label','Abrir Contato no CRM');
const openerStyle=document.createElement('style');openerStyle.textContent=TEMA+'button{font:600 13px/1 Inter,system-ui,sans-serif;border:1px solid var(--line);border-radius:8px;height:32px;padding:0 12px;cursor:pointer;background:var(--soft);color:var(--fg);white-space:nowrap}button:hover{border-color:var(--dim)}';
opener.attachShadow({mode:'closed'}).append(openerStyle,openerBtn);
// A barra é o bloco que tem, de um lado, o nome com "#número" embaixo e, do outro, os ícones.
function talkIcons(){
 for(const p of document.querySelectorAll('h3 + p')){
  if(!/^#\d+/.test(p.textContent))continue;
  for(let b=p.parentElement,i=0;b&&i<5;b=b.parentElement,i++){const last=b.lastElementChild;if(last&&!last.contains(p)&&last.querySelectorAll('button').length>2)return last;}
 }
 return null;
}
let missed=0;
function placeOpener(){
 const icons=folded&&location.pathname.startsWith('/atendimento')&&talkIcons();
 if(icons){
  if(icons.firstChild!==opener)icons.prepend(opener);
  const label=icons.parentElement.clientWidth<640?'CRM':'Contato no CRM';if(openerBtn.textContent!==label)openerBtn.textContent=label;
 }else opener.remove();
 // Se o Z-PRO mudar a barra e o botão não achar lugar, ele volta para o canto em vez de sumir.
 missed=folded&&!icons&&document.querySelector('textarea')?missed+1:0;
 box.style.display=folded&&missed<4?'none':'';
}
function fold(yes){folded=yes;missed=0;GM_setValue('recolhido',folded);draw();if(!folded)load();}
function draw(){
 const here=location.pathname.startsWith('/atendimento');host.style.display=here?'':'none';
 makeRoom();placeOpener();
 box.classList.toggle('away',folded);
 const head=el('header',{},folded?null:el('strong',{},'Contato no CRM'),btn(folded?'Contato no CRM':'Recolher',()=>fold(!folded)));
 if(folded)return box.replaceChildren(head);
 const v=S.view,body=v==='ready'?readyView():v==='loading'?[el('p',{role:'status'},(S.contact?.name?S.contact.name+'. ':'')+'Procurando no CRM…')]
  :v==='error'?[note('warn','Não consegui conferir',S.error),btn('Tentar de novo',load,'go'),/Entre no CRM/.test(S.error)&&el('a',{className:'b',href:CRM,target:'_blank',rel:'noopener noreferrer'},'Abrir o CRM')]
  :v==='group'?[el('p',{},'Conversa em grupo. Abra a conversa de uma pessoa para ver o cadastro.')]
  :v==='nophone'?[el('p',{},'Este contato não tem um telefone brasileiro que dê para procurar no CRM.')]
  :[el('p',{},'Abra uma conversa para ver o cadastro no CRM.')];
 // Uma resposta que chega no meio da digitação não pode tirar o cursor do campo.
 const top=box.querySelector('main')?.scrollTop||0,at=[...box.querySelectorAll('input')].indexOf(root.activeElement),caret=root.activeElement?.selectionStart;
 box.replaceChildren(head,el('main',{},body,entries.length>0&&el('div',{style:'border-top:1px solid var(--line);padding-top:14px;display:grid;gap:8px'},btn('Baixar registro do teste (JSON)',exportLog),el('small',{},'Tempos e resultados, sem telefone, e-mail ou nome por extenso.'))));box.querySelector('main').scrollTop=top;
 const again=at>=0&&box.querySelectorAll('input')[at];if(again){again.focus();again.setSelectionRange(caret,caret);}
}
// ---- Copiar conversa: fica no topo da conversa e copia só o que ainda não foi copiado. Lê o que a tela já carregou.
const copier=document.createElement('span');copier.id='sphubs-zpro-copiar';
const copyBtn=btn('',()=>copyChat(false)),againBtn=btn('↻',()=>copyChat(true));againBtn.setAttribute('aria-label','Copiar de novo');againBtn.title='Copiar de novo a última parte';
{const look=openerStyle.cloneNode(true);look.textContent+=':host{display:inline-flex;gap:4px;flex:none;margin-right:6px}button:disabled{color:var(--dim);cursor:default}button+button{padding:0 9px;font-size:16px}';copier.attachShadow({mode:'closed'}).append(look,copyBtn,againBtn);}
let storeTries=0,copying=false,copyNote=null;
function openChat(){
 if(!foundStore){if(storeTries>=20)return null;storeTries++;try{pageStore();}catch{}if(!foundStore)return null;}
 const {currentTicket:t,messages,hasMore}=foundStore.getState();
 if(!t?.id||!Array.isArray(messages)||!messages.length)return null;
 // Na troca de conversa, por um instante a tela ainda tem as mensagens da anterior.
 if(!t.isGroup&&messages.some(m=>!m.fromMe&&m.contactId&&t.contactId&&Number(m.contactId)!==Number(t.contactId)))return null;
 return {ticket:t,hasMore,key:t.contactId+'-'+t.whatsappId,list:t.isGroup?messages.map(m=>({...m,groupName:tidy(m.contact?.name)})):messages};
}
const marks=()=>{const m=GM_getValue('copiado',{});return m&&typeof m==='object'?m:{};};
let seenList=null,seenKey='',seenMark='',fresh=0;
function placeCopier(){
 const chat=location.pathname.startsWith('/atendimento')&&openChat(),icons=chat&&talkIcons();
 if(!icons){copier.remove();return;}
 if(copier.parentElement!==icons)icons.prepend(copier);
 const mark=marks()[chat.key],stamp=mark?mark.from+'/'+mark.ids.length+'/'+mark.ids.at(-1):'',messages=foundStore.getState().messages;
 if(seenList!==messages||seenKey!==chat.key||seenMark!==stamp){seenList=messages;seenKey=chat.key;seenMark=stamp;fresh=chatNew(chat.list,mark).filter(chatBody).length;}
 if(copyNote&&(copyNote.key!==chat.key||Date.now()>copyNote.until))copyNote=null;
 const small=icons.parentElement.clientWidth<760,label=copying?'Copiando…':copyNote?copyNote.text:!mark?(small?'Copiar':'Copiar conversa'):!fresh?'Nada novo':(small?'':'Copiar ')+fresh+(fresh>1?' novas':' nova');
 if(copyBtn.textContent!==label)copyBtn.textContent=label;
 copyBtn.disabled=copying||!!mark&&!fresh;againBtn.style.display=mark?'':'none';againBtn.disabled=copying;
}
async function copyChat(again){
 const chat=openChat();if(!chat||copying)return;copying=true;hideAlert();placeCopier();
 const at=performance.now(),all=marks(),mark=all[chat.key],base=again?mark?.before:mark;let pages=0;
 try{
  let list=chat.list,more=chat.hasMore;const talk=list.filter(isTalk),from=base?base.from:talk.length?lastDay(talk):0,ids=new Set(list.map(m=>String(m.id)));
  // Se o que falta copiar começa antes do que a tela carregou, busca o resto, com o mesmo pedido de quando a pessoa rola para cima.
  for(let page=2;more&&Math.min(...list.map(sentAt))>=from;page++){
   if(page>15)throw Error('Há mensagens demais para copiar de uma vez.');
   const r=await zpro('/messages/'+chat.ticket.id+'?pageNumber='+page);pages++;
   if(!Array.isArray(r?.messages))throw Error('O Z-PRO respondeu num formato diferente do esperado.');
   list=[...r.messages.filter(m=>!ids.has(String(m.id))),...list];for(const m of r.messages)ids.add(String(m.id));more=r.hasMore&&r.messages.length>0;
  }
  const picked=chatNew(list,base),count=picked.filter(chatBody).length;if(!count)throw Error('Não há mensagens novas para copiar.');
  const first=!base||base.first,text=chatText(picked,{title:first?tidy(chat.ticket.contact?.name||chat.ticket.name)||'Cliente':'',day:first?'':base.day,agent:chat.ticket.user?.name||String(localStorage.getItem('username')||'').replace(/"/g,'')});
  try{await navigator.clipboard.writeText(text);}catch{throw Error('O navegador não deixou copiar. Clique na página e tente de novo.');}
  const next={...all,...marks()};delete next[chat.key];next[chat.key]=chatMark(picked,base);
  GM_setValue('copiado',Object.fromEntries(Object.entries(next).slice(-300)));
  copyNote={key:chat.key,text:'Copiado: '+count,until:Date.now()+1800};log('copiarConversa',{contato:chat.ticket.contactId,mensagens:count,caracteres:text.length,deNovo:again,paginas:pages,ms:since(at)});
 }catch(e){log('erro',{onde:'copiarConversa',texto:e.message,paginas:pages,ms:since(at)});showAlert('Não copiei. '+e.message);}
 finally{copying=false;placeCopier();}
}
// ---- Botões RNV e Comercial na tela Contatos: o mesmo pedido da janela "Iniciar atendimento" do site, já com número, fila e atendente.
// Procura pelo nome, porque o número interno muda se a conexão for refeita. O atendente é quem está logado.
const STARTS=[{label:'RNV',line:'C3R1',queue:'Renovação_Old'},{label:'Comercial',line:'C1-A',queue:'Vendas'}];
const alertHost=document.createElement('div');alertHost.id='sphubs-zpro-aviso';alertHost.style.display='none';
const alertBox=el('div',{className:'t',role:'status'}),alertStyle=document.createElement('style');
alertStyle.textContent=TEMA+'.t{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);width:min(460px,calc(100vw - 32px));box-sizing:border-box;padding:16px 18px;border-radius:14px;background:var(--bg);color:var(--fg);border:1px solid var(--line);box-shadow:0 12px 32px #0006;font:15px/1.45 Inter,system-ui,sans-serif;z-index:2147483001}.t div{display:flex;gap:8px;margin-top:12px}button{font:600 14px Inter,system-ui,sans-serif;min-height:40px;padding:0 14px;border:0;border-radius:10px;background:var(--soft);color:var(--fg);cursor:pointer}.go{background:var(--main);color:var(--on-main)}';
alertHost.attachShadow({mode:'closed'}).append(alertStyle,alertBox);document.body.append(alertHost);
const hideAlert=()=>{alertHost.style.display='none';};
function showAlert(text,ticket){alertBox.replaceChildren(text,el('div',{},ticket&&btn('Abrir essa conversa',()=>goTicket(ticket),'go'),btn('Fechar',hideAlert)));alertHost.style.display='';}
// Troca de tela pelo roteador da própria página, sem recarregar. Se ele não estiver lá, vai pelo endereço.
function goTicket(id){hideAlert();const to='/atendimento?ticketId='+digits(id);try{unsafeWindow.next.router.push(to);}catch{location.href=to;}}
// Os números e as filas levam uns 2 s para vir. São lidos quando a tela abre e de novo quando o mouse chega ao botão, para o clique não esperar.
let lists=null,reading=null;
const age=()=>lists?Date.now()-lists.at:Infinity;
const freshLists=()=>reading??=(async()=>{
 const [w,q]=await Promise.all([zpro('/whatsapp'),zpro('/queue')]);
 if(!Array.isArray(w)||!Array.isArray(q))throw Error('O Z-PRO respondeu num formato diferente do esperado.');
 return lists={at:Date.now(),lines:w.filter(x=>!x.isDeleted),queues:q};
})().finally(()=>{reading=null;});
const warmLists=()=>{if(age()>60000)freshLists().catch(()=>{});};
const readLists=async()=>age()<300000?lists:freshLists();
// O 409 diz que já existe conversa. O atendimento vem no corpo, às vezes como texto.
function existingTicket(e){
 if(e.status!==409)return null;let t=e.data?.ticket||e.data?.message||e.data?.error;
 if(typeof t==='string')try{t=JSON.parse(t);}catch{return null;}
 return t?.id?t:null;
}
let starting=false;
async function startTicket(contactId,kind,button){
 if(starting)return;starting=true;hideAlert();button.disabled=true;button.textContent='Abrindo…';
 const at=performance.now(),end=(result,extra)=>log('iniciar',{botao:kind.label,contato:contactId,resultado:result,...extra,ms:since(at)});
 try{
  const me=Number(digits(localStorage.getItem('userId')));if(!me)throw Error('Entre no Z-PRO e recarregue a página.');
  const {lines,queues}=await readLists(),line=lines.find(x=>plain(x.name).endsWith(plain(kind.line))),queue=queues.find(x=>plain(x.queue)===plain(kind.queue));
  if(!line)throw Error('Não achei o número '+kind.line+' no Z-PRO.');
  if(!queue)throw Error('Não achei a fila '+kind.queue+' no Z-PRO.');
  if(line.status!=='CONNECTED'){lists=null;throw Error('O número '+kind.line+' está desconectado no Z-PRO.');}
  let t,old=null;
  try{const made=await zpro('/tickets',{contactId,isActiveDemand:true,userId:me,channel:line.type,channelId:line.id,status:'open',queueId:queue.id});t=made?.ticket||made;}
  catch(e){
   old=t=existingTicket(e);
   if(!t){
    // Sem resposta não dá para saber se o Z-PRO iniciou: repetir sozinho poderia abrir dois.
    if(!e.status&&/não respondeu/.test(e.message))throw Object.assign(Error('O Z-PRO não respondeu. Pode ter iniciado: confira em Atendimento antes de clicar de novo.'),{whole:true});
    throw e;
   }
  }
  if(!t?.id)throw Object.assign(Error('O Z-PRO não informou a conversa. Pode ter iniciado: confira em Atendimento antes de clicar de novo.'),{whole:true});
  if(old){
   const other=old.userId!=null&&Number(old.userId)!==me,where=old.whatsappId!=null&&Number(old.whatsappId)!==Number(line.id)&&(lines.find(x=>Number(x.id)===Number(old.whatsappId))?.name||'outro número');
   if(other){end('de outra pessoa');return showAlert('Este contato já está em atendimento com '+(tidy(old.user?.name)||'outra pessoa')+(where?', no número '+where:'')+'. Não mexi na conversa.');}
   if(where){end('em outro número');return showAlert('Este contato já tem conversa no número '+where+'. Não iniciei outra pelo '+kind.line+'.',old.id);}
   // O mesmo que o site faz com uma conversa pendente: quem clicou assume, na fila escolhida.
   const change={...(old.status==='pending'?{status:'open',userId:me,queueId:queue.id}:{}),...(old.whatsappId==null?{whatsapp:line.id}:{})};
   if(Object.keys(change).length)try{await zpro('/tickets/'+old.id,change,'PUT');}catch(e){end('não assumiu',{erro:e.message});return showAlert('Este contato já tem uma conversa esperando, mas não consegui assumir. '+e.message,old.id);}
  }
  end(old?'já existia':'iniciado',{situacao:old?.status});goTicket(t.id);
 }catch(e){end('erro',{erro:e.message});showAlert(e.whole?e.message:'Não iniciei o atendimento. '+e.message);}
 finally{starting=false;button.disabled=false;button.textContent=kind.label;}
}
// Os botões ficam antes do balão de cada linha. Quem o site não deixa iniciar não tem balão, e fica sem os botões.
function placeStarts(){
 if(location.pathname!=='/contatos')return;
 for(const talk of document.querySelectorAll('table tbody td:last-child button[aria-haspopup="menu"]')){
  const cell=talk.parentElement,row=talk.closest('tr'),idOf=()=>Number(/^\/contatos\/(\d+)$/.exec(row.querySelector('a[href^="/contatos/"]')?.getAttribute('href')||'')?.[1]);
  if(cell.querySelector('.sphubs-zpro-iniciar')||!idOf())continue;
  const spot=document.createElement('span'),look=openerStyle.cloneNode(true);spot.className='sphubs-zpro-iniciar';spot.style.cssText='flex:none;margin-right:4px';
  look.textContent+=':host{display:inline-flex;gap:6px}button{height:28px;padding:0 10px}button:disabled{color:var(--dim);cursor:default}';
  spot.attachShadow({mode:'closed'}).append(look,...STARTS.map(k=>{const b=btn(k.label,()=>startTicket(idOf(),k,b));b.onpointerenter=warmLists;b.title='Iniciar pelo '+k.line+', fila '+k.queue;return b;}));
  cell.prepend(spot);if(!lists)warmLists();
 }
}
document.body.append(host);draw();placeStarts();placeCopier();if(on()&&openTicket)load();
// O Z-PRO troca de tela sem recarregar.
setInterval(()=>{placeOpener();placeStarts();placeCopier();},500);
let path=location.pathname;setInterval(()=>{if(location.pathname!==path){path=location.pathname;hideAlert();draw();}if(!host.isConnected)document.body.append(host);},1000);
addEventListener('resize',makeRoom);
})();
