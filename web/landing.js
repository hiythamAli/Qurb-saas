'use strict';

const sampleThemes = {
  atlas: {brand:'متجر أطلس', initial:'أ', reward:'هدية من المتجر'},
  bloom: {brand:'استوديو بتلة', initial:'ب', reward:'عناية مجانية'},
  press: {brand:'مقهى مطبعة', initial:'م', reward:'قهوة من اختيارك'}
};
const arabicNumber = new Intl.NumberFormat('ar-EG');
const demo = document.querySelector('.sample-ticket');
const demoAction = document.getElementById('demo-action');
const demoStatus = document.getElementById('demo-status');
let count = 6;
let detached = false;

for (const swatch of document.querySelectorAll('[data-theme]')) {
  swatch.addEventListener('click', () => {
    const key = swatch.dataset.theme;
    const theme = sampleThemes[key];
    if (!theme) return;
    document.getElementById('ticket-art').style.backgroundImage = 'url("/art-' + key + '.webp")';
    document.getElementById('demo-brand').textContent = theme.brand;
    document.querySelector('.merchant-monogram').textContent = theme.initial;
    document.getElementById('demo-reward').textContent = theme.reward;
    for (const button of document.querySelectorAll('[data-theme]')) button.setAttribute('aria-pressed', String(button === swatch));
    demoStatus.textContent = 'معاينة ' + swatch.getAttribute('aria-label');
  });
}

demoAction.addEventListener('click', () => {
  if (detached) {
    detached = false;
    count = 6;
  } else if (count === 10) {
    detached = true;
  } else {
    count++;
  }
  demo.classList.toggle('demo-cut', detached);
  const stampNodes = Array.from(document.querySelectorAll('#stamps i'));
  stampNodes.forEach((stamp, i) => {
    stamp.classList.toggle('inked', i < count);
    stamp.classList.toggle('new-stamp', count > 6 && i === count - 1 && !detached);
  });
  const stampLabel = arabicNumber.format(count) + ' من ١٠';
  document.getElementById('demo-count').textContent = stampLabel;
  document.getElementById('stub-label').textContent = detached ? 'جاهزة للاستلام' : count === 10 ? 'القسيمة جاهزة للقص' : 'قسيمة المكافأة';
  demoAction.textContent = detached ? 'إعادة التجربة' : count === 10 ? 'جرّب قص القسيمة' : 'جرّب إضافة ختم';
  demoStatus.textContent = detached ? 'قُصّت القسيمة وأصبحت جاهزة للاستلام في المعاينة.' : 'رصيد المعاينة ' + stampLabel;
});

async function loadPublicSettings() {
  const response = await fetch('/api/public-config', {headers:{Accept:'application/json'}});
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) return;
  const config = await response.json();
  for (const card of document.querySelectorAll('[data-plan]')) {
    const tier = config.tiers?.[card.dataset.plan];
    if (!tier) continue;
    if (Number.isFinite(tier.price)) card.querySelector('.price b').textContent = arabicNumber.format(tier.price);
    if (Number.isInteger(tier.limit)) card.querySelector('[data-limit]').textContent = arabicNumber.format(tier.limit);
  }
  document.getElementById('custom-design').hidden = config.designAvailable === false;
}
loadPublicSettings().catch(() => {});

const examples = {
  new: ['وصل البنّ الموسمي', 'حضّرنا اليوم محصولًا جديدًا. ننتظرك على فنجانك المعتاد.'],
  return: ['اشتقنا لزيارتك', 'صار لك فترة ما مرّيت علينا. تذكرتك محفوظة ونفرح بشوفتك.'],
  birthday: ['يوم ميلاد سعيد!', 'قهوتك علينا اليوم. ورّنا هذا العرض عند الكاشير.']
};
for (const choice of document.querySelectorAll('[data-message]')) {
  choice.addEventListener('click', () => {
    const [title, body] = examples[choice.dataset.message];
    document.getElementById('push-title').textContent = title;
    document.getElementById('push-body').textContent = body;
    document.getElementById('push-status').textContent = title + '. ' + body;
    for (const button of document.querySelectorAll('[data-message]')) button.setAttribute('aria-pressed', String(button === choice));
  });
}
