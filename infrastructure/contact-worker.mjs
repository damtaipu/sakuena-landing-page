const recipient='dt2core@gmail.com';
const sender='site@contato.sakuena.com.br';
const segments=new Set(['Energia elétrica','Telefonia','Planos de saúde','Outro segmento']);
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export default {
 async fetch(request,env){
 if(new URL(request.url).pathname!=='/api/contact')return reply(404,{success:false,error:'Recurso não encontrado.'});
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
 const origin=request.headers.get('Origin'),host=new URL(request.url).hostname;
 const validHost=host==='sakuena.com.br'||host==='www.sakuena.com.br'||host==='sakuena-landing-page.pages.dev'||/^[a-z0-9-]+\.sakuena-landing-page\.pages\.dev$/.test(host);
 if(!validHost||origin!==new URL(request.url).origin)return reply(403,{success:false,error:'Origem não permitida.'});
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply(415,{success:false,error:'Formato de mensagem inválido.'});
 if(Number(request.headers.get('Content-Length'))>16000)return reply(413,{success:false,error:'Mensagem muito longa.'});
 let body;try{const raw=await request.text();if(new TextEncoder().encode(raw).byteLength>16000)return reply(413,{success:false,error:'Mensagem muito longa.'});body=JSON.parse(raw);}catch{return reply(400,{success:false,error:'Mensagem inválida.'});}
 if(!body||typeof body!=='object'||Array.isArray(body))return reply(400,{success:false,error:'Mensagem inválida.'});
 if(typeof body.website==='string'&&body.website.trim())return reply(200,{success:true});
 const fields={};for(const key of ['name','company','email','interest','message']){if(typeof body[key]!=='string')return reply(400,{success:false,error:'Preencha todos os campos.'});fields[key]=body[key].trim();}
 const {name,company,email,interest,message}=fields;
 if(name.length<2||name.length>120||company.length<2||company.length>160||email.length>200||! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)||!segments.has(interest)||message.length<3||message.length>3000||/[\r\n\u0000-\u001f]/.test(name+company+email))return reply(400,{success:false,error:'Confira os campos: nome, empresa e mensagem devem estar preenchidos, e o e-mail deve ser válido.'});
 try{
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const limit=await env.CONTACT_RATE.limit({key:ip});
 if(!limit.success)return reply(429,{success:false,error:'Muitas tentativas. Aguarde um minuto antes de enviar outra mensagem.'});
 const plain=['Novo contato pelo site Sakuena','', 'Nome: '+name,'Empresa: '+company,'E-mail: '+email,'Segmento: '+interest,'','Desafio:',message].join('\n');
 const html='<h1>Novo contato — Sakuena</h1><p><b>Nome:</b> '+escape(name)+'</p><p><b>Empresa:</b> '+escape(company)+'</p><p><b>E-mail:</b> '+escape(email)+'</p><p><b>Segmento:</b> '+escape(interest)+'</p><h2>Desafio</h2><p style="white-space:pre-wrap">'+escape(message)+'</p>';
 const sent=await env.EMAIL.send({to:recipient,from:{email:sender,name:'Sakuena · DT2 Core'},replyTo:email,subject:'Contato Sakuena — '+company,text:plain,html});
 if(!sent?.messageId)throw new Error('Missing email service acknowledgement');
 return reply(200,{success:true});
 }catch(error){console.error('Contact email failed',error?.code||'SERVICE_ERROR');return reply(503,{success:false,error:'Não foi possível enviar sua mensagem agora. Tente novamente em alguns instantes.'});}
 }
};