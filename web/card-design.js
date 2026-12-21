'use strict';

window.QurbCards = (() => {
  const themes = [
    {id: 'atlas', label: 'أطلس', detail: 'تجزئة وخدمات', color: '#227360', base: '#102e29', highlight: '#d7ed9a', title: 'بطاقة الولاء', subtitle: 'أختامك ومكافآتك في تذكرة واحدة.'},
    {id: 'atelier', label: 'أتيليه', detail: 'أزياء وعطور', color: '#783c48', base: '#331e27', highlight: '#edcf9d', title: 'بطاقة العضوية', subtitle: 'عضويتك الخاصة لدى المتجر.'},
    {id: 'pulse', label: 'نبض', detail: 'رياضة ولياقة', color: '#b7e43d', base: '#141c21', highlight: '#b7e43d', title: 'بطاقة النادي', subtitle: 'تابع زياراتك من بطاقتك.'},
    {id: 'bloom', label: 'بتلة', detail: 'جمال وعناية', color: '#b06c81', base: '#f7e6e6', highlight: '#774857', title: 'بطاقة العناية', subtitle: 'زياراتك ومكافآتك في مكان واحد.'},
    {id: 'press', label: 'مطبعة', detail: 'مطاعم ومقاهٍ', color: '#3555af', base: '#eee9d9', highlight: '#3555af', title: 'تذكرة الولاء', subtitle: 'احتفظ بتذكرتك لزيارتك المقبلة.'}
  ];
  const stamps={
    square:['قُرب','<rect x="3" y="3" width="18" height="18" rx="4"/><rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx="1"/>'],
    coffee:['كوب قهوة','<path d="M4 8h13v6a6.5 6.5 0 0 1-13 0V8Zm13 1h2a3 3 0 0 1 0 6h-2M3 21h16M8 2v3m4-3v3"/>'],
    scissors:['مقص','<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12M8 16 20 4"/>'],
    bread:['خبز','<path d="M3 17c0-5 4-11 11-13 4-1 7 1 7 5 0 7-7 12-14 12-3 0-4-2-4-4Zm5-6 3 3m1-7 3 3m1-5 2 2"/>'],
    burger:['برغر','<path d="M3 10a9 9 0 0 1 18 0H3Zm0 4h18M4 17h16v1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-1Zm4-10h.1m4-1h.1m4 1h.1"/>'],
    leaf:['ورقة','<path d="M4 20c1-4 5-8 11-11M4 20C-1 4 15 3 21 3c0 8-1 21-17 17Z"/>'],
    bag:['حقيبة','<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>'],
    star:['نجمة','<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>'],
    gift:['هدية','<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9m-7-4v13m0-13H8a2.5 2.5 0 1 1 2.4-3.2L12 8Zm0 0h4a2.5 2.5 0 1 0-2.4-3.2L12 8Z"/>']
  };
  themes.push(...QurbCatalog.art);
  for(const [key,entry] of Object.entries(QurbCatalog.symbols))if(!Object.hasOwn(stamps,key))stamps[key]=entry;
  const stampIcon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+stamps[id][1]+'</svg>';
  const defaults = Object.freeze({theme: 'atlas', color: '', title: '', subtitle: '', logo: '', stamp:'square'});
  const themeById = new Map(themes.map(theme => [theme.id, theme]));
  const hex = /^#[\da-f]{6}$/i;
  const logoMime = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const MAX_LOGO = 7600;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
  const formSelector = '#card-design-form';

  function normalize(design = {}) {
    const value = design || {};
    return {
      theme: themeById.has(value.theme) ? value.theme : defaults.theme,
      stamp:Object.hasOwn(stamps,value.stamp)?value.stamp:defaults.stamp,
      color: hex.test(value.color) ? value.color : '',
      title: String(value.title ?? '').trim().slice(0, 46),
      subtitle: String(value.subtitle ?? '').trim().slice(0, 100),
      logo: typeof value.logo === 'string' && value.logo.length <= MAX_LOGO && logoMime.test(value.logo) ? value.logo : ''
    };
  }

  function palette(design, theme) {
    const accent = design.color || theme.color;
    return (theme.art?'--art:url('+theme.art+');':'')+'--card-accent:' + accent + ';--card-base:' + theme.base + ';--card-highlight:' + theme.highlight;
  }

  function logo(design, name) {
    if (design.logo) return '<span class="qc-logo qc-custom-logo"><img src="' + design.logo + '" alt=""></span>';
    const initial = Array.from(String(name || 'قُرب').trim())[0] || 'ق';
    return '<span class="qc-logo" aria-hidden="true">' + escape(initial) + '</span>';
  }

  const number = n => new Intl.NumberFormat('ar-EG').format(n);
  const scissors = '<svg class="tear-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12M8 16 20 4"/></svg>';
  function stampGrid(total, count, fresh, stamp) {
    const dot=(i)=>'<span class="qc-stamp qc-symbol '+(i<count?'ink ':'')+(fresh && i===count-1?'fresh':'')+'" aria-hidden="true">'+stampIcon(stamp)+'</span>';
    return '<div class="qc-stamps" role="img" aria-label="'+number(count)+' من '+number(total)+'">'+Array.from({length:total},(_,i)=>dot(i)).join('')+'</div>';
  }
  function stampSection(model,stamp) {
    if(!model) return '';
    const {name,total,count,action,unit,ready,fresh,selector=''}=model;
    return '<div class="qc-program">'+selector+'<div class="qc-reward-head"><div><small>المكافأة</small><h3>'+escape(name)+'</h3></div><b class="qc-count">'+number(count)+' <em>/ '+number(total)+'</em></b></div>'+
      stampGrid(total,count,fresh,stamp)+'<p class="qc-balance">'+(ready?'اكتملت الأختام': 'باقي '+number(total-count)+' '+escape(unit||'أختام'))+'</p></div>'+
      '<div class="qc-tear"><span>'+scissors+'</span></div><div class="qc-stub"><div><small>قسيمة المكافأة</small><strong>'+escape(name)+'</strong></div>'+
      '<button type="button" '+(ready&&action?'data-action="'+action+'"':'disabled')+'>'+scissors+'قصّ القسيمة</button></div>';
  }
  const sampleMember=Object.freeze({id:'DEMO0001'});
  function render(rawDesign,{name='',branch='',member=null,claimButton='',preview=false,model=null}={}) {
    const design=normalize(rawDesign), theme=themeById.get(design.theme);
    const sample=member===sampleMember;
    if(sample && !model) model={name:'هدية الزيارة العاشرة',total:10,count:4,unit:'أختام'};
    const serial=member&&!sample?'RQ-'+String(member.id).slice(0,8).toUpperCase():'';
    return '<section class="qc-card qc-'+theme.id+'" dir="rtl" style="'+palette(design,theme)+'">'+
      '<header class="qc-face"><div class="qc-head">'+logo(design,name)+'<div class="qc-merchant"><strong>'+escape(name||'اسم النشاط')+'</strong><small>'+escape(branch||'الفرع الرئيسي')+'</small></div></div>'+
      '<div class="qc-copy"><'+(preview?'h3':'h1')+'>'+escape(design.title||theme.title)+'</'+(preview?'h3':'h1')+'><p>'+escape(design.subtitle||theme.subtitle)+'</p></div></header>'+
      '<div class="qc-paper">'+stampSection(model,design.stamp)+(serial?'<div class="qc-serial"><span>رقم العضوية</span><b dir="ltr">'+escape(serial)+'</b></div>':'')+
      (!member&&claimButton?'<div class="qc-claim">'+claimButton+'</div>':'')+'</div></section>';
  }
  function thumbnail(theme) {
    return '<span class="qc-thumb qc-'+theme.id+'" style="'+palette({},theme)+'" aria-hidden="true"><span>'+stampIcon(theme.stamp||'square')+'</span></span>';
  }
  function editor(rawDesign, {name = '', branch = '', paid = false} = {}) {
    const design = normalize(rawDesign);
    const theme = themeById.get(design.theme);
    return '<form id="card-design-form" class="qc-editor" data-brand="' + escape(name) + '" data-branch="' + escape(branch) +
      '"><section class="card qc-themes"><fieldset><legend>مجموعة التصاميم · '+number(themes.length)+'</legend><div class="filterbar">'+['الكل',...new Set(themes.map(x=>x.detail))].map((s,i)=>'<button type="button" data-sector="'+s+'" aria-pressed="'+(!i)+'">'+s+'</button>').join('')+'</div><div class="qc-themes-grid">' +
      themes.map(item => '<label class="qc-choice" data-kind="'+item.detail+'"><input type="radio" name="theme" value="' + item.id + '"' +
        (item.id === design.theme ? ' checked' : '') + (!paid && item.id!=='atlas'?' disabled':'') + '><span class="qc-choice-inner">' + thumbnail(item) +
        '<span class="qc-choice-text"><strong>' + item.label + '</strong><small>' + (item.id==='atlas'?'القالب الأساسي':paid?item.detail:'للباقات المدفوعة') +
        '</small></span></span></label>').join('') + '</div></fieldset></section>' +
      '<section class="card qc-fields"><h2>هوية البطاقة</h2><label>عنوان البطاقة<input name="title" maxlength="46" value="' +
      escape(design.title) + '" placeholder="' + theme.title + '"></label><label>النص أسفل العنوان<input name="subtitle" maxlength="100" value="' +
      escape(design.subtitle) + '" placeholder="' + theme.subtitle + '"></label><fieldset class="qc-controls"><legend>لون الهوية</legend>' +
      '<div class="qc-color-tools"><label class="qc-picker"><input name="colorPicker" type="color" value="' + (design.color || theme.color) +
      '" aria-label="اختر لون الهوية"><output dir="ltr">' + (design.color || theme.color).toUpperCase() + '</output></label>' +
      '<button type="button" data-card-reset>استعادة لون القالب</button></div><input name="color" type="hidden" value="' + design.color + '"></fieldset>' +
      '<fieldset class="qc-controls qc-stamp-picker"><legend>ختم النشاط · '+number(Object.keys(stamps).length)+'</legend><select aria-label="تصفية الأختام" data-symbol-filter><option value="">جميع الأختام</option><option value="main">الأساسية</option><option value="food">مأكولات ومشروبات</option><option value="shop">تسوّق</option><option value="style">عناية وأزياء</option><option value="life">أنشطة</option><option value="nature">طبيعة</option><option value="devices">أجهزة</option></select><div class="qc-symbol-grid">'+Object.entries(stamps).map(([id,[label]])=>'<label class="qc-symbol-choice" data-group="'+(stamps[id][2]||'main')+'"><input name="stamp" type="radio" value="'+id+'" '+(id===design.stamp?'checked':'')+'><span>'+stampIcon(id)+'<small>'+label+'</small></span></label>').join('')+'</div></fieldset>'+
      '<fieldset class="qc-controls"><legend>شعار النشاط</legend><div class="qc-logo-tools"><label class="qc-upload"><input name="logoFile" type="file" ' +
      'accept="image/png,image/jpeg,image/webp">اختيار صورة</label><button type="button" data-card-remove' + (design.logo ? '' : ' hidden') +
      '>إزالة الشعار</button></div><small class="muted">PNG أو JPG أو WebP، حتى 3 ميغابايت.</small>' +
      '<input name="logo" type="hidden" value="' + design.logo + '"><p data-card-image-status role="status"></p></fieldset>' +
      '<button class="dark" type="submit">حفظ تصميم البطاقة</button></section>' +
      '<section class="qc-editor-preview" aria-label="معاينة البطاقة"><div class="qc-preview-heading"><h2>معاينة البطاقة</h2><span>تجربة الأختام</span></div>' +
      '<div data-card-preview>' + render(design, {name, branch, member: sampleMember, preview: true}) + '</div><div class="test-seals"><button type="button" data-sim="1">جرّب ختمًا</button><button type="button" data-sim="0">إعادة</button></div></section></form>';
  }

  function read(form) {
    const fields = form.elements;
    return normalize({theme: fields.theme.value, color: fields.color.value, title: fields.title.value,
      subtitle: fields.subtitle.value, logo: fields.logo.value,stamp:fields.stamp.value});
  }

  function redraw(form) {
    const design = read(form);
    const theme = themeById.get(design.theme);
    const fields = form.elements;
    fields.title.placeholder = theme.title;
    fields.subtitle.placeholder = theme.subtitle;
    fields.colorPicker.value = design.color || theme.color;
    form.querySelector('output').textContent = fields.colorPicker.value.toUpperCase();
    form.querySelector('[data-card-remove]').hidden = !design.logo;
    form.querySelector('[data-card-preview]').innerHTML = render(design,
      {name: form.dataset.brand, branch: form.dataset.branch, member: sampleMember, preview: true,model:{name:form.dataset.reward||'هدية الزيارة العاشرة',total:Number(form.dataset.goal||10),count:Number(form.dataset.count??4),fresh:true,unit:'أختام'}});
  }

  function readImage(file) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      return Promise.reject(new Error('اختر صورة PNG أو JPG أو WebP بحجم أقل من 3 ميغابايت.'));
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          if (!img.naturalWidth || !img.naturalHeight) throw new Error();
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          for (const dimension of [208, 160, 112, 80, 48]) {
            const factor = Math.min(1, dimension / Math.max(img.naturalWidth, img.naturalHeight));
            canvas.width = Math.max(1, Math.round(img.naturalWidth * factor));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * factor));
            context.drawImage(img, 0, 0, canvas.width, canvas.height);
            const output = canvas.toDataURL('image/webp', .78);
            if (output.length <= MAX_LOGO && logoMime.test(output)) { resolve(output); return; }
          }
          throw new Error();
        } catch { reject(new Error('تعذّرت تهيئة الشعار. جرّب صورة أبسط.')); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('تعذّرت قراءة الصورة.')); };
      img.src = url;
    });
  }

  document.addEventListener('input', event => {
    const field = event.target;
    const form = field.closest(formSelector);
    if (!form || !['theme', 'colorPicker', 'title', 'subtitle', 'stamp'].includes(field.name)) return;
    if(field.name==='theme'){
      const next=themeById.get(field.value);
      if(next.stamp)form.elements.stamp.value=next.stamp;
      form.elements.color.value='';
      form.querySelector('[data-symbol-filter]').value='';
      form.querySelectorAll('[data-group]').forEach(x=>x.hidden=false);
    }
    if (field.name === 'colorPicker') form.elements.color.value = field.value;
    redraw(form);
  });

  document.addEventListener('click', event => {
    const control = event.target.closest('[data-card-reset], [data-card-remove]');
    const form = control?.closest(formSelector);
    if (!form) return;
    if (control.hasAttribute('data-card-reset')) form.elements.color.value = '';
    else {
      form.elements.logo.value = '';
      form.elements.logoFile.value = '';
      form.querySelector('[data-card-image-status]').textContent = 'أُزيل الشعار من المعاينة.';
    }
    redraw(form);
  });

  document.addEventListener('change', async event => {
    const field = event.target;
    const form = field.closest(formSelector);
    if (!form || field.name !== 'logoFile' || !field.files.length) return;
    const file = field.files[0];
    const status = form.querySelector('[data-card-image-status]');
    const submit = form.querySelector('button[type="submit"]');
    form.dataset.imagePending = 'true';
    submit.disabled = true;
    status.textContent = 'جارٍ تهيئة الشعار…';
    try {
      const logo = await readImage(file);
      if (field.files[0] !== file || !form.isConnected) return;
      form.elements.logo.value = logo;
      status.textContent = 'الشعار جاهز في المعاينة.';
      redraw(form);
    } catch (error) {
      if (field.files[0] === file) status.textContent = error.message;
    } finally {
      if (field.files[0] === file || !field.files.length) {
        delete form.dataset.imagePending;
        submit.disabled = false;
      }
    }
  });

  document.addEventListener('change',e=>{
    if(e.target.matches('[data-symbol-filter]'))e.target.form.querySelectorAll('[data-group]').forEach(x=>x.hidden=!!e.target.value&&x.dataset.group!==e.target.value);
  });
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-sector],[data-sim]');if(!btn)return;
    const f=btn.form;
    if(btn.hasAttribute('data-sector')){
      f.querySelectorAll('[data-sector]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));
      f.querySelectorAll('[data-kind]').forEach(x=>x.hidden=btn.dataset.sector!=='الكل'&&btn.dataset.sector!==x.dataset.kind);
      f.querySelector('.qc-themes-grid').scrollTop=0;
    }else{
      const n=Number(f.dataset.count??4),goal=Number(f.dataset.goal||10);
      f.dataset.count=btn.dataset.sim==='0'||n===goal?0:n+1;redraw(f);
    }
  });
  return Object.freeze({stampIcon,redraw,themes, defaults, normalize, render, editor, read, readImage, sampleMember, number});
})();
