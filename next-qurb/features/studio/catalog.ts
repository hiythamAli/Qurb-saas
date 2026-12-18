import stamps from './stamps.json';

export type Lang = 'ar' | 'en';
export type Pair = [string,string];
export const tr = (pair: readonly [string,string], lang: Lang) => pair[lang === 'ar' ? 0 : 1];
export const sectors = {
 cafe:['مقاهٍ','Cafés'], bakery:['مخابز','Bakeries'], grocery:['بقالات','Grocers'], dining:['مطاعم','Restaurants'],
 fashion:['ملابس','Fashion'], beauty:['صالونات','Salons'], pharmacy:['صيدليات','Pharmacies'], mobile:['جوالات','Mobile shops'],
 books:['قرطاسية','Stationery'], fitness:['نوادٍ رياضية','Gyms'], gifts:['هدايا وورد','Flowers & gifts'], community:['مبادرات محلية','Community groups']
} as const;
export const types = {
 stamps:['أختام','Stamps'],points:['نقاط','Points'],tiers:['مستويات','Tiers'],subscription:['اشتراك','Subscription'],
 prepaid:['رصيد مسبق','Prepaid'],community:['مجتمعية','Community'],family:['عائلية','Family']
} as const;
export const modes = {
 seals:['أختام','Seals'],bar:['شريط','Progress bar'],steps:['مراحل','Milestones'],ring:['حلقة','Ring'],tally:['عداد','Counter']
} as const;
export const patterns = {
 original:['رسم القالب','Template artwork'],linen:['نسيج','Linen'],dots:['تنقيط','Dots'],waves:['تموّجات','Waves'],grid:['شبكة','Grid'],plain:['سادة','Solid']
} as const;
export type Sector = keyof typeof sectors;
export type Kind = keyof typeof types;
export type Mode = keyof typeof modes;
export type Pattern = keyof typeof patterns;
export type Template = {
 id:string; title:Pair; sector:Sector; color:string; paper:string; accent:string; stamp:string; kind:Kind; goal:number; mode:Mode; 
};
const t=(id:string, ar:string, en:string, sector:Sector,color:string,paper:string,accent:string, stamp:string,kind:Kind,goal:number,mode:Mode):Template=>({id,title:[ar,en],sector,color,paper,accent,stamp,kind,goal,mode});
export const templates:Template[]=[
 t('balad','قهوة البلد','Balad Coffee','cafe','#603421','#F6EBDB','#D5A16A','coffee','stamps',10,'seals'),
 t('shurouq','فرن الشروق','Sunrise Oven','bakery','#83451C','#FFF0D1','#EFB365','croissant','stamps',8,'seals'),
 t('grove','بيّارة','Citrus Grove','grocery','#2B5936','#F2F4DA','#F5AD59','citrus','points',12,'bar'),
 t('sikka','سِكّة','Sikka Kitchen','dining','#733D32','#F9EAD9','#E59B75','utensils','stamps',6,'seals'),
 t('linen','كتّان','Linen House','fashion','#47485D','#EEEBD9','#D9C598','shirt','tiers',8,'steps'),
 t('petal','بتلة','Petal Studio','beauty','#733B52','#F9E5E4','#EBACAA','flower-2','subscription',6,'ring'),
 t('thyme','زعتر','Wild Thyme','pharmacy','#2D5E53','#EDF2D9','#B8D6A0','leaf','family',10,'seals'),
 t('socket','وصلة','Wasla Mobile','mobile','#273E63','#EAF0EF','#A7D3D2','smartphone','points',12,'tally'),
 t('margin','هامش','Margin Paper','books','#424884','#ECEBF9','#BEB3E4','book-open','stamps',10,'seals'),
 t('court','الملعب','Court Club','fitness','#253F3A','#E6F2D6','#C4ED7F','dumbbell','subscription',12,'bar'),
 t('jasmin','ياسمين','Jasmine Flowers','gifts','#553651','#F7E9DF','#E5A9BF','flower','prepaid',8,'ring'),
 t('hawsh','حوشنا','Our Courtyard','community','#235546','#EEF4E6','#CADB91','house','community',15,'steps'),
 t('wave','موجة','Wave Coffee','cafe','#175760','#E6F3EB','#97D5C9','cup-soda','prepaid',8,'tally'),
 t('sesame','سِمسم','Sesame Bakehouse','bakery','#67472B','#F1EBD7','#E1CA8B','wheat','family',10,'seals'),
 t('olive','زيتونة','Olive Market','grocery','#404D2B','#F2F3D8','#CDD77E','sprout','family',12,'bar'),
 t('pepper','فلفلة','Pepper Kitchen','dining','#7D322A','#FFF0DC','#E7996D','chef-hat','points',10,'ring'),
 t('loom','نَوْل','Loom Atelier','fashion','#483341','#F6E8DE','#D6A48B','scissors','stamps',8,'seals'),
 t('mirror','مرايا','Mirrors Salon','beauty','#324954','#E7EFED','#B7D4C3','sparkles','tiers',6,'steps'),
 t('balm','بلسم','Balsam Pharmacy','pharmacy','#23514E','#EDF1E7','#B4D7BC','cross','points',15,'tally'),
 t('signal','إشارة','Signal Store','mobile','#393C62','#EAEDF7','#B9C4E7','radio','tiers',12,'steps'),
 t('ruled','مسطرة','The Ruler','books','#264A63','#F2EFDC','#E2BC74','ruler','family',6,'seals'),
 t('stride','خطوة','Stride Club','fitness','#393B2F','#EDF1D9','#D9EC7E','footprints','subscription',15,'tally'),
 t('ribbon','شريطة','Ribbon Gifts','gifts','#6D3D43','#F9E7DD','#F0B49E','gift','stamps',12,'seals'),
 t('neighbour','الجيرة','Good Neighbours','community','#31575E','#E8F0E3','#AAD3BD','hand-heart','community',10,'ring'),
 t('dallah','دلّة','Dallah Coffee','cafe','#3A372E','#F2E8D1','#D6AC65','coffee','tiers',6,'steps'),
 t('pita','خبز الدار','Home Bakery','bakery','#804D39','#F4E5D3','#E4B28B','wheat','prepaid',10,'bar'),
 t('basket','قُفّة','The Basket','grocery','#39503C','#E6ECD6','#C8D89E','shopping-basket','stamps',15,'seals'),
 t('sufra','سُفرة','Sufra Table','dining','#614C2F','#FCF0DA','#DAB875','soup','family',8,'ring'),
 t('ink','حبر','Ink Stationery','books','#393A4E','#F0EADC','#ADACD1','pen-tool','points',10,'bar'),
 t('rawda','روضة','Garden Club','community','#3C5436','#EFF1DC','#CEDD93','tree-deciduous','community',12,'seals')
];
export const library = stamps;
export const stampGroups:Record<string,Pair>={food:['طعام','Food'],shop:['متاجر','Retail'],nature:['طبيعة','Nature'],style:['تصميم','Design'],devices:['تقنية','Tech'],life:['حياة','Lifestyle']};
export const goals = [6,8,10,12,15];
export interface Design { template:string; name:string; reward:string; color:string; stamp:string; type:Kind; mode:Mode; goal:number; pattern:Pattern; logo:string; mark:string; }
export function fromTemplate(template:Template,lang:Lang):Design {
 return {template:template.id,name:tr(template.title,lang),reward:lang==='ar'?'مكافأة من المتجر':'A reward from the shop',color:template.color,stamp:template.stamp,type:template.kind,mode:template.mode,goal:template.goal,pattern:'original',logo:'',mark:'monogram'};
}
export function normalizeDesign(input:unknown,lang:Lang='ar'):Design {
 const raw=(input && typeof input==='object'?input:{}) as Partial<Design>;
 const tpl=templates.find(x=>x.id===raw.template)||templates[0];
 const d=fromTemplate(tpl,lang);
 const line=(value:unknown,limit:number,fallback:string)=>typeof value==='string' && value.trim()?value.trim().slice(0,limit):fallback;
 return {...d,name:line(raw.name,48,d.name),reward:line(raw.reward,68,d.reward),color:typeof raw.color==='string'&&/^#[a-f\d]{6}$/i.test(raw.color)?raw.color:d.color,
 stamp:library.some(x=>x.id===raw.stamp)?raw.stamp!:d.stamp,type:raw.type&&Object.hasOwn(types,raw.type)?raw.type:d.type,
 mode:raw.mode&&Object.hasOwn(modes,raw.mode)?raw.mode:d.mode,goal:goals.includes(raw.goal as number)?raw.goal!:d.goal,
 pattern:raw.pattern&&Object.hasOwn(patterns,raw.pattern)?raw.pattern:d.pattern,mark:raw.mark==='stamp'||raw.mark==='nest'?raw.mark:'monogram',
 logo:typeof raw.logo==='string' && raw.logo.length<=150000 && /^data:image\/(png|webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(raw.logo)?raw.logo:''};
}
