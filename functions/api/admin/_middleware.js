// Cloudflare Access JWT verification: fail closed if Access is not configured.
const dec=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
export async function onRequest({request,env,next}){
 try {
  const team=env.CF_ACCESS_TEAM_DOMAIN, audience=env.CF_ACCESS_AUD;
  if(!team||!audience) return new Response('Admin is not configured. Set up Cloudflare Access and environment variables.',{status:503});
  const token=request.headers.get('Cf-Access-Jwt-Assertion'); if(!token)return new Response('Access authentication required.',{status:401});
  const [h,p,s]=token.split('.');const header=JSON.parse(new TextDecoder().decode(dec(h)));const payload=JSON.parse(new TextDecoder().decode(dec(p)));
  const issuer='https://'+team.replace(/^https?:\/\//,'').replace(/\/$/,'');
  if(header.alg!=='RS256'||payload.iss!==issuer||!Array.isArray(payload.aud)||!payload.aud.includes(audience)||payload.exp<=Date.now()/1000||payload.nbf>Date.now()/1000) throw Error('invalid claims');
  const res=await fetch(issuer+'/cdn-cgi/access/certs');if(!res.ok)throw Error('certs unavailable');const keys=await res.json();const key=keys.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!key)throw Error('unknown key');
  const cryptoKey=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',cryptoKey,dec(s),new TextEncoder().encode(h+'.'+p)))throw Error('bad signature');
  if(['POST','PUT','DELETE','PATCH'].includes(request.method)&&request.headers.get('Origin')!==new URL(request.url).origin)return new Response('Invalid origin',{status:403});
  return next();
 }catch{return new Response('Unauthorized',{status:401})}
}
