// محاكي المحادثة: قواعد استخراج مكتوبة مسبقًا، لا يتصل بأي خادم أو رقم واتساب.
// Chat simulator: scripted extraction rules. No server, no real WhatsApp number.
const AD = '٠١٢٣٤٥٦٧٨٩';
const digits = (s) => String(s).replace(/[٠-٩]/g, (d) => AD.indexOf(d));

export const TYPES = [
  { k: 'penthouse', re: /بنتهاوس|penthouse/i },
  { k: 'villa', re: /فيلا|فيلل|فلل|villa/i },
  { k: 'townhouse', re: /تاون|توين|townhouse|twin/i },
  { k: 'chalet', re: /شاليه|chalet/i },
  { k: 'apartment', re: /شقة|شقه|شقق|apartment|flat/i },
];
export const AREAS = [
  { k: 'newcairo', re: /القاهرة الجديدة|التجمع|new cairo|fifth settlement/i },
  { k: 'zayed', re: /الشيخ زايد|زايد|sheikh zayed|zayed/i },
  { k: 'northcoast', re: /الساحل|north coast|sahel/i },
  { k: 'zamalek', re: /الزمالك|zamalek/i },
  { k: 'mansoura', re: /المنصورة|mansoura/i },
  { k: 'gouna', re: /الجونة|gouna/i },
  { k: 'capital', re: /العاصمة الإدارية|العاصمه الاداريه|new capital|administrative capital/i },
];
const TIMES = [
  { k: 'tomorrow', re: /بكرة|بكره|غدا|غدًا|tomorrow/i },
  { k: 'weekend', re: /الجمعة|السبت|نهاية الأسبوع|weekend|friday|saturday/i },
  { k: 'week', re: /هذا الأسبوع|الأسبوع|اسبوع|this week|next week/i },
  { k: 'month', re: /الشهر|شهر|this month|next month/i },
];

export function extract(text) {
  const t = digits(text);
  const out = {};
  for (const x of TYPES) if (x.re.test(t)) { out.type = x.k; break; }
  for (const x of AREAS) if (x.re.test(t)) { out.area = x.k; break; }
  for (const x of TIMES) if (x.re.test(t)) { out.when = x.k; break; }
  const b = t.match(/(\d+(?:[.,]\d+)?)\s*(مليون|ملايين|million|mn|m\b)/i);
  if (b) out.budget = parseFloat(b[1].replace(',', '.'));
  const n = t.match(/(?:اسمي|my name is|name is)\s+([^\s,.،!?؟]+)/i);
  if (n) out.name = n[1];
  if (/معاينة|معاينه|زيارة|موعد|view|visit|appointment/i.test(t)) out.intent = 'viewing';
  else if (/سعر|بكام|أسعار|اسعار|price|cost|how much/i.test(t)) out.intent = 'price';
  else if (out.type || out.area) out.intent = 'search';
  return out;
}

const L = {
  ar: {
    types: { penthouse: 'بنتهاوس', villa: 'فيلا', townhouse: 'تاون هاوس', chalet: 'شاليه', apartment: 'شقة' },
    areas: { newcairo: 'القاهرة الجديدة', zayed: 'الشيخ زايد', northcoast: 'الساحل الشمالي', zamalek: 'الزمالك', mansoura: 'المنصورة', gouna: 'الجونة', capital: 'العاصمة الإدارية' },
    when: { tomorrow: 'غدًا', weekend: 'نهاية الأسبوع', week: 'خلال هذا الأسبوع', month: 'خلال الشهر' },
    intent: { search: 'بحث عن وحدة', price: 'استفسار عن الأسعار', viewing: 'طلب معاينة', greeting: 'تعارف' },
    budget: (n) => `حتى ${n} مليون جنيه`,
    hello: 'مرحبًا بك في دار النيل للعقارات. يسعدني أن أساعدك. ما الذي تبحث عنه؟',
    greet: 'أهلًا بك. أخبرني ما الذي تبحث عنه، وسأجهّز لك الأنسب.',
    ask: {
      type: 'هل تفضّل فيلا أم شقة أم بنتهاوس؟',
      area: 'وفي أي منطقة تفضّل؟',
      budget: 'وما الميزانية التقريبية؟ يكفي رقم تقريبي بالمليون.',
      when: 'ومتى يناسبك ترتيب معاينة خاصة؟',
    },
    ack: (e, T) => {
      const p = [];
      if (e.type) p.push(T.types[e.type]);
      if (e.area) p.push('في ' + T.areas[e.area]);
      return p.length ? `مفهوم، ${p.join(' ')}.` : 'مفهوم.';
    },
    priceNote: 'الأسعار تختلف باختلاف المشروع والمساحة، ولن أعطيك رقمًا تقريبيًا غير دقيق. دعني أحدّد لك الخيارات أولًا.',
    thanksName: (n) => `شكرًا ${n}.`,
    already: 'طلبك مسجّل، وسيتواصل معك المستشار قريبًا.',
    done: (name) => `${name ? 'شكرًا ' + name : 'شكرًا لك'}. ملخّص طلبك جاهز وتم تحويله إلى مستشار مختص سيتواصل معك لتأكيد الموعد.`,
  },
  en: {
    types: { penthouse: 'a penthouse', villa: 'a villa', townhouse: 'a townhouse', chalet: 'a chalet', apartment: 'an apartment' },
    areas: { newcairo: 'New Cairo', zayed: 'Sheikh Zayed', northcoast: 'the North Coast', zamalek: 'Zamalek', mansoura: 'Mansoura', gouna: 'El Gouna', capital: 'the New Capital' },
    when: { tomorrow: 'Tomorrow', weekend: 'This weekend', week: 'This week', month: 'This month' },
    intent: { search: 'Property search', price: 'Price enquiry', viewing: 'Viewing request', greeting: 'Introduction' },
    budget: (n) => `Up to EGP ${n}M`,
    hello: 'Welcome to Nile House Real Estate. How can I help you today?',
    greet: 'Welcome. Tell me what you are looking for and I will prepare the best fit.',
    ask: {
      type: 'Would you prefer a villa, an apartment or a penthouse?',
      area: 'And in which area?',
      budget: 'What is your approximate budget? A rough figure in millions is enough.',
      when: 'When would suit you for a private viewing?',
    },
    ack: (e, T) => {
      const p = [];
      if (e.type) p.push(T.types[e.type]);
      if (e.area) p.push('in ' + T.areas[e.area]);
      return p.length ? `Understood, ${p.join(' ')}.` : 'Understood.';
    },
    priceNote: 'Pricing depends on the project and the size, and I will not quote a loose figure. Let me narrow the options first.',
    thanksName: (n) => `Thank you, ${n}.`,
    already: 'Your brief is on record, and the advisor will be in touch shortly.',
    done: (name) => `Thank you${name ? ' ' + name : ''}. Your brief is ready and has been passed to a specialist advisor, who will contact you to confirm the time.`,
  },
};
export const strings = L;

export function createSession(lang) {
  const state = {};
  let turns = 0;
  return {
    state,
    reply(text) {
      const T = L[lang];
      const e = extract(text);
      const had = { ...state };
      for (const k of ['type', 'area', 'budget', 'when', 'name', 'intent']) if (e[k] && !(k === 'intent' && state.intent === 'viewing')) state[k] = e[k];
      if (!state.intent) state.intent = 'greeting';
      turns++;
      const wasDone = !!had.done;
      const missing = ['type', 'area', 'budget', 'when'].find((k) => !state[k]);
      const learned = ['type', 'area', 'budget', 'when', 'name'].some((k) => state[k] && state[k] !== had[k]);
      let msg;
      if (!missing && wasDone) {
        msg = e.name ? T.thanksName(e.name) : T.already;
      } else if (!missing) {
        state.done = true;
        msg = T.done(state.name);
      } else if (!learned && turns === 1 && !['price', 'viewing'].includes(e.intent)) {
        msg = T.greet;
      } else {
        const bits = [];
        if (learned) bits.push(T.ack(e, T)); else if (e.intent === 'price') bits.push(T.priceNote);
        if (e.intent === 'price' && learned) bits.push(T.priceNote);
        bits.push(T.ask[missing]);
        msg = bits.join(' ');
      }
      return { text: msg, state: { ...state } };
    },
  };
}
