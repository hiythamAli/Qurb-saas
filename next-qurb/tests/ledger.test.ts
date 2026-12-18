import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,balance,type Entry} from '../features/loyalty/core'
import {validateQR} from '../lib/service'
const e:Entry={id:'a',member:'one',kind:'stamp',delta:5,at:100}
test('retries apply once and mismatched retries conflict',()=>{const rows=apply([],e,100);assert.equal(balance(apply(rows,e,100),'one'),5);assert.throws(()=>apply(rows,{...e,delta:4},100))})
test('receipt points and caps',()=>{assert.equal(balance(apply([],{...e,kind:'points',amount:1400,delta:2},100),'one'),2);assert.throws(()=>apply([],{...e,delta:6},100))})
test('one reward cannot be redeemed twice',()=>{const rows=[e,{...e,id:'b'}],r={...e,id:'r',kind:'redeem' as const,delta:-10};const used=apply(rows,r,100);assert.throws(()=>apply(used,{...r,id:'r2'},100))})
test('undo only once, within thirty seconds',()=>{const u={...e,id:'u',kind:'undo' as const,target:'a',delta:-5};assert.throws(()=>apply([e],u,30200));assert.throws(()=>apply(apply([e],u,101),{...u,id:'u2'},102))})
test('offline QR rejects altered, expired or cross-store claims',async()=>{
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const payload={iss:'qurb',aud:'qurb-cashier',merchant_id:'s',sub:'w',exp:100,iat:20}
 const body=encode({alg:'ES256'})+'.'+encode(payload)
 const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(body))
 const token=body+'.'+Buffer.from(signature).toString('base64url'),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey)
 assert.equal((await validateQR(token,jwk,'s',21000)).sub,'w')
 await assert.rejects(validateQR(token,jwk,'other',21000));await assert.rejects(validateQR(token,jwk,'s',100000))
 await assert.rejects(validateQR(token.replace(encode(payload),encode({...payload,sub:'z'})),jwk,'s',21000))
})
