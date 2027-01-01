import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stampsForInvoice,encodeClaim,decodeClaim,defaultInvoiceSettings} from '../lib/invoice'
test('merchant chooses invoice/item/amount with cap',()=>{
 assert.equal(stampsForInvoice(defaultInvoiceSettings,5,100),1)
 assert.equal(stampsForInvoice({...defaultInvoiceSettings,invoiceMode:'item'},5,100),5)
 assert.equal(stampsForInvoice({...defaultInvoiceSettings,invoiceMode:'item',maxStampsPerInvoice:3},5,100),3)
 assert.equal(stampsForInvoice({...defaultInvoiceSettings,invoiceMode:'amount',amountPerStamp:20},1,60),3)
 assert.equal(stampsForInvoice({...defaultInvoiceSettings,invoiceMode:'amount',amountPerStamp:20},1,10),0)
})
test('claim roundtrip and expiry',()=>{
 const c={v:1 as const,token:'123e4567-e89b-42d3-a456-426614174000',store:'s',invoice:'1',items:2,amount:40,stamps:2,mode:'item' as const,issued_at:Date.now(),expires_at:Date.now()+60000}
 assert.equal(decodeClaim(encodeClaim(c)).stamps,2)
 assert.throws(()=>decodeClaim(encodeClaim({...c,expires_at:Date.now()-1})))
})
