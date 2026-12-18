export type TicketClaims = { iss: 'qurb'; aud: 'qurb-cashier'; sub: string; merchant_id: string; program_id: string; iat: number; exp: number; jti: string }
const encode = new TextEncoder();
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const algorithm = {name:'ECDSA',hash:'SHA-256'};
const curve = {name:'ECDSA',namedCurve:'P-256'};
export const tokenLifetime = 300;
function b64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function unb64(value: string) {
  if(!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('invalid encoding');
  return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
}
export async function signingKeys(privateJwk: JsonWebKey) {
  if(privateJwk.kty!=='EC'||privateJwk.crv!=='P-256'||!privateJwk.d||!privateJwk.x||!privateJwk.y) throw new Error('invalid signing configuration');
  const public_jwk: JsonWebKey={kty:'EC',crv:'P-256',x:privateJwk.x,y:privateJwk.y,ext:true,key_ops:['verify']};
  const kid=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',encode.encode(JSON.stringify({crv:'P-256',kty:'EC',x:privateJwk.x,y:privateJwk.y}))))).slice(0,22);
  const [sign,verify]=await Promise.all([crypto.subtle.importKey('jwk',{...privateJwk,key_ops:['sign']},curve,false,['sign']),crypto.subtle.importKey('jwk',public_jwk,curve,false,['verify'])]);
  return {sign,verify,public_jwk,kid};
}
export async function issueTicket(keys: Awaited<ReturnType<typeof signingKeys>>, card: {wallet_id:string;merchant_id:string;program_id:string}, now=Date.now()) {
  const iat=Math.floor(now/1000),exp=iat+tokenLifetime;
  const claims: TicketClaims={iss:'qurb',aud:'qurb-cashier',sub:card.wallet_id,merchant_id:card.merchant_id,program_id:card.program_id,iat,exp,jti:crypto.randomUUID()};
  const header=b64(encode.encode(JSON.stringify({alg:'ES256',typ:'JWT',kid:keys.kid})));
  const parts=header+'.'+b64(encode.encode(JSON.stringify(claims)));
  const signature=await crypto.subtle.sign(algorithm,keys.sign,encode.encode(parts));
  return {card_token:parts+'.'+b64(new Uint8Array(signature)),expires_at:new Date(exp*1000).toISOString(),kid:keys.kid,public_jwk:keys.public_jwk};
}
export async function verifyTicket(keys: Awaited<ReturnType<typeof signingKeys>>, token: string, merchant:string, at:number) {
  if(typeof token!=='string'||token.length>4096||!Number.isFinite(at)) throw new Error('invalid QR');
  const parts=token.split('.');
  if(parts.length!==3) throw new Error('invalid QR');
  const header=JSON.parse(new TextDecoder().decode(unb64(parts[0])));
  if(header.alg!=='ES256'||header.kid!==keys.kid||header.typ!=='JWT') throw new Error('unknown key');
  if(!await crypto.subtle.verify(algorithm,keys.verify,unb64(parts[2]),encode.encode(parts[0]+'.'+parts[1]))) throw new Error('invalid signature');
  const c=JSON.parse(new TextDecoder().decode(unb64(parts[1]))) as TicketClaims;
  if(c.iss!=='qurb'||c.aud!=='qurb-cashier'||c.merchant_id!==merchant||![c.jti,c.sub,c.program_id,c.merchant_id].every(x=>typeof x==='string'&&uuid.test(x))||
    !Number.isSafeInteger(c.iat)||!Number.isSafeInteger(c.exp)||c.exp<=c.iat||c.exp-c.iat>tokenLifetime||at>=c.exp*1000||at<c.iat*1000-30000) throw new Error('invalid QR claims');
  return c;
}
