"""Validate production audience SQL against synthetic SQLite data, not customer data."""
import sqlite3, subprocess, json
js = """
const fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync('worker/workspace.js','utf8');
const fn=s.slice(s.indexOf('function audienceSql('),s.indexOf('async function publishCard'));
const ctx={coordinates:(a,b)=>Number.isFinite(a)&&Number.isFinite(b),localDate:()=> '2026-12-18',month:30*86400000,branchKey:()=>'',locationWindow:900000};vm.createContext(ctx);vm.runInContext(fn,ctx);
const settings={lat:null,lon:null,radius:500,rewards:[{id:'r1',kind:'visits',target:10},{id:'r2',kind:'purchases',target:6}],redemptions:[{memberId:'spent',rewardId:'r2'}]};
console.log(JSON.stringify(Object.fromEntries(['nearReward','readyReward','new','returning','nearby'].map(k=>[k,ctx.audienceSql(k,settings,1000000000,'shop')]))));
"""
predicates=json.loads(subprocess.check_output(['node','-e',js],text=True))
db=sqlite3.connect(':memory:')
db.executescript('CREATE TABLE ticket(merchant TEXT,id TEXT,profile TEXT);CREATE TABLE reward_coupon(merchant TEXT,member TEXT,reward TEXT);')
for id,visits,purchases,joined in [('near',8,0,0),('ready',10,0,0),('cut',10,0,0),('spent',0,11,0),('new',0,0,950000000),('other',0,0,0)]:
 db.execute('INSERT INTO ticket VALUES(?,?,?)',('shop',id,json.dumps(dict(id=id,verifiedVisits=visits,purchases=purchases,joined=joined))))
db.execute("INSERT INTO reward_coupon VALUES('shop','cut','r1')")
expected={'nearReward':{'near','spent'},'readyReward':{'ready'},'new':{'new'},'returning':{'near','ready','cut'},'nearby':set()}
for name,(sql,args) in predicates.items():
 for source in ('ticket','ticket t'):
  result={r[0] for r in db.execute('SELECT id FROM '+source+' WHERE merchant=? AND '+sql,['shop',*args])}
  assert result==expected[name],(name,source,result)
print('Audience regression: all five segments passed for both production query shapes')
