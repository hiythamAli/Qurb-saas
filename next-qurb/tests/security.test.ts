import {test} from 'node:test'
import assert from 'node:assert/strict'
import {csvCell,toCsv} from '../lib/csv'
import {decodeClaim,encodeClaim} from '../lib/invoice'
test('csv formula injection neutralized',()=>{
 assert.equal(csvCell('=2+5'),'"\'=2+5"')
 assert.equal(csvCell('@SUM(A1)'),'"\'@SUM(A1)"')
 assert.equal(csvCell('normal'),'"normal"')
 assert.match(toCsv([['a','-cmd']]),/"'-cmd"/)
})
test('invoice claim rejects forged shapes',()=>{
 const base={v:2 as const,token:'123e4567-e89b-42d3-a456-426614174000',store:'s',invoice:'1',items:1,amount:10,stamps:1,mode:'invoice' as const,issued_at:Date.now(),expires_at:Date.now()+60000}
 assert.equal(decodeClaim(encodeClaim(base)).stamps,1)
 assert.throws(()=>decodeClaim(encodeClaim({...base,token:'forged'})))
 assert.throws(()=>decodeClaim(encodeClaim({...base,stamps:99})))
 assert.throws(()=>decodeClaim('not-a-claim'))
})
