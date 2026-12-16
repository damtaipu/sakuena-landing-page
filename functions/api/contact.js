export async function onRequest(context) {
 if(!context.env.CONTACT_SERVICE)return Response.json({success:false,error:'Envio temporariamente indisponível. Tente novamente em instantes.'},{status:503,headers:{'Cache-Control':'no-store'}});
 try{return await context.env.CONTACT_SERVICE.fetch(context.request);}catch{return Response.json({success:false,error:'Não foi possível enviar agora. Tente novamente em instantes.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
