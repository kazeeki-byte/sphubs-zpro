// Script dos contatos no Z-PRO, contra um Z-PRO e um CRM fictícios. Nenhum pedido sai da máquina; todos os nomes e telefones são inventados.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const code=fs.readFileSync(process.env.SPHUBS_ZPRO||path.join(__dirname,'..','sphubs-zpro.user.js'),'utf8');
const pure=new Function(/\/\/ <pure>([^]*?)\/\/ <\/pure>/.exec(code)[1]+';return {phoneKey,samePhone,phoneSearches,companyName,personName,joinName,hasCompany,formatDoc,changesOf,mask,chatNew,chatMark,chatText};')();
const linha=(cli,ct,nome,sobre,email,emp,fone,ativo=true)=>[`<img class="client-profile-image-small mright5"><a href="#" class="tw-font-medium" onclick="contact(${cli},${ct});return false;">${nome}</a><div class="row-options tw-ml-9"><a href="#" onclick="contact(${cli},${ct});return false;">Editar</a> | <a href="#" class="_delete">DELETE</a></div>`,sobre,`<a href="mailto:${email}">${email}</a>`,`<a href="https://app.crmsphubs.com.br/admin/clients/client/${cli}">${emp}</a>`,`<a href="tel:${fone}">${fone}</a>`,'','',`<input type="checkbox" ${ativo?'checked':''}>`];
const CONTATOS=[linha(10,1,'Carlos','Lima','carlos@exemplo.test','HOTEL BEIRA RIO LTDA','(00) 9 0000-1111'),linha(11,2,'Ana','Reis','ana@exemplo.test','OFICINA ROTA SUL LTDA','(00) 9 0002-222'),
 linha(12,3,'Rui','Melo','rui@exemplo.test','MERCADO MATRIZ','00900003333'),linha(13,4,'Rui','Melo','rui2@exemplo.test','MERCADO FILIAL','(00) 9 0000-3333'),linha(14,5,'Outro','DDD','x@exemplo.test','OUTRA CIDADE','(11) 9 0000-1111')];
const novo=()=>({contacts:{1:{id:1,name:'Carlos',number:'5500900001111',email:'',cpf:null,businessName:null,tags:[{id:7,tag:'VIP'}],wallets:[{id:3}],extraInfo:[{name:'Origem',value:'Site'}],updatedAt:'1'},2:{id:2,name:'Ana Reis',number:'550090002222',email:''},3:{id:3,name:'Rui',number:'5500900003333',email:''},4:{id:4,name:'Joana',number:'5500900004444',email:'joana@exemplo.test'},5:{id:5,name:'Grupo',number:'1',email:''}},
 tickets:{70001:1,70002:2,70003:3,70004:4,70005:5},posts:[],puts:[],inicios:[],listas:0,mensagens:{},paginas:[],assumidos:[],cnpj:{10:'11222333000181',11:'11.222.333/0001-81',12:'11222333000199',13:''},crm:[],juntos:0,maxJuntos:[],abas:[],quadro:[],outros:[],logged:true,token:'t1',ignora:false,slow:0});
// A memória da tela do Z-PRO, como a página a guarda: lista, conversa aberta e a função que troca um atendimento.
function loja({tickets,mensagens}){
 let st;const pinta=()=>{for(const t of st.tickets)for(const d of document.querySelectorAll('[role=button]'))if(d.innerText.includes('#'+t.id))d.firstElementChild.textContent=t.contact.name;document.querySelector('h1').textContent=st.currentTicket?.contact.name||'';};
 st={tickets,currentTicket:null,messages:[],hasMore:false,updateTicket:n=>{const f=t=>t?.id===n.id?{...t,...n}:t;st={...st,tickets:st.tickets.map(f),currentTicket:f(st.currentTicket)};pinta();}};
 window.chegou=m=>{st={...st,messages:[...st.messages.filter(x=>x.id!==m.troca),m]};};
 window.abriu=id=>{const l=mensagens[id]||[];st={...st,currentTicket:st.tickets.find(t=>t.id===id),messages:l.slice(-20),hasMore:l.length>20};pinta();if(window.semBarra)return;
  document.querySelector('#barra')?.remove();document.body.insertAdjacentHTML('beforeend',`<div id="barra" style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid;font:14px sans-serif"><div style="display:flex;min-width:0;flex:1"><div style="min-width:0"><h3 style="margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${st.currentTicket.contact.name}</h3><p style="margin:0;white-space:nowrap;overflow:hidden">#${id} · Caio</p></div></div><div style="display:flex;flex:none">${'<button style="width:32px;height:32px">i</button>'.repeat(10)}</div></div>`);};window.loja=()=>st;
 const need=()=>({l:{getState:()=>st}});need.m={1:()=>{},2:()=>({'updateTicket:':1,'signalTicketListRefresh:':1})};
 window.webpackChunk_N_E={push:c=>c[2](need)};
}
const text=s=>s.replace(/\s+/g,' ');
// A tela Contatos, com as mesmas peças da de verdade: link com o id do contato e o balão "Iniciar atendimento" na última célula.
const contatos=s=>`<body style="margin:0;background:#09090b;color:#fafafa;font:14px sans-serif"><script>localStorage.token=JSON.stringify("abc");localStorage.userId='93';window.foi=[];${s.semRota?'':"window.next={router:{push:u=>{foi.push(u);history.pushState({},'',u);}}};"}</script><div style="overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Ações</th></tr></thead><tbody>${[1,2,3].map(i=>`<tr><td><a href="/contatos/${i}">${s.contacts[i].name}</a></td><td>${s.contacts[i].number}</td><td><div style="display:flex;gap:4px">${i===3?'':'<button title="Iniciar atendimento" aria-haspopup="menu" style="width:28px;height:28px">b</button>'}<button title="Editar" style="width:28px;height:28px">e</button></div></td></tr>`).join('')}</tbody></table></div>`;
const CONEXOES=[{id:100,name:'98151-0000 Rnv',type:'baileys',status:'CONNECTED'},{id:128,name:'98187-0000 C3R1',type:'baileys',status:'CONNECTED'},{id:131,name:'98183-0000 C1-A',type:'baileys',status:'CONNECTED'}];
const FILAS=[{id:6,queue:'Vendas Curso'},{id:45,queue:'Renovação_Old'},{id:47,queue:'Vendas'}];
async function cena(browser,s,fn,{store={},width=1400,rota='atendimento'}={}){
 const ctx=await browser.newContext({acceptDownloads:true,timezoneId:'America/Sao_Paulo',viewport:{width,height:900}}),p=await ctx.newPage(),erros=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));
 await ctx.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url()),json=(b,status=200)=>r.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body:JSON.stringify(b)});
  if(u.host==='app.sphubs.com.br'&&u.pathname==='/contatos')return r.fulfill({contentType:'text/html; charset=utf-8',body:contatos(s)});
  if(u.host==='app.sphubs.com.br')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<body style="margin:0"><script>localStorage.token=JSON.stringify("abc")</script>'+'<h1></h1>'+(s.semBarra?'<textarea></textarea>':'')+Object.entries(s.tickets).map(([t,c])=>`<div role="button" onclick="window.abriu?.(${t});fetch('https://api1.sphubs.com.br/messages/${t}?pageNumber=1')"><span>${s.contacts[c].name}</span> <span>#${t}</span></div>`).join('')+(s.semLoja?'':`<script>window.semBarra=${!!s.semBarra};(${loja})(${JSON.stringify({mensagens:s.mensagens,tickets:Object.entries(s.tickets).map(([t,c])=>({id:+t,contactId:c,whatsappId:128,name:s.contacts[c].name,unreadMessages:2,contact:{...s.contacts[c]}}))})})</script>`)});
  if(u.host==='app.crmsphubs.com.br'&&q.isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<title>Kanban</title><p>CRM</p>'});
  if(u.host!=='api1.sphubs.com.br'){s.outros.push(u.href);return r.abort();}
  if(q.method()==='OPTIONS')return json({});
  const [,rota,id]=u.pathname.split('/');
  if(rota==='messages'){const n=Number(u.searchParams.get('pageNumber')),l=s.mensagens[id]||[];if(n>1){s.paginas.push(n);if(s.semPagina)return json({},500);}return json({messages:l.slice(Math.max(0,l.length-n*20),l.length-(n-1)*20||undefined),hasMore:l.length>n*20});}
  if(q.headers().authorization!=='Bearer abc')return json({},401);
  if(rota==='whatsapp'){s.listas++;if(s.lista)await new Promise(r=>setTimeout(r,s.lista));}
  if(rota==='whatsapp')return json(s.conexoes||CONEXOES);
  if(rota==='queue')return json(FILAS);
  if(rota==='tickets'&&q.method()==='POST'){s.inicios.push(q.postDataJSON());if(s.slow)await new Promise(r=>setTimeout(r,s.slow));if(s.caiu)return r.abort();return s.existe?json({error:JSON.stringify(s.existe)},409):s.erro?json({},s.erro):json({id:80001,...q.postDataJSON(),whatsappId:q.postDataJSON().channelId});}
  if(rota==='tickets'&&q.method()==='PUT'){s.assumidos.push([id,q.postDataJSON()]);return json({},s.recusa?500:200);}
  if(rota==='tickets')return json({id:+id,contactId:s.tickets[id],isGroup:id==='70005'});
  if(rota==='contacts'&&q.method()==='GET'){const c=s.contacts[id];return json(c);}
  if(rota==='contactsUpdateName'){s.posts.push([id,q.postDataJSON()]);if(!s.ignora)s.contacts[id].name=q.postDataJSON().name;return json({ok:true});}
  if(rota==='contacts'&&q.method()==='PUT'){const b=q.postDataJSON();s.puts.push([id,b]);if(s.recusa)return json({error:'ERR'},500);const c=s.contacts[id];for(const k of Object.keys(b))if(k!==s.perde)c[k]=b[k];c.updatedAt='2';if(s.mudaLid)c.lid='99@lid';if(s.apagaTags)c.tags=[];return json(c);}
  s.outros.push(q.method()+' '+u.href);return json({},404);
 });
 await p.exposeFunction('__crm',async(method,url,data)=>{
  const nome=url.replace('https://app.crmsphubs.com.br/admin/','');s.crm.push(method+' '+nome);s.voando??=new Set();s.voando.add(nome);s.maxJuntos.push([...s.voando]);if(s.slow)await new Promise(r=>setTimeout(r,s.slow));s.voando.delete(nome);
  if(!s.logged)return {status:200,finalUrl:'https://app.crmsphubs.com.br/admin/authentication',responseText:'<html>login</html>'};
  if(url.endsWith('cards-status'))return {status:200,finalUrl:url,responseText:JSON.stringify({csrf:{token_name:'csrf_token_name',hash:s.token}})};
  const f=new URLSearchParams(data||'');
  if(method==='POST'&&f.get('csrf_token_name')!==s.token)return {status:419,finalUrl:url,responseText:''};
  const t=x=>String(x).replace(/<[^>]*>/g,'').toLowerCase(),busca=(f.get('search[value]')||'').toLowerCase();
  if(url.endsWith('clients/all_contacts'))return {status:200,finalUrl:url,responseText:JSON.stringify({aaData:CONTATOS.filter(r=>r.slice(0,5).some(c=>t(c).includes(busca)))})};
  if(url.endsWith('clients/table'))return {status:200,finalUrl:url,responseText:JSON.stringify({aaData:CONTATOS.filter(r=>t(r[3]).includes(busca)).map(r=>['','1',r[3],'','','']) })};
  if(url.includes('/opportunities?'))return {status:200,finalUrl:url,responseText:url.endsWith('00001111')?(s.semFunis?'':'<select name="pipeline_id"><option value="">Todos os pipelines</option><option value="1">Funil Comercial</option><option value="2">RNV</option></select>')+'<table><tbody><tr><td><a href="/admin/crm_kanban360/opportunities/detail/900">Hotel Beira Rio</a></td><td>RNV</td><td>Proposta</td><td>Aberto</td><td>Caio</td></tr></tbody></table>':'<table><tbody></tbody></table>'};
  // O Kanban traz os cards de todos, sem o nome do dono, e só acha pelo nome. O nome do dono vem do card.
  if(url.includes('/kanban/data?')){if(s.semQuadro)return {status:500,finalUrl:url,responseText:''};const u=new URL(url).searchParams;return {status:200,finalUrl:url,responseText:JSON.stringify({data:{board:{stages:[{stage:{id:9,name:'Renovação'},cards:s.quadro.filter(c=>String(c.pipeline_id)===u.get('pipeline_id')&&c.company_display_name.toLowerCase().includes(u.get('search').toLowerCase()))}]}}})};}
  const boot=/opportunity_center\/bootstrap\/(\d+)$/.exec(url);if(boot)return {status:200,finalUrl:url,responseText:JSON.stringify({data:{opportunity:{id:boot[1],owner_name:'Outra  Pessoa'}}})};
  const cli=/clients\/client\/(\d+)$/.exec(url);if(cli)return s.semFicha?{status:500,finalUrl:url,responseText:''}:{status:200,finalUrl:url,responseText:`<html><body><script>window.executou=1</script><form><input name="company" value="x"><input name="vat" value="${s.cnpj[cli[1]]??''}"></form></body></html>`};
  s.outros.push(method+' '+url);return {status:404,finalUrl:url,responseText:''};
 });
 // O que o Tampermonkey divide entre as abas: valores gravados, com aviso para as outras, e a abertura de aba, que sai na janela de quem pediu.
 await ctx.exposeBinding('__avisa',async({page},k,v)=>{await Promise.all(ctx.pages().filter(x=>x!==page).map(x=>x.evaluate(([k,v])=>{if(window.__store)window.__store[k]=v;window.__ouve?.[k]?.(k,null,v,true);},[k,v]).catch(()=>{})));});
 await ctx.exposeBinding('__aba',({page},url,o)=>{s.abas.push([page===p?'zpro':page.nome,url,o]);});
 await p.goto('https://app.sphubs.com.br/'+rota);
 const inject=(p,store={})=>p.evaluate(({code,store,quebra})=>{let area='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{area=t;},readText:async()=>area}});window.__ouve={};window.__store=store;const g=(k,d)=>k in window.__store?window.__store[k]:d;
  const gm=o=>window.__crm(o.method,o.url,o.data||'').then(r=>o.onload(r));
  const abrir=Element.prototype.attachShadow;Element.prototype.attachShadow=function(){return abrir.call(this,{mode:'open'});};
  const poe=(k,v)=>{window.__store[k]=v;window.__avisa(k,v);};
  new Function('GM_getValue','GM_setValue','GM_xmlhttpRequest','unsafeWindow','GM_addValueChangeListener','GM_openInTab',code)(g,poe,gm,window,(k,f)=>{window.__ouve[k]=f;},(u,o)=>{if(quebra&&location.host==='app.crmsphubs.com.br')throw Error('não abriu');window.__aba(u,o);});},{code,store,quebra:!!s.crmQuebra});
 await inject(p,store);
 const abreCrm=async nome=>{const c=await ctx.newPage();c.nome=nome;c.on('pageerror',e=>s.crmQuebra||erros.push(e.message));await c.goto('https://app.crmsphubs.com.br/admin/crm_kanban360/kanban');await inject(c);return c;};
 const painel=p.locator('#sphubs-zpro-contatos section'),abre=t=>p.getByText('#'+t).click(),diz=async t=>{try{await painel.getByText(t).first().waitFor({timeout:6000});}catch{throw Error('Não apareceu "'+t+'". Painel: '+text(await painel.innerText()));}};
 await fn({p,s,painel,abre,diz,abreCrm});
 assert.deepEqual(erros,[]);assert.deepEqual(s.outros,[],'pedido inesperado');await ctx.close();
}
const T=[
['telefone, empresa e nome',async()=>{
 assert.deepEqual(pure.phoneKey('+55 (00) 9 0000-1111'),{ddd:'00',n:'00001111'});assert.equal(pure.phoneKey('123'),null);
 assert(pure.samePhone('550000001111','(00) 9 0000-1111'));assert(!pure.samePhone('5500900001111','(11) 9 0000-1111'));assert.deepEqual(pure.phoneSearches('550090002222'),['2222','2-222']);
 assert.equal(pure.companyName('HOTEL BEIRA RIO LTDA - ME'),'HOTEL BEIRA RIO');assert.equal(pure.companyName('12.345.678 MARIA DE TAL'),'MARIA DE TAL');assert.equal(pure.companyName('LTDA'),'LTDA');assert.equal(pure.companyName('3 IRMAOS LTDA'),'3 IRMAOS');
 assert.equal(pure.personName('Joana | Antiga','HOTEL','Carlos'),'Joana');assert.equal(pure.personName('Hotel Beira Rio','HOTEL BEIRA RIO LTDA','Carlos Lima'),'Carlos Lima');
 assert.equal(pure.joinName('Joana','A | B'),'Joana | A B');assert(pure.hasCompany('Joana | Farmácia Viver','FARMACIA VIVER LTDA'));
}],
['acha a empresa, grava o nome, confere e desfaz',b=>cena(b,novo(),async({p,s,painel,abre,diz})=>{
 await abre(70001);await diz('Falta acertar o cadastro');await diz('HOTEL BEIRA RIO LTDA');await diz('Vai ficar: Carlos | HOTEL BEIRA RIO');
 assert.equal(await painel.locator('tr').nth(1).locator('td').nth(1).textContent(),'Carlos Lima','só o nome, sem Editar e DELETE');await diz('RNV, Proposta, Aberto, Caio');
 assert(!(await painel.innerText()).includes('OUTRA CIDADE'));assert.equal(s.posts.length,0,'não grava sem clique');
 if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'zpro-1.png')});
 await diz('CNPJ: 11.222.333/0001-81');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado no Z-PRO');
 assert.deepEqual(s.puts,[['1',{number:'5500900001111',name:'Carlos | HOTEL BEIRA RIO',businessName:'HOTEL BEIRA RIO LTDA',cpf:'11.222.333/0001-81'}]]);assert.equal(s.contacts[1].tags.length,1);assert.equal(await painel.getByText('Outros campos').count(),0);assert.equal(await p.evaluate(()=>window.executou),undefined,'nada do CRM é executado');
 if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'zpro-2.png')});
 await painel.getByText('Desfazer').click();await diz('Voltou como estava');assert.deepEqual([s.contacts[1].name,s.contacts[1].businessName,s.contacts[1].cpf],['Carlos','','']);
})],
['nome novo aparece na lista e no topo sem F5',b=>cena(b,Object.assign(novo(),{tickets:{70001:1,70006:1,70002:2}}),async({p,painel,abre,diz})=>{
 const nomes=()=>p.evaluate(()=>[document.querySelector('h1').textContent,...[...document.querySelectorAll('[role=button] span:first-child')].map(e=>e.textContent)]);
 await abre(70001);await diz('Vai ficar');await diz('CNPJ: ');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado no Z-PRO');await diz('O contato já está assim');
 const n='Carlos | HOTEL BEIRA RIO';assert.deepEqual(await nomes(),[n,n,'Ana Reis',n]);assert(!(await painel.innerText()).includes('F5'));assert.equal(await p.evaluate(()=>loja().tickets[0].unreadMessages),2);
 await painel.getByText('Desfazer').click();await diz('Voltou como estava');assert.deepEqual(await nomes(),['Carlos','Carlos','Ana Reis','Carlos']);
})],
['tela do Z-PRO mudou por dentro: grava e pede o F5',b=>cena(b,Object.assign(novo(),{semLoja:true}),async({s,painel,abre,diz})=>{await abre(70001);await diz('Vai ficar');await painel.getByText('Atualizar no Z-PRO').click();await diz('Aperte F5 para ver');assert.equal(s.puts.length,1);})],
['telefone de 10 dígitos guardado como 9 0002-222',b=>cena(b,novo(),async({abre,diz})=>{await abre(70002);await diz('OFICINA ROTA SUL LTDA');})],
['duas empresas: pergunta e lembra a escolha',b=>cena(b,novo(),async({p,s,painel,abre,diz})=>{
 await abre(70003);await diz('Este telefone está em 2 empresas');assert.equal(await painel.getByText('Atualizar no Z-PRO').count(),0);
 await painel.getByText('MERCADO FILIAL').click();await diz('Vai ficar: Rui | MERCADO FILIAL');
 await abre(70001);await diz('HOTEL BEIRA RIO LTDA');await abre(70003);await diz('Vai ficar: Rui | MERCADO FILIAL');
 await painel.getByText('Trocar a empresa').click();await diz('Escolha a empresa');assert.equal(s.posts.length,0);
})],
['fora do CRM: procura a empresa e mostra o que falta',b=>cena(b,novo(),async({p,painel,abre,diz})=>{
 await abre(70004);await diz('Este telefone não está em nenhuma empresa do CRM');
 await painel.locator('input').fill('hotel');await painel.getByRole('button',{name:'Procurar'}).click();await painel.locator('button.pick').click();
 await diz('Vai ficar: Joana | HOTEL BEIRA RIO');await diz('Este telefone ainda não está nesta empresa no CRM');
 assert.equal(await painel.getByText('Abrir contatos da empresa no CRM').getAttribute('href'),'https://app.crmsphubs.com.br/admin/clients/client/10?group=contacts');
 if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'zpro-3.png')});
})],
['Z-PRO não gravou: diz que não gravou',b=>cena(b,Object.assign(novo(),{recusa:true}),async({painel,abre,diz})=>{await abre(70001);await diz('Vai ficar');await painel.getByText('Atualizar no Z-PRO').click();await diz('Não gravei');})],
['contato mudou nesse meio tempo: não grava',b=>cena(b,novo(),async({s,painel,abre,diz})=>{await abre(70001);await diz('Vai ficar');s.contacts[1].name='Outra pessoa';await painel.getByText('Atualizar no Z-PRO').click();await diz('Nada foi gravado');assert.equal(s.posts.length+s.puts.length,0);assert.equal(s.contacts[1].name,'Outra pessoa');})],
['CNPJ: conta do dígito, com letras, e texto escondido no registro',async()=>{
 assert.equal(pure.formatDoc('11222333000181'),'11.222.333/0001-81');assert.equal(pure.formatDoc('11222333000182'),'');assert.equal(pure.formatDoc('00000000000000'),'');assert.equal(pure.formatDoc('12.ABC.345/01DE-35'),'12.ABC.345/01DE-35');
 assert.deepEqual(pure.changesOf({name:'A',cpf:'11222333000181',businessName:null},{name:'A',cpf:'11.222.333/0001-81',businessName:''}),[]);assert.equal(pure.mask('AnaEditar | DELETE Reis'),'A•••••••• | D••••• R•••');
}],
['nome já certo: grava só Empresa e CNPJ e avisa o que troca',b=>{const s=novo();Object.assign(s.contacts[1],{name:'Carlos | Hotel Beira Rio',businessName:'Outra'});return cena(b,s,async({painel,abre,diz})=>{
 await abre(70001);await diz('Falta no Z-PRO: campo Empresa, CNPJ.');await diz('Empresa: Outra → HOTEL BEIRA RIO LTDA');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado');assert.equal(s.contacts[1].name,'Carlos | Hotel Beira Rio');await diz('O contato já está assim');
});}],
['só o nome muda: usa o pedido de nome',b=>{const s=novo();Object.assign(s.contacts[1],{businessName:'HOTEL BEIRA RIO LTDA',cpf:'11222333000181'});return cena(b,s,async({painel,abre,diz})=>{await abre(70001);await diz('Falta no Z-PRO: empresa no nome.');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado');assert.deepEqual([s.posts.length,s.puts.length],[1,0]);});}],
['CNPJ inválido no CRM: não grava o CNPJ',b=>cena(b,novo(),async({s,painel,abre,diz})=>{await abre(70003);await painel.getByText('MERCADO MATRIZ').click();await diz('Inválido no CRM');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado');assert(!('cpf' in s.puts[0][1]));})],
['ficha do CRM falhou: avisa, deixa tentar e ainda grava o resto',b=>cena(b,Object.assign(novo(),{semFicha:true}),async({s,painel,abre,diz})=>{await abre(70001);await diz('Não consegui ler');assert(await painel.getByText('Atualizar no Z-PRO').isEnabled());s.semFicha=false;await painel.getByText('Tentar ler o CNPJ de novo').click();await diz('CNPJ: 11.222.333/0001-81');})],
['Z-PRO perdeu um campo ou mexeu em outro: conta na tela',async b=>{
 await cena(b,Object.assign(novo(),{perde:'cpf'}),async({s,painel,abre,diz})=>{await abre(70001);await diz('CNPJ: ');await painel.getByText('Atualizar no Z-PRO').click();await diz('Gravei só uma parte');await diz('Faltou: CNPJ');await painel.getByText('Desfazer').click();await diz('Voltou como estava');assert.equal(s.contacts[1].name,'Carlos');});
 await cena(b,Object.assign(novo(),{apagaTags:true}),async({painel,abre,diz})=>{await abre(70001);await diz('CNPJ: ');await painel.getByText('Atualizar no Z-PRO').click();await diz('Outros campos também mudaram');await diz('tags');});
}],
['registro em JSON: tem tempos e resultado, não tem dado do cliente',b=>cena(b,novo(),async({p,painel,abre,diz})=>{
 await abre(70001);await diz('RNV, Proposta');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado');
 const [d]=await Promise.all([p.waitForEvent('download'),painel.getByText('Baixar registro do teste').click()]);assert.match(d.suggestedFilename(),/^sphubs-zpro-registro-.*\.json$/);
 const t=fs.readFileSync(await d.path(),'utf8'),j=JSON.parse(t),g=j.registro.find(e=>e.evento==='gravacao');
 assert.deepEqual(g.gravados,['name','businessName','cpf']);assert.deepEqual(g.outrosCamposQueMudaram,[]);assert(g.ms>=0&&j.tempos['zpro PUT /contacts/#'].vezes===1&&j.tempos['crm GET clients/client/#'].vezes===1);assert(j.registro.some(e=>e.evento==='cnpj'&&e.valido));
 for(const x of ['Carlos','HOTEL','00001111','0000-1111','exemplo.test','222.333','11222333','abc'])assert(!t.includes(x),'vazou '+x);
 if(process.env.PRINTS)fs.writeFileSync(path.join(process.env.PRINTS,'registro.json'),t);
})],
['card abre uma vez só, na janela do CRM usada por último',b=>cena(b,novo(),async({p,s,painel,abre,diz,abreCrm})=>{
 const c1=await abreCrm('crm1');await abreCrm('crm2');await p.waitForTimeout(50);await c1.evaluate(()=>dispatchEvent(new Event('focus')));
 await p.bringToFront();await abre(70001);await diz('RNV, Proposta');await painel.getByRole('link',{name:'Hotel Beira Rio'}).dblclick();await diz('Abri na janela do CRM');await p.waitForTimeout(400);
 assert.deepEqual(s.abas.map(a=>a.slice(0,2)),[['crm1','https://app.crmsphubs.com.br/admin/crm_kanban360/kanban?pipeline_id=2&opportunity_id=900']]);assert.equal(s.abas[0][2].active,true);
 assert.equal(await c1.locator('#sphubs-zpro-contatos').count(),0,'no CRM não tem painel');assert.equal(p.url(),'https://app.sphubs.com.br/atendimento');
 if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'zpro-card.png')});
})],
['CRM fechado: o card abre na janela do Z-PRO',b=>cena(b,Object.assign(novo(),{semFunis:true}),async({s,painel,abre,diz})=>{
 await abre(70001);await diz('RNV, Proposta');await painel.getByRole('link',{name:'Hotel Beira Rio'}).click();await diz('O CRM não estava aberto');
 assert.deepEqual(s.abas.map(a=>a.slice(0,2)),[['zpro','https://app.crmsphubs.com.br/admin/crm_kanban360/opportunities/detail/900']],'sem o número do funil, vai para a página do card');
})],
['janela do CRM não conseguiu abrir: abre na do Z-PRO',b=>cena(b,Object.assign(novo(),{crmQuebra:true}),async({s,painel,abre,diz,abreCrm,p})=>{
 await abreCrm('crm1');await p.bringToFront();await abre(70001);await diz('RNV, Proposta');await painel.getByRole('link',{name:'Hotel Beira Rio'}).click();await diz('A janela do CRM não respondeu');assert.deepEqual(s.abas.map(a=>a[0]),['zpro']);
})],
['CNPJ e cards são pedidos juntos',b=>cena(b,Object.assign(novo(),{slow:200}),async({p,s,abre,diz})=>{
 await abre(70001);await diz('RNV, Proposta');assert(s.maxJuntos.some(l=>l.includes('clients/client/10')&&l.some(x=>x.includes('/opportunities?'))),JSON.stringify(s.maxJuntos));await diz('Hotel Beira Rio');await p.waitForTimeout(900);assert.equal(s.crm.length,6,'os 4 de antes e a busca nos 2 funis');
})],
['card de outro responsável aparece com o nome do dono',b=>{const s=novo(),q=(id,emp,cli,p='2')=>({id,title:emp+' PGR',pipeline_id:p,owner_id:'24',status:'open',company_display_name:emp,renewal_block:p==='2'?{client_id:cli}:null});
 s.quadro=[q('900','HOTEL BEIRA RIO LTDA','10'),q('901','HOTEL BEIRA RIO LTDA','10'),q('902','HOTEL BEIRA RIO LTDA','77'),q('903','HOTEL BEIRA RIO LTDA',null,'1'),q('904','HOTEL BEIRA RIO LTDA ANEXO',null,'1')];
 return cena(b,s,async({p,painel,abre,diz})=>{
  await abre(70001);await diz('RNV, Renovação, Aberto, Outra Pessoa');await diz('Funil Comercial, Renovação, Aberto, Outra Pessoa');
  assert.equal(await painel.locator('a.card').count(),3,'o 900 não repete; outra empresa e outro nome ficam de fora');assert.equal(s.crm.filter(x=>x.includes('bootstrap')).length,1,'o nome do dono é pedido uma vez');
  if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'zpro-equipe.png'),fullPage:true});
  const [d]=await Promise.all([p.waitForEvent('download'),painel.getByText('Baixar registro do teste').click()]);const t=fs.readFileSync(await d.path(),'utf8');for(const x of ['HOTEL','Hotel','BEIRA','Outra'])assert(!t.includes(x),'vazou '+x);
 });}],
['busca nos cards dos outros falhou: avisa e mantém os seus',b=>cena(b,Object.assign(novo(),{semQuadro:true}),async({abre,diz})=>{await abre(70001);await diz('RNV, Proposta');await diz('Não consegui procurar os cards dos outros responsáveis');})],
['sem empresa: diz que só procurou nos seus',b=>cena(b,novo(),async({abre,diz})=>{await abre(70004);await diz('Nenhum no seu nome com este telefone');})],
['código interno do WhatsApp mudou junto: não avisa',b=>cena(b,Object.assign(novo(),{mudaLid:true}),async({painel,abre,diz})=>{await abre(70001);await diz('CNPJ: ');await painel.getByText('Atualizar no Z-PRO').click();await diz('Contato atualizado');assert.equal(await painel.getByText('Outros campos').count(),0);})],
['CRM sem login: avisa e tenta de novo',b=>cena(b,Object.assign(novo(),{logged:false}),async({s,painel,abre,diz})=>{await abre(70001);await diz('Entre no CRM neste navegador');s.logged=true;await painel.getByText('Tentar de novo').click();await diz('HOTEL BEIRA RIO LTDA');})],
['código de segurança venceu: pega outro sozinho',b=>cena(b,novo(),async({s,abre,diz})=>{await abre(70001);await diz('RNV, Proposta');s.token='t2';await abre(70002);await diz('OFICINA ROTA SUL LTDA');})],
['troca rápida de conversa: vale a última',b=>cena(b,Object.assign(novo(),{slow:250}),async({p,painel,abre,diz})=>{await abre(70001);await p.waitForTimeout(300);await abre(70002);await diz('OFICINA ROTA SUL LTDA');await p.waitForTimeout(1200);assert(!(await painel.innerText()).includes('HOTEL'));})],
['grupo e nenhuma conversa',b=>cena(b,novo(),async({s,abre,diz})=>{await diz('Abra uma conversa');await abre(70005);await diz('Conversa em grupo');assert.equal(s.crm.length,0);})],
['digitar enquanto os cards chegam não perde o texto',b=>cena(b,Object.assign(novo(),{slow:400}),async({painel,abre,diz})=>{await abre(70001);await diz('Vai ficar');const c=painel.locator('input').first();await c.focus();await c.press('End');await c.pressSequentially(' Lima da Silva',{delay:60});await diz('RNV, Proposta');await diz('Vai ficar: Carlos Lima da Silva | HOTEL BEIRA RIO');})],
['abre espaço ao lado e recolhe',b=>cena(b,novo(),async({p,s,painel,abre})=>{
 const m=()=>p.evaluate(()=>document.body.style.marginRight);assert.equal(await m(),'360px');await painel.getByText('Recolher').click();assert.equal(await m(),'');
 const botao=p.locator('#sphubs-zpro-abrir button');assert.equal(await botao.count(),0,'sem conversa não tem botão');
 await abre(70001);await botao.waitFor();assert.equal(await painel.isVisible(),false);assert.equal(s.crm.length,0,'recolhido não consulta o CRM');
 await abre(70002);await botao.waitFor();assert.equal(await botao.count(),1,'troca de conversa');await abre(70001);
 await botao.click();await painel.getByText('HOTEL BEIRA RIO LTDA').first().waitFor();assert.equal(await botao.count(),0);assert.equal(await m(),'360px');
})],
['botão no topo não cobre nada, com nome comprido e janela estreita',b=>{const s=novo();s.contacts[1].name='Maria Aparecida dos Santos | COMERCIO DE ALIMENTOS E BEBIDAS BEIRA RIO';return cena(b,s,async({p,abre})=>{
 await abre(70001);const botao=p.locator('#sphubs-zpro-abrir button');await botao.waitFor();
 for(const [w,texto] of [[1400,'Contato no CRM'],[900,'Contato no CRM'],[560,'CRM']]){
  await p.setViewportSize({width:w,height:700});await p.waitForTimeout(700);assert.equal(await botao.textContent(),texto);
  const r=await p.evaluate(()=>{const q=e=>e.getBoundingClientRect(),b=q(document.querySelector('#sphubs-zpro-abrir'));return {nome:q(document.querySelector('#barra h3')).right<=b.left,icone:q(document.querySelector('#barra button')).left>=b.right,cabe:q(document.querySelector('#barra')).right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth};});
  assert.deepEqual(r,{nome:true,icone:true,cabe:true},'largura '+w);
  if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'topo-'+w+'.png')});
 }
},{store:{recolhido:true}});}],
['botões RNV e Comercial: conexão, fila e atendente certos, sem repetir',async b=>{
 await cena(b,Object.assign(novo(),{slow:300}),async({p,s})=>{
  const rnv=p.getByRole('button',{name:'RNV'});await rnv.first().waitFor();await p.waitForTimeout(1200);
  assert.equal(await rnv.count(),2,'um por contato; quem não tem o balão fica sem');assert.equal(s.inicios.length,0,'não inicia sem clique');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'iniciar.png')});
  await rnv.nth(1).dblclick();await p.waitForFunction(()=>foi.length);await p.waitForTimeout(400);
  assert.deepEqual(s.inicios,[{contactId:2,isActiveDemand:true,userId:93,channel:'baileys',channelId:128,status:'open',queueId:45}]);
  assert.deepEqual(await p.evaluate(()=>foi),['/atendimento?ticketId=80001']);assert.equal(await p.locator('#sphubs-zpro-aviso').isVisible(),false);
 },{rota:'contatos'});
 await cena(b,novo(),async({p,s})=>{await p.getByRole('button',{name:'Comercial'}).first().click();await p.waitForFunction(()=>foi.length);const {channelId,queueId,contactId}=s.inicios[0];assert.deepEqual([contactId,channelId,queueId],[1,131,47]);},{rota:'contatos'});
}],
...[
 ['já é sua: abre a que existe',{id:5,status:'open',userId:93,whatsappId:128},'/atendimento?ticketId=5',0],
 ['pendente sem dono: assume e abre',{id:5,status:'pending',userId:null,whatsappId:128},'/atendimento?ticketId=5',1],
 ['aberta com outra pessoa: só avisa',{id:5,status:'open',userId:7,user:{name:'Paula'},whatsappId:128},'Paula',0],
 ['pendente de outra pessoa: só avisa',{id:5,status:'pending',userId:7,user:{name:'Paula'},whatsappId:128},'Paula',0],
 ['em outro número: avisa e não mexe',{id:5,status:'pending',userId:null,whatsappId:100},'98151-0000 Rnv',0],
].map(([nome,existe,fim,assume])=>['conversa que já existe, '+nome,b=>cena(b,Object.assign(novo(),{existe}),async({p,s})=>{
 await p.getByRole('button',{name:'RNV'}).first().click();
 if(fim[0]==='/'){await p.waitForFunction(()=>foi.length);assert.deepEqual(await p.evaluate(()=>foi),[fim]);}
 else{await p.locator('#sphubs-zpro-aviso').getByText(fim).waitFor();assert.deepEqual(await p.evaluate(()=>foi),[]);if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'aviso-'+existe.whatsappId+'.png')});assert.equal(await p.getByRole('button',{name:'RNV'}).first().isEnabled(),true);
  const abrir=p.locator('#sphubs-zpro-aviso').getByRole('button',{name:'Abrir essa conversa'});assert.equal(await abrir.count(),existe.userId?0:1);if(!existe.userId){await abrir.click();assert.deepEqual(await p.evaluate(()=>foi),['/atendimento?ticketId=5']);}}
 assert.deepEqual(s.assumidos,assume?[['5',{status:'open',userId:93,queueId:45}]]:[]);
},{rota:'contatos'})]),
['não dá para iniciar: diz o motivo e não tenta de novo sozinho',async b=>{
 const caso=(muda,texto,n,fora)=>cena(b,Object.assign(novo(),muda),async({p,s})=>{await p.getByRole('button',{name:'RNV'}).first().click();await p.locator('#sphubs-zpro-aviso').getByText(texto).waitFor();await p.waitForTimeout(300);assert.equal(s.inicios.length,n);assert.deepEqual(await p.evaluate(()=>foi),[]);},{rota:'contatos'});
 await caso({conexoes:CONEXOES.map(c=>c.id===128?{...c,status:'DISCONNECTED'}:c)},'C3R1 está desconectado',0);
 await caso({conexoes:CONEXOES.filter(c=>c.id!==128)},'Não achei o número C3R1',0);
 await caso({erro:500},'Não iniciei',1);await caso({caiu:true},'Pode ter iniciado',1);
 await caso({existe:{id:5,status:'pending',userId:null,whatsappId:128},recusa:true},'não consegui assumir',1);
}],
['números e filas já lidos antes do clique: o clique não espera',b=>cena(b,Object.assign(novo(),{lista:1200}),async({p,s})=>{
 const rnv=p.getByRole('button',{name:'RNV'}).first();await rnv.waitFor();await p.waitForTimeout(1600);assert.equal(s.listas,1);
 const t=Date.now();await rnv.click();await p.waitForFunction(()=>foi.length);assert(Date.now()-t<900,'demorou '+(Date.now()-t));assert.equal(s.listas,1);
},{rota:'contatos'})],
['conversa: junta, limpa e separa o que é novo',async()=>{
 const m=(id,h,fromMe,body,x={})=>({id,createdAt:new Date(2026,11,29,...h).toISOString(),fromMe,body,mediaType:'chat',user:fromMe?{name:'Caio Teste'}:null,...x});
 const l=[m('a',[9,12],true,'*Caio Teste*:\nBom dia'),m('b',[9,40],false,'Bom dia!'),m('c',[9,41],false,'Preciso renovar?'),m('d',[9,42],false,'x.ogg',{mediaType:'audio',mediaUrl:'x.ogg'}),m('e',[9,43],true,'interno',{mediaType:'notes'}),m('f',[9,44],false,'sumiu',{isDeleted:true}),m('g',[11,0],false,'',{mediaType:'document',mediaUrl:'u',fileName:'laudo.pdf',body:'laudo.pdf'}),m('h',[11,1],false,'da fachada',{mediaType:'image',mediaUrl:'u'})];
 assert.equal(pure.chatText(pure.chatNew(l,null),{title:'Joana'}),'Conversa no WhatsApp\nJoana\n\n29/12/2026\n\n[09:12] Caio: Bom dia\n\n[09:40] Cliente: Bom dia!\nPreciso renovar?\n(áudio)\n\n[11:00] Cliente: (arquivo: laudo.pdf)\n(foto) da fachada');
 const marca=pure.chatMark(l,null);assert.deepEqual(pure.chatNew(l,marca),[]);
 const mais=[...l,m('i',[11,2],false,'E o prazo?')];assert.equal(pure.chatText(pure.chatNew(mais,marca),marca),'[11:02] Cliente: E o prazo?');
 assert.deepEqual(pure.chatNew([m('0',[8,0],false,'ontem',{createdAt:new Date(2026,11,28,8).toISOString()}),...l],null).map(x=>x.id),['a','b','c','d','g','h'],'na primeira vez, só o último dia');
 assert.deepEqual(pure.chatNew([m('T9',[9,0],true,'oi',{idFront:'t9'})],pure.chatMark([m('t9',[9,0],true,'oi')],null)),[],'a mensagem troca de código depois de enviada');
 const outro=m('j',[8,0],true,'Oi de novo',{createdAt:new Date(2026,11,30,8).toISOString()});assert.equal(pure.chatText(pure.chatNew([...l,outro],marca),marca),'30/12/2026\n\n[08:00] Caio: Oi de novo');
}],
['conversa: assinatura vira nome, sem espaço sobrando, e mídia não repete',async()=>{
 const m=(id,min,fromMe,body,x={})=>({id,createdAt:new Date(2026,11,29,9,min).toISOString(),fromMe,body,mediaType:'chat',...x}),t=(l,o)=>pure.chatText(l,{day:'29/12/2026',...o});
 assert.equal(t([m('a',1,true,'*Caio Teste*:\n Boa tarde'),m('b',1,true,'\u200e*Caio Teste:*\n Fiquei pensando\n\n- item')]),'[09:01] Caio: Boa tarde\nFiquei pensando\n\n- item');
 assert.equal(t([m('a',1,true,'sem assinatura')],{agent:'Caio Teste'}),'[09:01] Caio: sem assinatura');assert.equal(t([m('a',1,true,'x')]),'[09:01] Atendente: x');
 assert.equal(t([m('a',1,true,'*Paula*:\n Oi')],{agent:'Caio'}),'[09:01] Paula: Oi','quem assinou vale mais que o dono da conversa');
 assert.equal(t([m('a',1,true,'*Proposta*\nValor'),m('b',1,true,'*Dados para o contrato:*\nCNPJ')],{agent:'Caio'}),'[09:01] Caio: *Proposta*\nValor\n*Dados para o contrato:*\nCNPJ','título em negrito não é assinatura');
 assert.equal(t([m('a',1,false,'Áudio',{mediaType:'audio',mediaUrl:'u'}),m('b',1,false,'🎵 Áudio',{mediaType:'audioMessage'}),m('c',1,false,'Imagem',{mediaType:'image'}),m('d',1,false,'Áudio do vizinho',{mediaType:'image'})]),'[09:01] Cliente: (áudio)\n(áudio)\n(foto)\n(foto) Áudio do vizinho');
}],
['copiar conversa: primeiro tudo de hoje, depois só as novas, e de novo',b=>{const s=novo(),m=(id,min,fromMe,body)=>({id,createdAt:new Date(2026,11,29,12,min).toISOString(),fromMe,body,mediaType:'chat',user:fromMe?{name:'Caio'}:null});
 s.mensagens={70001:[m('a',1,true,'Bom dia'),m('b',2,false,'Preciso renovar?')],70002:[m('z',5,false,'Outro cliente')]};
 return cena(b,s,async({p,painel,abre,diz})=>{
  const botao=p.locator('#sphubs-zpro-copiar button').first(),denovo=p.locator('#sphubs-zpro-copiar').getByRole('button',{name:'Copiar de novo'}),li=()=>p.evaluate(()=>navigator.clipboard.readText()),espera=t=>p.waitForFunction(t=>document.querySelector('#sphubs-zpro-copiar')?.shadowRoot.querySelector('button').textContent===t,t);
  assert.equal(await botao.count(),0);await abre(70001);await espera('Copiar conversa');assert.equal(await denovo.isVisible(),false);
  await botao.click();await espera('Copiado: 2');const tudo=await li();assert.match(tudo,/^Conversa no WhatsApp\nCarlos\n\n29\/12\/2026\n\n\[\d\d:01\] Caio: Bom dia\n\n\[\d\d:02\] Cliente: Preciso renovar\?$/);
  await espera('Nada novo');assert.equal(await botao.isDisabled(),true);
  if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'copiar-nada.png')});
  await p.evaluate(x=>chegou(x),m('c',30,false,'E o prazo?'));await espera('Copiar 1 nova');
  if(process.env.PRINTS)await p.screenshot({path:path.join(process.env.PRINTS,'copiar-nova.png')});
  await botao.click();await espera('Nada novo');assert.match(await li(),/^\[\d\d:30\] Cliente: E o prazo\?$/);
  await p.evaluate(()=>navigator.clipboard.writeText('x'));await denovo.click();await p.waitForFunction(async()=>(await navigator.clipboard.readText())!=='x');assert.match(await li(),/^\[\d\d:30\] Cliente: E o prazo\?$/);
  await abre(70002);await espera('Copiar conversa');await botao.click();await espera('Copiado: 1');assert(!(await li()).includes('prazo'));await abre(70001);await espera('Nada novo');
  await diz('Vai ficar');const [d]=await Promise.all([p.waitForEvent('download'),painel.getByText('Baixar registro do teste').click()]);const t=fs.readFileSync(await d.path(),'utf8'),g=await p.evaluate(()=>JSON.stringify(window.__store));
  assert(t.includes('copiarConversa'));for(const x of ['prazo','renovar','Bom dia','Outro cliente'])assert(!t.includes(x)&&!g.includes(x),'guardou '+x);assert.deepEqual(s.puts.length+s.posts.length+s.inicios.length,0);
 });}],
['conversa comprida: busca as mensagens de hoje que a tela não carregou',b=>{const s=novo();s.mensagens={70001:Array.from({length:50},(_,i)=>({id:'m'+i,createdAt:new Date(2026,11,i<5?28:29,12,i).toISOString(),fromMe:false,body:'n'+i+'.',mediaType:'chat'}))};
 return cena(b,s,async({p,abre})=>{await abre(70001);const botao=p.locator('#sphubs-zpro-copiar button').first();await botao.click();await p.waitForFunction(()=>document.querySelector('#sphubs-zpro-copiar').shadowRoot.textContent.includes('Copiado: 45'));
  const t=await p.evaluate(()=>navigator.clipboard.readText());assert(t.includes('n5.')&&t.includes('n49.')&&!t.includes('n4.\n')&&!t.includes('28/12'));assert.deepEqual(s.paginas,[2,3]);});}],
['não conseguiu copiar tudo: avisa e não marca como copiado',b=>{const s=Object.assign(novo(),{semPagina:true});s.mensagens={70001:Array.from({length:30},(_,i)=>({id:'m'+i,createdAt:new Date(2026,11,29,12,i).toISOString(),fromMe:false,body:'n'+i,mediaType:'chat'}))};
 return cena(b,s,async({p,abre})=>{await abre(70001);await p.evaluate(()=>navigator.clipboard.writeText('antes'));const botao=p.locator('#sphubs-zpro-copiar button').first();await botao.click();await p.locator('#sphubs-zpro-aviso').getByText('Não copiei').waitFor();
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'antes');await p.waitForTimeout(700);assert.equal(await botao.textContent(),'Copiar conversa');});}],
['tela sem o roteador do site: abre pelo endereço',b=>cena(b,Object.assign(novo(),{semRota:true}),async({p})=>{await p.getByRole('button',{name:'RNV'}).first().click();await p.waitForURL('**/atendimento?ticketId=80001');},{rota:'contatos'})],
['barra do Z-PRO mudou: o botão volta para o canto',b=>cena(b,Object.assign(novo(),{semBarra:true}),async({p,painel,abre})=>{await abre(70001);await painel.getByText('Contato no CRM').click({timeout:6000});await painel.getByText('HOTEL BEIRA RIO LTDA').first().waitFor();},{store:{recolhido:true}})],
];
(async()=>{
 const b=await chromium.launch();let ruim=0;
 // Quatro cenários por vez: cada um tem o próprio navegador limpo.
 const fila=T.filter(x=>x[0].includes(process.env.FILTRO||''));
 await Promise.all(Array.from({length:4},async()=>{for(let t;(t=fila.shift());){try{await t[1](b);console.log('ok   '+t[0]);}catch(e){ruim++;console.log('FALHA '+t[0]+'\n     '+String(e.stack).slice(0,500));}}}));
 await b.close();console.log(ruim?ruim+' falha(s)':'tudo certo');process.exit(ruim?1:0);
})();
