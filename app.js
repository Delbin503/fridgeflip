/* FridgeFlip mobile — prototype.
 * Matching, allergy checks and quantities are fixed rule-based calculations (no AI guessing).
 * Data lives in data.js; this file is the engine + the five screens. */
(() => {
  'use strict';

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().trim().replace(/\s+/g, ' ');
  const round1 = (v) => Math.round(v * 10) / 10;
  const STORE = 'fridgeflip-mobile:v1';
  const ALLERGEN_LABEL = Object.fromEntries(ALLERGENS.map((a) => [a.id, a.label]));
  const EQUIP_LABEL = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.label]));
  const COUNTABLE = new Set(['pcs', 'cloves', 'slices', 'cans', 'stalks', 'packs']);
  const UNIT_ALT = { g: { g: 1, kg: 1000 }, ml: { ml: 1, L: 1000 } };
  const QUICK = ['egg', 'rice', 'pasta', 'onion', 'garlic', 'tomato', 'chicken', 'tofu', 'spinach', 'soy_sauce', 'cheese', 'milk', 'instant_noodles', 'frozen_veg'];
  const TILE_COLORS = ['#FFF0C7', '#DDF3E5', '#E3E9FF', '#FFE2E7', '#ECE8FF', '#FFE3D3'];

  const ING_EMOJI = {
    rice: '🍚', pasta: '🍝', instant_noodles: '🍜', bread: '🍞', tortilla: '🌯', oats: '🥣', flour: '🌾',
    egg: '🥚', milk: '🥛', butter: '🧈', cheese: '🧀', yogurt: '🥛', chicken: '🍗', pork_mince: '🥩', beef_mince: '🥩',
    sausage: '🌭', tuna_can: '🐟', shrimp: '🍤', tofu: '🥡', chickpeas_can: '🫘', beans_can: '🫘', lentils: '🫘',
    onion: '🧅', garlic: '🧄', ginger: '🫚', tomato: '🍅', tomato_can: '🥫', potato: '🥔', carrot: '🥕', cabbage: '🥬',
    spinach: '🥬', bell_pepper: '🫑', broccoli: '🥦', mushroom: '🍄', spring_onion: '🌱', cucumber: '🥒', lettuce: '🥬',
    frozen_veg: '🧊', corn_can: '🌽', banana: '🍌', lime: '🍋', chili: '🌶️', soy_sauce: '🍶', oyster_sauce: '🍶',
    fish_sauce: '🍶', sesame_oil: '🫙', peanut_butter: '🥜', curry_powder: '🧂', curry_paste: '🫙', coconut_milk: '🥥',
    honey: '🍯', sugar: '🍬', mayo: '🫙', stock_cube: '🧂', pasta_sauce: '🥫',
  };
  const RECIPE_EMOJI = {
    'egg-fried-rice': '🍚', 'tomato-egg': '🍅', 'chicken-curry': '🍛', 'tomato-spaghetti': '🍝', 'tuna-mayo-bowl': '🐟',
    'upgraded-noodles': '🍜', 'veg-omelette': '🍳', 'chickpea-curry': '🥘', 'lentil-soup': '🥣', 'mapo-tofu': '🌶️',
    'garlic-chicken-broccoli': '🥦', 'mug-omelette': '☕', 'overnight-oats': '🍌', 'peanut-noodles': '🥜',
    'bean-quesadilla': '🌮', 'tuna-potato': '🥔', 'cabbage-pork': '🥢', 'shrimp-pasta': '🍤', 'sausage-fried-rice': '🌭',
    'mushroom-spinach-pasta': '🍄', 'green-curry-tofu': '🍲', 'egg-tomato-toast': '🍞', 'potato-hash': '🍳',
    'chicken-lettuce-wraps': '🥬', 'rice-cooker-chicken': '🍗', 'banana-pancakes': '🥞', 'beef-bolognese': '🥩',
    'tuna-corn-salad': '🥗',
  };
  const tileColor = (id) => TILE_COLORS[RECIPES.findIndex((r) => r.id === id) % TILE_COLORS.length];
  const ingEmoji = (id) => ING_EMOJI[id] || '🥫';

  function mascot(size = 110, float = false) {
    return `<svg class="mascot ${float ? 'float' : ''}" width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 100 120" aria-hidden="true">
      <ellipse cx="50" cy="114" rx="30" ry="5" fill="rgba(46,42,54,.10)"/>
      <rect x="18" y="8" width="64" height="100" rx="24" fill="#FF8A4C"/>
      <path d="M18 44h64" stroke="#E9682A" stroke-width="3"/>
      <rect x="28" y="18" width="5" height="16" rx="2.5" fill="#FFF6EC"/>
      <g class="blink"><circle cx="40" cy="67" r="4.5" fill="#2E2A36"/><circle cx="60" cy="67" r="4.5" fill="#2E2A36"/></g>
      <circle cx="32" cy="77" r="5" fill="#F2607A" opacity=".45"/><circle cx="68" cy="77" r="5" fill="#F2607A" opacity=".45"/>
      <path d="M42 79c4.5 5 11.5 5 16 0" fill="none" stroke="#2E2A36" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------- state ----------
  const defaults = () => ({
    onboarded: false, onbStep: 0, introSlide: 0, tab: 'meals',
    name: '', goals: [],
    inventory: [], // {id, name, qty:number|null, unit, useSoon, custom}
    servings: 2, allergies: [], noAllergies: false, customAllergy: '',
    diet: 'none', noPork: false, maxTime: 'any',
    equipment: ['stove', 'microwave', 'rice_cooker', 'kettle'],
    timerStart: null, chosen: null, checked: {},
  });
  let state = load();
  let showWeak = false;
  let sheetId = null;
  let logoutOpen = false;
  let justLoggedOut = null; // {name} while the goodbye screen shows

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && typeof s === 'object') return { ...defaults(), ...s };
    } catch (e) { /* storage unavailable */ }
    return defaults();
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  // ---------- ingredient lookup ----------
  const NAME_INDEX = new Map();
  for (const [id, ing] of Object.entries(INGREDIENTS)) {
    for (const k of [ing.name, id.replace(/_/g, ' '), ...(ing.aliases || [])]) {
      const n = norm(k);
      if (!NAME_INDEX.has(n)) NAME_INDEX.set(n, id);
      const sing = n.replace(/(es|s)$/, '');
      if (!NAME_INDEX.has(sing)) NAME_INDEX.set(sing, id);
    }
  }
  const findIngredient = (text) => {
    const n = norm(text);
    return NAME_INDEX.get(n) || NAME_INDEX.get(n.replace(/es$/, '')) || NAME_INDEX.get(n.replace(/s$/, '')) || null;
  };

  // ---------- formatting ----------
  function fmtQty(q, unit) {
    if (q == null) return '?';
    let v = round1(q);
    if (unit === 'g' && v >= 1000) return `${round1(v / 1000)} kg`;
    if (unit === 'ml' && v >= 1000) return `${round1(v / 1000)} L`;
    if (COUNTABLE.has(unit) && v === 0.5) v = '½';
    return unit === 'pcs' ? `${v}` : `${v} ${unit}`;
  }
  const buyAmount = (q, unit) => (COUNTABLE.has(unit) ? Math.ceil(q - 1e-9) : Math.ceil(q / 10) * 10);
  const fmtDuration = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // ---------- engine ----------
  const customTerms = () => state.customAllergy.split(',').map(norm).filter(Boolean);
  const allergyAnswered = () => state.noAllergies || state.allergies.length > 0 || customTerms().length > 0;

  function evaluate(recipe) {
    const factor = state.servings / recipe.servings;
    const inv = new Map(state.inventory.filter((x) => !x.custom).map((x) => [x.id, x]));
    const terms = customTerms();
    const reasons = [], skipped = [], lines = [], labelFlags = [];

    for (const ri of recipe.ingredients) {
      const info = INGREDIENTS[ri.id];
      const tags = info.tags || [];
      const problems = [];
      const hits = (info.allergens || []).filter((a) => state.allergies.includes(a));
      if (hits.length) problems.push(`contains ${hits.map((h) => ALLERGEN_LABEL[h].toLowerCase()).join(' & ')}`);
      const termHit = terms.find((t) => norm(`${info.name} ${(info.aliases || []).join(' ')}`).includes(t));
      if (termHit) problems.push(`matches “${termHit}”`);
      if (state.diet !== 'none' && (tags.includes('meat') || tags.includes('seafood'))) problems.push(`not ${state.diet}`);
      if (state.diet === 'vegan' && (tags.includes('egg') || tags.includes('dairy') || tags.includes('animal'))) problems.push('not vegan');
      if (state.noPork && tags.includes('pork')) problems.push('contains pork');

      if (problems.length) {
        const why = `${info.name} — ${[...new Set(problems)].join(', ')}`;
        (ri.optional ? skipped : reasons).push(why);
        continue;
      }
      const may = (info.mayContain || []).filter((a) => state.allergies.includes(a));
      const noteHit = terms.find((t) => norm(info.note || '').includes(t));
      if (may.length || noteHit) {
        labelFlags.push({ name: info.name, text: may.length ? `may contain ${may.map((m) => ALLERGEN_LABEL[m].toLowerCase()).join(', ')}` : `may relate to “${noteHit}”`, note: info.note });
      }

      const need = ri.qty * factor;
      const item = inv.get(ri.id);
      let status, have = null, toBuy = 0;
      if (!item) { status = 'missing'; toBuy = need; }
      else if (item.qty == null) status = 'unknown';
      else {
        have = item.qty;
        if (have >= need - 1e-9) status = 'have';
        else if (have > 0) { status = 'short'; toBuy = need - have; }
        else { status = 'missing'; toBuy = need; }
      }
      lines.push({ id: ri.id, info, optional: ri.optional, need, have, status, toBuy, useSoon: !!(item && item.useSoon) });
    }

    const eq = recipe.equipment.filter((e) => !state.equipment.includes(e));
    if (eq.length) reasons.push(`Needs a ${eq.map((e) => EQUIP_LABEL[e].toLowerCase()).join(', ')}`);
    if (state.maxTime !== 'any' && recipe.time > Number(state.maxTime)) reasons.push(`Takes ${recipe.time} min (your limit is ${state.maxTime})`);

    const req = lines.filter((l) => !l.optional);
    const coverage = req.length ? req.reduce((s, l) => s + (l.status === 'have' || l.status === 'unknown' ? 1 : l.status === 'short' ? l.have / l.need : 0), 0) / req.length : 0;
    const used = req.filter((l) => l.status !== 'missing');
    const soonUsed = lines.filter((l) => l.useSoon && l.status !== 'missing');
    const toBuyCount = req.filter((l) => l.status === 'missing' || l.status === 'short').length;
    const score = coverage * 100 + Math.min(soonUsed.length, 3) * 12 - toBuyCount * 0.5;
    return { recipe, reasons, skipped, lines, labelFlags, coverage, used, soonUsed, toBuyCount, score, excluded: reasons.length > 0 };
  }

  function shoppingList(ev) {
    return ev.lines
      .filter((l) => !l.optional && ['missing', 'short', 'unknown'].includes(l.status))
      .map((l) => (l.status === 'unknown'
        ? { key: l.id, name: l.info.name, amount: `check you have ${fmtQty(l.need, l.info.unit)}`, verify: true }
        : { key: l.id, name: l.info.name, amount: fmtQty(buyAmount(l.toBuy, l.info.unit), l.info.unit), verify: false }));
  }

  function rankedMeals() {
    const evs = RECIPES.map(evaluate);
    return {
      ok: evs.filter((e) => !e.excluded && e.used.length > 0).sort((a, b) => b.score - a.score),
      excluded: evs.filter((e) => e.excluded && e.used.length > 0),
    };
  }

  // ---------- shared fragments ----------
  const tile = (r, cls = 'tile') => `<span class="${cls}" style="background:${tileColor(r.id)}" aria-hidden="true">${RECIPE_EMOJI[r.id] || '🍽️'}</span>`;
  const ring = (pct) => `<span class="ring" style="--p:${pct};--c:${pct >= 80 ? 'var(--leaf)' : pct >= 50 ? 'var(--sun)' : 'var(--ink-3)'}" aria-label="${pct}% match"><b>${pct}%</b></span>`;

  function mealCard(ev) {
    const r = ev.recipe;
    const tags = [];
    if (ev.toBuyCount === 0) tags.push('<span class="tag ok">Nothing to buy</span>');
    if (ev.soonUsed.length) tags.push(`<span class="tag soon">Uses up ${esc(ev.soonUsed.map((l) => l.info.name.toLowerCase()).join(', '))}</span>`);
    if (ev.labelFlags.length) tags.push(`<span class="tag warn">Check label</span>`);
    if (ev.lines.some((l) => l.status === 'unknown' && !l.optional)) tags.push('<span class="tag info">Check amounts</span>');
    return `
      <button type="button" class="mcard" data-open="${r.id}">
        ${tile(r)}
        <span>
          <h3>${esc(r.name)}</h3>
          <div class="meta">${r.time} min · ${ev.toBuyCount ? `${ev.toBuyCount} to buy` : 'all in stock'}</div>
          ${tags.length ? `<div class="tags">${tags.join('')}</div>` : ''}
        </span>
        ${ring(Math.round(ev.coverage * 100))}
      </button>`;
  }

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  // ---------- screens: onboarding ----------
  // 0 welcome · 1 intro slides · 2 name · 3 goals · 4 allergies · 5 diet · 6 kitchen · 7 all set
  const GOALS = [
    ['waste', '🌱', 'Waste less food', 'Use things up before they go off'],
    ['money', '💰', 'Save money', 'Buy only what I need'],
    ['time', '⏱️', 'Cook faster', 'Decide what to eat in seconds'],
    ['learn', '👩‍🍳', 'Learn to cook', 'Simple recipes with clear steps'],
    ['healthy', '🥗', 'Eat better', 'Fewer instant noodles nights'],
  ];
  const INTRO = [
    {
      bg: 'var(--sun)', title: "Tell me what's in your fridge",
      text: "Type it in or tap a chip. Not sure how much you have? That's okay — I'll flag it.",
      art: '<span class="em e1">🥚</span><span class="em e2">🍅</span><span class="em e3">🧅</span><span class="em e4">🥬</span>',
    },
    {
      bg: '#9ADBB5', title: 'Get meals you can cook tonight',
      text: 'Matched to your ingredients, time and equipment — and checked against your allergies.',
      art: '<div class="mini-card"><span class="mt">🍳</span><span><b>Egg fried rice</b><small>20 min · ready</small></span><span class="mp">100%</span></div><div class="mini-card second"><span class="mt" style="background:#FFE2E7">🍅</span><span><b>Tomato & egg</b><small>15 min · 1 to buy</small></span><span class="mp">86%</span></div>',
    },
    {
      bg: '#AFC0FF', title: "Buy only what's missing",
      text: 'A short shopping list means less food in the bin and more money in your pocket.',
      art: '<div class="mini-list"><div><i></i>🫑 Bell pepper<b>1</b></div><div><i class="on"></i>🥦 Broccoli<b>150 g</b></div><div><i></i>🥥 Coconut milk<b>200 ml</b></div></div>',
    },
  ];
  const FORM_STEPS = 5; // name, goals, allergies, diet, kitchen

  function renderOnboarding() {
    const step = state.onbStep;
    if (step === 0) {
      return `
        <div class="onb welcome">
          <div class="onb-body">
            <div class="hero-art"><div class="sunblob"></div><div class="mascot-pos">${mascot(170, true)}</div></div>
            <p class="eyebrow">Hi, I'm Flip</p>
            <h1 class="h1" style="margin-top:6px">Turn your fridge into dinner.</h1>
            <p class="lead">Tell me what you have. I'll find meals you can cook tonight and list only what's missing.</p>
          </div>
          <div class="onb-foot">
            <button class="btn primary block" type="button" data-onb="next">Let's start</button>
            <div class="foot-slot"><p class="fine">Takes about a minute</p></div>
          </div>
        </div>`;
    }

    if (step === 1) {
      const i = Math.min(state.introSlide, INTRO.length - 1);
      const s = INTRO[i];
      const last = i === INTRO.length - 1;
      return `
        <div class="onb intro">
          <div class="onb-top">
            <button class="round-btn" type="button" data-onb="back" aria-label="Back">‹</button>
            <span style="flex:1"></span>
            <button class="link" type="button" data-onb="skip-intro">Skip</button>
          </div>
          <div class="onb-body center" id="intro-swipe">
            <div class="intro-art" style="--bg:${s.bg}" aria-hidden="true">${s.art}</div>
            <h1 class="h1">${s.title}</h1>
            <p class="lead">${s.text}</p>
          </div>
          <div class="onb-foot">
            <button class="btn primary block" type="button" data-onb="intro-next">${last ? "Let's set you up" : 'Next'}</button>
            <div class="foot-slot">
              <div class="dots" role="tablist" aria-label="Intro slides">
                ${INTRO.map((_, n) => `<button type="button" class="${n === i ? 'on' : ''}" data-slide="${n}" aria-label="Slide ${n + 1}" ${n === i ? 'aria-current="true"' : ''}></button>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
    }

    if (step === 7) {
      const allergyText = state.noAllergies && !state.allergies.length && !customTerms().length
        ? 'None'
        : [...state.allergies.map((a) => ALLERGEN_LABEL[a]), ...customTerms()].join(', ');
      const dietText = { none: 'Eats everything', vegetarian: 'Vegetarian', vegan: 'Vegan' }[state.diet] + (state.noPork ? ' · no pork' : '');
      const goalsText = state.goals.length ? state.goals.map((g) => GOALS.find((x) => x[0] === g)[2]).join(', ') : 'Just exploring';
      return `
        <div class="onb welcome done">
          <div class="onb-body">
            <div class="hero-art small"><div class="sunblob" style="background:#9ADBB5"></div><div class="mascot-pos">${mascot(130, true)}</div><span class="confetti c1">🎉</span><span class="confetti c2">✨</span></div>
            <p class="eyebrow">You're all set${state.name ? `, ${esc(state.name)}` : ''}!</p>
            <h1 class="h1" style="margin-top:6px">Let's fill your fridge.</h1>
            <ul class="summary">
              <li><span>🛡️</span><span><small>Allergies</small>${esc(allergyText)}</span></li>
              <li><span>🥗</span><span><small>Diet</small>${esc(dietText)}</span></li>
              <li><span>🍳</span><span><small>Kitchen</small>${esc(state.equipment.map((e) => EQUIP_LABEL[e]).join(', ') || 'No equipment')} · cooks for ${state.servings}</span></li>
              <li><span>🎯</span><span><small>Goals</small>${esc(goalsText)}</span></li>
            </ul>
            <p class="fine" style="margin-top:12px">You can change any of this later in <b>Me</b>.</p>
          </div>
          <div class="onb-foot">
            <button class="btn primary block" type="button" data-onb="finish">Add my first ingredients</button>
            <div class="foot-slot"><button class="btn secondary block" type="button" data-onb="finish-sample">Try with a sample fridge</button></div>
          </div>
        </div>`;
    }

    // form steps 2–6
    const n = step - 1; // 1..5
    const skippable = step === 2 || step === 3;
    const top = `
      <div class="onb-top">
        <button class="round-btn" type="button" data-onb="back" aria-label="Back">‹</button>
        <div class="progress" aria-label="Step ${n} of ${FORM_STEPS}"><i style="width:${(n / FORM_STEPS) * 100}%"></i></div>
        ${skippable ? '<button class="link" type="button" data-onb="next">Skip</button>' : ''}
      </div>`;
    let body = '', canGo = true;
    const eyebrow = (extra = '') => `<p class="eyebrow">Step ${n} of ${FORM_STEPS}${extra}</p>`;

    if (step === 2) {
      body = `${eyebrow()}
        <h1 class="h1" style="margin-top:6px">Nice to meet you! What should I call you?</h1>
        <p class="lead">Just a first name or nickname.</p>
        <div class="field" style="margin-top:22px">
          <label for="user-name">Your name</label>
          <input class="input" id="user-name" value="${esc(state.name)}" placeholder="e.g. Thuta" maxlength="30" autocomplete="given-name" enterkeyhint="next">
        </div>`;
    } else if (step === 3) {
      body = `${eyebrow()}
        <h1 class="h1" style="margin-top:6px">What brings you here${state.name ? `, ${esc(state.name)}` : ''}?</h1>
        <p class="lead">Pick as many as you like.</p>
        <div class="big-choice section">
          ${GOALS.map(([v, e, t, s]) => `<label><input type="checkbox" name="goal" value="${v}" ${state.goals.includes(v) ? 'checked' : ''}><span class="emo">${e}</span><span>${t}<small>${s}</small></span></label>`).join('')}
        </div>`;
    } else if (step === 4) {
      canGo = allergyAnswered();
      body = `${eyebrow(' · Safety first')}
        <h1 class="h1" style="margin-top:6px">Any food allergies?</h1>
        <p class="lead">I check every ingredient against these. This one can't be skipped.</p>
        <div class="section">${allergyControls()}</div>
        <div class="callout warn"><span class="ic">🏷️</span><div><b>Always check labels</b>Sauces and spice mixes vary by brand. FridgeFlip can't guarantee a meal is allergy-safe.</div></div>`;
    } else if (step === 5) {
      body = `${eyebrow()}
        <h1 class="h1" style="margin-top:6px">How do you eat?</h1>
        <p class="lead">I'll only suggest meals that fit.</p>
        <div class="section">${dietControls()}</div>`;
    } else {
      body = `${eyebrow()}
        <h1 class="h1" style="margin-top:6px">What's in your kitchen?</h1>
        <p class="lead">Pick the equipment you can use.</p>
        <div class="section">${kitchenControls()}</div>`;
    }
    return `
      <div class="onb">
        ${top}
        <div class="onb-body">${body}</div>
        <div class="onb-foot">
          <button class="btn primary block" type="button" data-onb="next" ${canGo ? '' : 'disabled'}>Continue</button>
          <div class="foot-slot">${step === 4 ? `<p class="fine" id="allergy-hint" ${canGo ? 'hidden' : ''}>Choose your allergies, or “I have no food allergies”.</p>` : ''}</div>
        </div>
      </div>`;
  }

  function allergyControls() {
    return `
      <div class="pills">
        ${ALLERGENS.map((a) => `<label class="pill danger"><input type="checkbox" name="allergy" value="${a.id}" ${state.allergies.includes(a.id) ? 'checked' : ''}><span>${esc(a.label)}</span></label>`).join('')}
      </div>
      <label class="toggle-row ${state.noAllergies ? 'on' : ''}">
        <span>I have no food allergies</span>
        <span class="switch"><input type="checkbox" id="no-allergies" ${state.noAllergies ? 'checked' : ''}><i></i></span>
      </label>
      <div class="field">
        <label for="custom-allergy">Anything else to avoid?</label>
        <input class="input" id="custom-allergy" value="${esc(state.customAllergy)}" placeholder="e.g. mustard, coconut, celery" autocomplete="off">
      </div>`;
  }

  function dietControls() {
    const opts = [
      ['none', '🍽️', 'I eat everything', 'No restrictions'],
      ['vegetarian', '🥦', 'Vegetarian', 'No meat or seafood'],
      ['vegan', '🌱', 'Vegan', 'No animal products'],
    ];
    return `
      <div class="big-choice" role="radiogroup" aria-label="Diet">
        ${opts.map(([v, e, t, s]) => `<label><input type="radio" name="diet" value="${v}" ${state.diet === v ? 'checked' : ''}><span class="emo">${e}</span><span>${t}<small>${s}</small></span></label>`).join('')}
      </div>
      <label class="toggle-row ${state.noPork ? 'on' : ''}">
        <span>No pork</span>
        <span class="switch"><input type="checkbox" id="no-pork" ${state.noPork ? 'checked' : ''}><i></i></span>
      </label>`;
  }

  function kitchenControls() {
    return `
      <div class="pills">
        ${EQUIPMENT.map((e) => `<label class="pill leaf"><input type="checkbox" name="equip" value="${e.id}" ${state.equipment.includes(e.id) ? 'checked' : ''}><span>${esc(e.label)}</span></label>`).join('')}
      </div>
      <div class="row" style="margin-top:22px">
        <span style="font-weight:800">I usually cook for</span>
        ${servingsStepper()}
      </div>`;
  }

  const servingsStepper = () => `
    <span class="stepper" role="group" aria-label="Servings">
      <button type="button" data-serv="-1" aria-label="Fewer servings">−</button>
      <output aria-live="polite">${state.servings}</output>
      <button type="button" data-serv="1" aria-label="More servings">+</button>
    </span>`;

  // ---------- screens: meals ----------
  function renderMeals() {
    const head = `
      <div class="greet">
        <div><p class="eyebrow">${greeting()}${state.name ? `, ${esc(state.name)}` : ''}</p><h1 class="h1" style="margin-top:4px">What's cooking tonight?</h1></div>
        ${mascot(64)}
      </div>`;

    if (!allergyAnswered()) {
      return head + `<div class="callout danger"><span class="ic">⚠️</span><div><b>Tell us about allergies first</b>We won't suggest meals until you answer the allergy question.<br><button class="link" type="button" data-goto="me" style="margin-top:6px">Go to allergies →</button></div></div>`;
    }
    const real = state.inventory.filter((x) => !x.custom);
    if (!real.length) {
      return head + `
        <div class="empty">
          ${mascot(110, true)}
          <h3>My shelves are empty!</h3>
          <p>Add a few things you have at home and I'll find meals you can make.</p>
          <button class="btn primary" type="button" data-goto="fridge">Add ingredients</button>
          <div style="margin-top:12px"><button class="link" type="button" data-scenario="sample">or try a sample fridge</button></div>
        </div>`;
    }

    const { ok, excluded } = rankedMeals();
    let hero = '';
    let list = ok;
    const chosen = state.chosen && RECIPES.find((r) => r.id === state.chosen.recipeId);
    if (chosen) {
      const n = shoppingList(evaluate(chosen)).length;
      hero = `
        <button type="button" class="hero leaf" data-goto="list">
          <p class="eyebrow">Tonight's meal</p>
          <h2>${esc(chosen.name)}</h2>
          <p class="meta">${n ? `${plural(n, 'thing')} on your list` : 'You have everything'}</p>
          <span class="go">Open list →</span>
          <span class="emo-big" aria-hidden="true">${RECIPE_EMOJI[chosen.id] || '🍽️'}</span>
        </button>`;
    } else if (ok.length) {
      const top = ok[0];
      list = ok.slice(1);
      hero = `
        <button type="button" class="hero" data-open="${top.recipe.id}">
          <p class="eyebrow">Best match · ${Math.round(top.coverage * 100)}%</p>
          <h2>${esc(top.recipe.name)}</h2>
          <p class="meta">${top.recipe.time} min · ${top.toBuyCount ? `${top.toBuyCount} to buy` : 'nothing to buy'}</p>
          <span class="go">See recipe →</span>
          <span class="emo-big" aria-hidden="true">${RECIPE_EMOJI[top.recipe.id] || '🍽️'}</span>
        </button>`;
    }

    const soon = state.inventory.filter((x) => x.useSoon);
    const soonHTML = soon.length ? `
      <div class="section">
        <div class="section-head"><h2 class="h2">Use these soon</h2></div>
        <div class="soon-strip">${soon.map((x) => `<span class="soon-chip"><span aria-hidden="true">${ingEmoji(x.id)}</span>${esc(x.name)}</span>`).join('')}</div>
      </div>` : '';

    const notes = [];
    const unknown = state.inventory.filter((x) => x.qty == null);
    if (unknown.length) notes.push(`<div class="callout warn"><span class="ic">❓</span><div><b>${plural(unknown.length, 'item')} without an amount</b>${unknown.map((x) => esc(x.name)).join(', ')}. I'll treat ${unknown.length > 1 ? 'them' : 'it'} as available and remind you to check.</div></div>`);
    const customs = state.inventory.filter((x) => x.custom);
    if (customs.length) notes.push(`<div class="callout"><span class="ic">📚</span><div><b>Not in my recipes yet</b>${customs.map((x) => esc(x.name)).join(', ')}</div></div>`);

    const strong = list.filter((e) => e.coverage >= 0.5);
    const weak = list.filter((e) => e.coverage < 0.5);
    const shown = strong.length ? (showWeak ? list : strong) : list;
    const times = [['any', 'Any time'], ['15', '≤ 15 min'], ['30', '≤ 30 min'], ['45', '≤ 45 min']];

    return head + hero + soonHTML + `
      <div class="section">
        <div class="section-head"><h2 class="h2">Meals you can make</h2><span class="muted small">${plural(ok.filter((e) => e.coverage >= 0.5).length, 'good match').replace('matchs', 'matches')}</span></div>
        <div class="filters">
          ${servingsStepper()}
          ${times.map(([v, t]) => `<button type="button" class="fchip ${String(state.maxTime) === v ? 'on' : ''}" data-time="${v}">${t}</button>`).join('')}
        </div>
        ${notes.join('')}
        <div class="cards" style="margin-top:14px">
          ${shown.length ? shown.map(mealCard).join('') : (ok.length ? '' : `<div class="empty"><h3>Nothing fits yet</h3><p>Try adding ingredients or allowing more time.</p></div>`)}
        </div>
        ${strong.length && weak.length ? `<button type="button" class="btn ghost block" data-more>${showWeak ? 'Show fewer' : `Show ${plural(weak.length, 'weaker match')}`}</button>` : ''}
        ${excluded.length ? `
          <details class="hidden-list">
            <summary>${plural(excluded.length, 'meal')} hidden for your safety & settings</summary>
            <ul>${excluded.map((e) => `<li><b>${esc(e.recipe.name)}</b>: ${e.reasons.map(esc).join('; ')}</li>`).join('')}</ul>
          </details>` : ''}
      </div>`;
  }

  // ---------- screens: fridge ----------
  function renderFridge() {
    const items = state.inventory.map((x, i) => `
      <li class="${x.useSoon ? 'soon' : ''}">
        <span class="tile" style="background:${x.useSoon ? 'var(--sun-l)' : 'var(--cream)'}" aria-hidden="true">${x.custom ? '🛒' : ingEmoji(x.id)}</span>
        <span class="body">
          <span class="nm">${esc(x.name)}${x.custom ? '<small>Not in recipes yet</small>' : ''}</span>
          <span class="qty">
            <input type="number" inputmode="decimal" min="0" step="any" value="${x.qty ?? ''}" placeholder="?" data-qty="${i}" class="${x.qty == null ? 'unknown' : ''}" aria-label="Amount of ${esc(x.name)}">
            <span class="unit">${esc(x.unit)}</span>
            <button type="button" class="mini ${x.useSoon ? 'on' : ''}" data-soon="${i}" aria-pressed="${x.useSoon}">${x.useSoon ? '⏳ Use soon' : 'Use soon?'}</button>
          </span>
        </span>
        <button type="button" class="mini x" data-remove="${i}" aria-label="Remove ${esc(x.name)}">✕</button>
      </li>`).join('');

    return `
      <p class="eyebrow">My fridge</p>
      <h1 class="h1" style="margin-top:4px">What do you have?</h1>
      <div class="fridge-layout">
      <form class="add-card" id="add-form" autocomplete="off">
        <div class="add-grid">
          <div class="name name-row">
          <div class="combo">
            <span class="search-ic" aria-hidden="true">🔍</span>
            <input class="input" id="ing-name" placeholder="Search an ingredient…" aria-label="Ingredient" required
              role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggest" enterkeyhint="done">
            <ul class="suggest" id="suggest" role="listbox" hidden></ul>
          </div>
          <button type="button" class="scan-btn" data-scan-open aria-label="Scan groceries with the camera" title="Scan groceries">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 10.6 3.5h2.8a1.5 1.5 0 0 1 1.3.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/></svg>
          </button>
          </div>
          <input class="input" id="ing-qty" type="number" inputmode="decimal" min="0" step="any" placeholder="Amt" aria-label="Amount">
          <select class="input" id="ing-unit" aria-label="Unit"><option>pcs</option></select>
          <button class="btn primary sm" type="submit">Add</button>
        </div>
        <p class="hint">Not sure how much? Leave the amount blank — I'll flag it.</p>
        <div class="quick" aria-label="Quick add">
          ${QUICK.filter((id) => !state.inventory.some((x) => x.id === id)).map((id) => `<button type="button" data-quick="${id}"><span aria-hidden="true">${ingEmoji(id)}</span>${esc(INGREDIENTS[id].name)}</button>`).join('')}
        </div>
      </form>
      <div class="section">
        ${state.inventory.length ? `
          <div class="section-head"><h2 class="h2">In your fridge</h2><span class="muted small">${plural(state.inventory.length, 'item')}</span></div>
          <ul class="inv">${items}</ul>`
        : `<div class="empty">${mascot(90, true)}<h3>Nothing here yet</h3><p>Scan your groceries, search, or tap a chip to add what you have.</p><button class="btn primary" type="button" data-scan-open>📷 Scan groceries</button></div>`}
      </div>
      </div>
      ${state.inventory.length ? `<div class="action-bar">
        <button class="btn primary block" type="button" data-goto="meals">Find meals →</button>
        <div class="foot-slot"><p class="fine">${plural(state.inventory.length, 'item')} in your fridge${state.inventory.some((x) => x.useSoon) ? ` · ${state.inventory.filter((x) => x.useSoon).length} to use soon` : ''}</p></div>
      </div>` : ''}`;
  }

  // in-app autocomplete (replaces the browser's native dropdown)
  let suggestIdx = -1;
  let suggestIds = [];
  function searchIngredients(q) {
    const n = norm(q);
    if (!n) return [];
    const scored = [];
    for (const [id, ing] of Object.entries(INGREDIENTS)) {
      let best = 99;
      [ing.name, ...(ing.aliases || [])].map(norm).forEach((k, idx) => {
        const alias = idx > 0 ? 0.5 : 0; // the real name beats nicknames like "toast" for bread
        if (k === n) best = Math.min(best, 0 + alias);
        else if (k.startsWith(n)) best = Math.min(best, 1 + alias);
        else if (k.split(/[\s(]+/).some((w) => w.startsWith(n))) best = Math.min(best, 2 + alias);
        else if (k.includes(n)) best = Math.min(best, 3 + alias);
      });
      if (best < 99) scored.push([best, id]);
    }
    return scored.sort((a, b) => a[0] - b[0] || INGREDIENTS[a[1]].name.localeCompare(INGREDIENTS[b[1]].name)).slice(0, 5).map((x) => x[1]);
  }
  function renderSuggest() {
    const input = $('#ing-name'), box = $('#suggest');
    if (!input || !box) return;
    const q = input.value.trim();
    suggestIds = searchIngredients(q);
    const exact = suggestIds.some((id) => norm(INGREDIENTS[id].name) === norm(q));
    if (!q || (exact && suggestIds.length === 1)) { hideSuggest(); return; }
    const have = new Set(state.inventory.map((x) => x.id));
    box.innerHTML = suggestIds.map((id, n) => `
      <li role="none" class="${n === suggestIdx ? 'active' : ''}">
        <button type="button" role="option" aria-selected="${n === suggestIdx}" data-pick="${id}">
          <span class="se">${ingEmoji(id)}</span><span class="sn">${esc(INGREDIENTS[id].name)}</span><span class="su">${have.has(id) ? '✓ in fridge' : esc(INGREDIENTS[id].unit)}</span>
        </button>
      </li>`).join('')
      + (exact ? '' : `<li role="none" class="new"><button type="button" role="option" aria-selected="false" data-pick-new><span class="se">➕</span><span class="sn">Add “${esc(q)}”</span><span class="su">new item</span></button></li>`);
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function hideSuggest() {
    const box = $('#suggest');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    $('#ing-name')?.setAttribute('aria-expanded', 'false');
    suggestIdx = -1;
  }
  function pickSuggestion(id) {
    $('#ing-name').value = INGREDIENTS[id].name;
    hideSuggest();
    updateUnitSelect();
    $('#ing-qty').focus();
  }

  function updateUnitSelect() {
    const sel = $('#ing-unit');
    if (!sel) return;
    const id = findIngredient($('#ing-name').value || '');
    const unit = id ? INGREDIENTS[id].unit : 'pcs';
    if (sel.dataset.base === unit) return;
    sel.dataset.base = unit;
    const opts = UNIT_ALT[unit] ? Object.keys(UNIT_ALT[unit]) : [unit];
    sel.innerHTML = opts.map((u) => `<option value="${u}">${u}</option>`).join('');
    const single = opts.length === 1;
    sel.classList.toggle('single', single);
    sel.tabIndex = single ? -1 : 0;
    sel.setAttribute('aria-label', single ? `Unit: ${unit}` : 'Unit');
  }

  // ---------- screens: list ----------
  function renderList() {
    const c = state.chosen;
    const recipe = c && RECIPES.find((r) => r.id === c.recipeId);
    const head = `<p class="eyebrow">Shopping list</p><h1 class="h1" style="margin-top:4px">Only what's missing</h1>`;
    if (!recipe) {
      return head + `
        <div class="empty">${mascot(100, true)}<h3>No meal picked yet</h3>
          <p>Choose a meal and I'll list just the things you need to buy.</p>
          <button class="btn primary" type="button" data-goto="meals">Browse meals</button></div>`;
    }
    const ev = evaluate(recipe);
    const list = shoppingList(ev);
    return head + `
      <div class="list-layout">
      <div class="meal-head">
        ${tile(recipe)}
        <div>
          <h2>${esc(recipe.name)}</h2>
          <p class="muted small" style="font-weight:700">${plural(state.servings, 'serving')} · ${recipe.time} min${c.seconds != null ? ` · picked in ${fmtDuration(c.seconds)}` : ''}</p>
          <button class="link" type="button" data-open="${recipe.id}" style="margin-top:4px">View recipe →</button>
        </div>
      </div>
      <div class="list-warn">
      ${ev.excluded ? `<div class="callout danger"><span class="ic">⚠️</span><div><b>This meal no longer fits your settings</b>${ev.reasons.map(esc).join('; ')}</div></div>` : ''}
      ${ev.labelFlags.length ? `<div class="callout warn"><span class="ic">🏷️</span><div><b>Check these labels</b>${ev.labelFlags.map((f) => `${esc(f.name)} (${esc(f.text)})`).join('; ')}</div></div>` : ''}
      </div>
      <div class="section list-main">
        ${list.length ? `<ul class="checklist">${list.map((s) => {
          const done = !!state.checked[`${recipe.id}:${s.key}`];
          return `<li class="${done ? 'done' : ''} ${s.verify ? 'verify' : ''}"><label><input type="checkbox" data-check="${recipe.id}:${s.key}" ${done ? 'checked' : ''}><span class="box"></span><span class="nm">${ingEmoji(s.key)} ${esc(s.name)}</span><span class="amt">${esc(s.amount)}</span></label></li>`;
        }).join('')}</ul>`
        : `<div class="all-good">🎉 You have everything — time to cook!</div>`}
      </div>
      <p class="fine list-note">“I cooked it” takes the used amounts out of your fridge.</p>
      </div>
      <div class="action-bar">
        ${list.length
          ? `<button class="btn primary block" type="button" data-share>Share list</button>
             <div class="foot-slot two"><button class="btn secondary" type="button" data-cooked>I cooked it</button><button class="btn secondary" type="button" data-unchoose>Change meal</button></div>`
          : `<button class="btn primary block" type="button" data-cooked>I cooked it</button>
             <div class="foot-slot two"><button class="btn secondary" type="button" data-open="${recipe.id}">View recipe</button><button class="btn secondary" type="button" data-unchoose>Change meal</button></div>`}
      </div>`;
  }

  // ---------- screens: me ----------
  function renderMe() {
    const answered = allergyAnswered();
    return `
      <div class="greet">
        <div><p class="eyebrow">Profile</p><h1 class="h1" style="margin-top:4px">Your settings</h1></div>
        ${mascot(60)}
      </div>
      <div class="section">
        <div class="account">
          <span class="avatar" aria-hidden="true">${state.name ? esc(state.name.charAt(0).toUpperCase()) : '🙂'}</span>
          <div>
            <b>${state.name ? esc(state.name) : 'Guest'}</b>
            <small>${state.inventory.length ? `${plural(state.inventory.length, 'item')} in your fridge` : 'Fridge is empty'} · saved on this phone</small>
          </div>
        </div>
        <div class="me-cols">
        <div class="group">
          <h3>About you</h3>
          <div class="field" style="margin-top:0">
            <label for="user-name">Name</label>
            <input class="input" id="user-name" value="${esc(state.name)}" placeholder="What should Flip call you?" maxlength="30" autocomplete="given-name">
          </div>
          <p class="small" style="font-weight:800;color:var(--ink-2);margin:14px 0 8px">Your goals</p>
          <div class="pills">
            ${GOALS.map(([v, e, t]) => `<label class="pill"><input type="checkbox" name="goal" value="${v}" ${state.goals.includes(v) ? 'checked' : ''}><span><span aria-hidden="true">${e}</span>${t}</span></label>`).join('')}
          </div>
        </div>
        <div class="group">
          <h3>Allergies <span class="badge-req ${answered ? 'ok' : ''}">${answered ? 'Answered' : 'Required'}</span></h3>
          ${allergyControls()}
        </div>
        <div class="group"><h3>Diet</h3>${dietControls()}</div>
        <div class="group"><h3>Kitchen</h3>${kitchenControls()}</div>
        <div class="group">
          <h3>🧪 Test mode</h3>
          <p class="muted small">For your user tests: the timer starts at the first ingredient and stops when a meal is chosen.</p>
          <div class="row" style="margin-top:12px">
            <span class="timer" id="timer">${state.timerStart ? fmtDuration(Math.round((Date.now() - state.timerStart) / 1000)) : '0s'}</span>
            <button class="btn soft sm" type="button" data-reset>Start new test</button>
          </div>
          <div class="field">
            <label for="scenario">Load a test scenario</label>
            <select class="input" id="scenario">
              <option value="">Choose…</option>
              <option value="sample">Sample student fridge</option>
              <option value="allergy">Allergy: peanuts + shellfish</option>
              <option value="short">Not enough food (4 servings)</option>
              <option value="missing">Missing information</option>
            </select>
          </div>
        </div>
        <div class="group">
          <h3>Recipe data</h3>
          <p class="muted small">${RECIPES.length} team-curated recipes. Export them as a knowledge base to upload to Dify.</p>
          <button class="btn soft sm" type="button" data-export style="margin-top:12px">Export for Dify (.md)</button>
        </div>
        <div class="group">
          <h3>Account</h3>
          <div class="row-list">
            <button class="row-btn" type="button" data-redo><span class="ri" aria-hidden="true">👋</span><span>Replay welcome</span><span class="chev" aria-hidden="true">›</span></button>
            <button class="row-btn danger" type="button" data-logout><span class="ri" aria-hidden="true">🚪</span><span>Log out</span><span class="chev" aria-hidden="true">›</span></button>
          </div>
        </div>
        </div>
        <p class="fine" style="margin-top:18px;text-align:center">FridgeFlip checks ingredients against your allergies but cannot guarantee allergy safety. Always read product labels.</p>
        <p class="fine" style="margin-top:6px;text-align:center">FridgeFlip prototype · v0.1</p>
      </div>`;
  }

  // ---------- log out ----------
  function logoutSheetHTML() {
    return `
      <div class="confirm">
        <div class="grab"></div>
        <div class="confirm-art" aria-hidden="true">${mascot(84)}</div>
        <h2 id="sheet-title">Log out${state.name ? `, ${esc(state.name)}` : ''}?</h2>
        <p class="lead">Your fridge, shopping list and profile are only saved on this phone, so logging out will clear them.</p>
        <ul class="confirm-list">
          <li><span aria-hidden="true">🧊</span>${plural(state.inventory.length, 'item')} in your fridge</li>
          <li><span aria-hidden="true">🛡️</span>Your allergy & diet settings</li>
          ${state.chosen ? '<li><span aria-hidden="true">🛒</span>Your current shopping list</li>' : ''}
        </ul>
        <div class="confirm-actions">
          <button class="btn danger block" type="button" data-logout-confirm>Log out</button>
          <button class="btn secondary block" type="button" data-close-sheet>Stay logged in</button>
        </div>
      </div>`;
  }

  function renderGoodbye() {
    return `
      <div class="onb welcome goodbye">
        <div class="onb-body">
          <div class="hero-art small"><div class="sunblob" style="background:#AFC0FF"></div><div class="mascot-pos">${mascot(130, true)}</div><span class="confetti c1">👋</span></div>
          <p class="eyebrow">You're logged out</p>
          <h1 class="h1" style="margin-top:6px">See you soon${justLoggedOut.name ? `, ${esc(justLoggedOut.name)}` : ''}!</h1>
          <p class="lead">Your data has been cleared from this phone. Come back whenever your fridge needs flipping.</p>
        </div>
        <div class="onb-foot">
          <button class="btn primary block" type="button" data-start-again>Start again</button>
          <div class="foot-slot"></div>
        </div>
      </div>`;
  }

  // ---------- recipe sheet ----------
  const STATUS_TEXT = { have: 'Have it', short: 'Not enough', missing: 'To buy', unknown: 'Check' };

  function renderSheet() {
    const wrap = $('#sheet-wrap');
    const recipe = sheetId && RECIPES.find((r) => r.id === sheetId);
    if (logoutOpen) {
      $('#sheet').innerHTML = logoutSheetHTML();
      $('#sheet').classList.add('small-sheet');
      if (wrap.hidden) { wrap.hidden = false; setTimeout(() => $('[data-close-sheet].btn', wrap)?.focus(), 50); }
      return;
    }
    $('#sheet').classList.remove('small-sheet');
    if (!recipe) { wrap.hidden = true; return; }
    const ev = evaluate(recipe);
    const n = shoppingList(ev).length;
    $('#sheet').innerHTML = `
      <div class="sheet-hero" style="background:${tileColor(recipe.id)}">
        <div class="grab"></div>
        <button class="round-btn close" type="button" data-close-sheet aria-label="Close">✕</button>
        <div class="emo-xl" aria-hidden="true">${RECIPE_EMOJI[recipe.id] || '🍽️'}</div>
        <h2 id="sheet-title">${esc(recipe.name)}</h2>
        <div class="chips-row">
          <span class="chip-i">⏱ ${recipe.time} min</span>
          <span class="chip-i">${Math.round(ev.coverage * 100)}% match</span>
          <span class="chip-i">${recipe.equipment.length ? recipe.equipment.map((e) => EQUIP_LABEL[e]).join(', ') : 'No cooking'}</span>
        </div>
      </div>
      <div class="sheet-body">
        ${ev.excluded ? `<div class="callout danger"><span class="ic">⚠️</span><div><b>Hidden from your suggestions</b>${ev.reasons.map(esc).join('; ')}</div></div>` : ''}
        ${ev.labelFlags.length ? `<div class="callout warn"><span class="ic">🏷️</span><div><b>Check product labels</b>${ev.labelFlags.map((f) => `<div>${esc(f.name)}: ${esc(f.text)}${f.note ? ` — ${esc(f.note)}` : ''}</div>`).join('')}</div></div>` : ''}
        <div class="section">
          <div class="section-head"><h2 class="h2">Ingredients</h2>${servingsStepper()}</div>
          <ul class="ing-rows">
            ${ev.lines.map((l) => `<li><span class="nm">${ingEmoji(l.id)} ${esc(l.info.name)}${l.optional ? ' <small>optional</small>' : ''}</span><span class="need">${fmtQty(l.need, l.info.unit)}</span><span class="st ${l.status}">${STATUS_TEXT[l.status]}</span></li>`).join('')}
            ${ev.skipped.map((s) => `<li><span class="nm small">${esc(s)}</span><span></span><span class="st skip">Left out</span></li>`).join('')}
          </ul>
          <p class="fine" style="margin-top:8px">Also uses: ${BASICS.join(', ')}. Amounts are scaled by fixed calculation for ${plural(state.servings, 'serving')}.</p>
        </div>
        <div class="section">
          <h2 class="h2" style="margin-bottom:12px">Steps</h2>
          <ol class="steps">${recipe.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          <p class="fine" style="margin-top:10px">Source: team-curated starter recipe — verify before your demo. FridgeFlip can't guarantee allergy safety.</p>
        </div>
      </div>
      <div class="sheet-cta">
        ${ev.excluded
          ? '<button class="btn primary block" type="button" data-close-sheet>Back to meals</button><div class="foot-slot"></div>'
          : `<button class="btn primary block" type="button" data-choose="${recipe.id}">Cook this${n ? ` · ${plural(n, 'item')} to buy` : ''}</button>
             <div class="foot-slot"><button class="btn secondary block" type="button" data-close-sheet>Not now</button></div>`}
      </div>`;
    if (wrap.hidden) {
      wrap.hidden = false;
      $('#sheet').scrollTop = 0;
      setTimeout(() => $('.close', wrap)?.focus(), 50);
    }
  }

  // ---------- scanner: photo (AI) + barcode ----------
  // Photo: snap or upload a picture → /api/scan (Claude, on the server) lists the food it sees
  //        → the user ticks what to add, fixes names/amounts → added to the fridge.
  // Barcode: camera reads a product barcode → Open Food Facts lookup → one item.
  const ZXING_URL = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
  const OFF_ALLERGEN = {
    'en:milk': 'milk', 'en:eggs': 'eggs', 'en:fish': 'fish', 'en:crustaceans': 'shellfish', 'en:molluscs': 'shellfish',
    'en:nuts': 'treenuts', 'en:peanuts': 'peanuts', 'en:gluten': 'wheat', 'en:soybeans': 'soybeans', 'en:sesame-seeds': 'sesame',
  };
  const SORTED_INGS = Object.entries(INGREDIENTS).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const scan = {
    open: false, kind: 'photo', mode: 'camera', error: '', added: 0, stream: null, reader: null, timer: null, busy: false,
    code: '', product: null, match: '', qty: null, // barcode
    photo: '', items: [], // photo: [{name, id, qty, on, confidence}]
  };
  let zxingPromise = null;

  function loadZXing() {
    if (window.ZXing) return Promise.resolve();
    zxingPromise = zxingPromise || new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = ZXING_URL;
      s.onload = resolve;
      s.onerror = () => { zxingPromise = null; reject(new Error('scanner-load')); };
      document.head.appendChild(s);
    });
    return zxingPromise;
  }
  async function nativeDetector() {
    try {
      if (!('BarcodeDetector' in window)) return null;
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (!formats.includes('ean_13')) return null;
      return new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'].filter((f) => formats.includes(f)) });
    } catch (e) { return null; }
  }
  const cameraError = (e) => (e && e.message === 'scanner-load' ? 'offline'
    : e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied'
      : e && (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') ? 'nocamera' : 'other');

  function openScanner(kind = 'photo') {
    scan.open = true; scan.added = 0;
    let el = $('#scanner');
    if (!el) {
      el = document.createElement('section');
      el.id = 'scanner';
      el.className = 'scanner';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Scan groceries');
      el.innerHTML = `
        <div class="scan-top">
          <button class="scan-icon-btn" type="button" data-scan-close aria-label="Close scanner">✕</button>
          <div class="scan-tabs" role="tablist" aria-label="Scan mode">
            <button type="button" role="tab" data-scan-kind="photo">📷 Photo</button>
            <button type="button" role="tab" data-scan-kind="barcode">▦ Barcode</button>
          </div>
          <span class="scan-count" id="scan-count" aria-live="polite"></span>
        </div>
        <div class="scan-view">
          <video id="scan-video" playsinline muted autoplay></video>
          <img id="scan-photo" alt="Your photo" hidden>
          <div class="scan-frame" aria-hidden="true"><i class="laser"></i></div>
        </div>
        <div class="scan-panel" id="scan-panel"></div>`;
      $('#app').appendChild(el);
    }
    el.hidden = false;
    document.body.classList.add('scanning');
    switchKind(kind);
  }

  function switchKind(kind) {
    stopCamera();
    scan.kind = kind; scan.error = ''; scan.busy = false;
    const el = $('#scanner');
    el.classList.toggle('kind-photo', kind === 'photo');
    el.classList.toggle('kind-barcode', kind === 'barcode');
    $$('.scan-tabs [data-scan-kind]', el).forEach((b) => {
      const on = b.dataset.scanKind === kind;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    if (kind === 'photo') startPhotoCamera(); else startCamera();
  }

  function closeScanner() {
    stopCamera();
    scan.open = false;
    const el = $('#scanner');
    if (el) el.hidden = true;
    document.body.classList.remove('scanning');
    const n = scan.added;
    commit();
    if (n) toast(`Added ${plural(n, 'item')} to your fridge`);
  }

  function stopCamera() {
    clearTimeout(scan.timer);
    if (scan.reader) { try { scan.reader.reset(); } catch (e) { /* ignore */ } scan.reader = null; }
    if (scan.stream) { scan.stream.getTracks().forEach((t) => t.stop()); scan.stream = null; }
    const v = $('#scan-video');
    if (v) { try { v.pause(); } catch (e) { /* ignore */ } v.srcObject = null; }
  }

  function showPhoto(src) {
    const img = $('#scan-photo');
    if (!img) return;
    if (src) { img.src = src; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
  }

  // ----- photo mode -----
  async function startPhotoCamera() {
    scan.mode = 'camera'; scan.photo = ''; scan.items = [];
    showPhoto('');
    renderScanPanel();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { scan.mode = 'camera-error'; scan.error = 'unsupported'; renderScanPanel(); return; }
    try {
      scan.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!scan.open || scan.kind !== 'photo') { stopCamera(); return; }
      const v = $('#scan-video');
      v.srcObject = scan.stream;
      await v.play().catch(() => {});
    } catch (e) {
      stopCamera();
      if (!scan.open) return;
      scan.mode = 'camera-error'; scan.error = cameraError(e); renderScanPanel();
    }
  }

  function toJpeg(source, w, h) {
    const max = 1280; // plenty for spotting food, small enough to upload quickly
    const s = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  }

  function snapPhoto() {
    const v = $('#scan-video');
    if (!v || !v.videoWidth) { toast('Camera is still starting — try again'); return; }
    if (navigator.vibrate) navigator.vibrate(30);
    analyzePhoto(toJpeg(v, v.videoWidth, v.videoHeight));
  }

  async function photoFromFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast('Please choose a photo'); return; }
    try {
      let src;
      if ('createImageBitmap' in window) {
        const bmp = await createImageBitmap(file);
        src = toJpeg(bmp, bmp.width, bmp.height);
        bmp.close && bmp.close();
      } else {
        const url = URL.createObjectURL(file);
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        src = toJpeg(img, img.naturalWidth, img.naturalHeight);
        URL.revokeObjectURL(url);
      }
      analyzePhoto(src);
    } catch (e) { toast("Couldn't open that photo"); }
  }

  async function analyzePhoto(dataUrl) {
    stopCamera();
    scan.photo = dataUrl; scan.mode = 'analyzing'; scan.items = [];
    showPhoto(dataUrl);
    renderScanPanel();
    let status = 0, body = null;
    try {
      const res = await fetch('api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUrl.split(',')[1],
          mediaType: 'image/jpeg',
          ingredients: SORTED_INGS.map(([id, x]) => ({ id, name: x.name, unit: x.unit })),
        }),
      });
      status = res.status;
      body = await res.json().catch(() => null);
    } catch (e) { status = -1; }
    if (!scan.open || scan.kind !== 'photo' || scan.photo !== dataUrl) return;

    if (status === 200 && body && Array.isArray(body.items)) {
      scan.items = body.items
        .filter((it) => it && typeof it.name === 'string' && it.name.trim())
        .map((it) => {
          const id = INGREDIENTS[it.ingredient_id] ? it.ingredient_id : '__custom';
          const qty = typeof it.quantity === 'number' && it.quantity > 0 ? round1(it.quantity) : null;
          return { name: it.name.trim().slice(0, 40), id, qty, confidence: it.confidence || 'medium', on: it.confidence !== 'low' };
        });
      if (!scan.items.length) { scan.mode = 'photo-error'; scan.error = 'nothing'; } else scan.mode = 'review';
    } else {
      scan.mode = 'photo-error';
      scan.error = status === -1 ? 'offline'
        : status === 501 || status === 404 || status === 405 ? 'not_configured'
          : status === 429 ? 'busy' : status === 413 ? 'too_big' : status === 422 ? 'refused' : 'failed';
    }
    renderScanPanel();
  }

  function addPhotoItems() {
    const picked = scan.items.filter((it) => it.on);
    if (!picked.length) { toast('Tick at least one item to add'); return; }
    for (const it of picked) {
      const name = it.id === '__custom' ? it.name : INGREDIENTS[it.id].name;
      const unit = it.id === '__custom' ? 'pcs' : INGREDIENTS[it.id].unit;
      if (addItem(name, it.qty ?? '', unit)) scan.added += 1;
    }
    save();
    closeScanner();
  }

  // ----- barcode mode -----
  async function startCamera() {
    scan.mode = 'scanning'; scan.error = ''; scan.busy = false;
    showPhoto('');
    renderScanPanel();
    const video = $('#scan-video');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      scan.mode = 'camera-error'; scan.error = 'unsupported'; renderScanPanel(); return;
    }
    try {
      const det = await nativeDetector();
      if (!scan.open || scan.kind !== 'barcode') return;
      if (det) {
        scan.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!scan.open || scan.kind !== 'barcode') { stopCamera(); return; }
        video.srcObject = scan.stream;
        await video.play().catch(() => {});
        const tick = async () => {
          if (!scan.stream || scan.mode !== 'scanning') return;
          try {
            const codes = await det.detect(video);
            if (codes.length) { onCode(codes[0].rawValue); return; }
          } catch (e) { /* frame not ready */ }
          scan.timer = setTimeout(tick, 200);
        };
        tick();
      } else {
        await loadZXing();
        if (!scan.open || scan.kind !== 'barcode') return;
        const Z = window.ZXing;
        const hints = new Map();
        hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
        scan.reader = new Z.BrowserMultiFormatReader(hints, 250);
        await scan.reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } }, audio: false }, video, (result) => {
          if (result && scan.mode === 'scanning') onCode(result.getText());
        });
      }
    } catch (e) {
      stopCamera();
      if (!scan.open) return;
      scan.mode = 'camera-error'; scan.error = cameraError(e);
      renderScanPanel();
    }
  }

  function onCode(raw) {
    const code = String(raw || '').replace(/\D/g, '');
    if (code.length < 8 || code.length > 14 || scan.busy) return;
    scan.busy = true;
    stopCamera();
    if (navigator.vibrate) navigator.vibrate(60);
    lookup(code);
  }

  async function lookup(code) {
    scan.mode = 'loading'; scan.code = code; scan.product = null; scan.match = ''; scan.qty = null;
    renderScanPanel();
    try {
      const fields = 'product_name,product_name_en,generic_name,brands,quantity,categories_tags,allergens_tags,traces_tags,image_front_small_url';
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
      const json = await res.json();
      if (!scan.open) return;
      scan.product = json && json.status === 1 ? json.product : null;
      scan.error = scan.product ? '' : 'notfound';
    } catch (e) {
      if (!scan.open) return;
      scan.product = null; scan.error = 'network';
    }
    scan.match = scan.product ? (matchProduct(scan.product) || '') : '';
    scan.qty = scan.product && scan.match ? parseQty(scan.product.quantity, scan.match) : null;
    scan.mode = 'result';
    renderScanPanel();
  }

  function productName(p) { return p ? (p.product_name_en || p.product_name || p.generic_name || '').trim() : ''; }

  function matchText(t) {
    const n = norm(t).replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n) return null;
    const direct = findIngredient(n);
    if (direct) return direct;
    const w = n.split(' ');
    // English names usually end with the key noun ("Kikkoman soy sauce", "chicken stock"), so search from the end
    for (let i = w.length - 2; i >= 0; i--) { const id = findIngredient(`${w[i]} ${w[i + 1]}`); if (id) return id; }
    for (let i = w.length - 1; i >= 0; i--) { if (w[i].length < 3) continue; const id = findIngredient(w[i]); if (id) return id; }
    return null;
  }
  function matchProduct(p) {
    const texts = [p.product_name_en, p.product_name, p.generic_name].filter(Boolean);
    const cats = (p.categories_tags || []).filter((t) => t.startsWith('en:')).map((t) => t.slice(3).replace(/-/g, ' ')).reverse();
    for (const t of [...texts, ...cats]) { const id = matchText(t); if (id) return id; }
    return null;
  }
  function parseQty(q, id) {
    if (!id) return null;
    const unit = INGREDIENTS[id].unit;
    const s = String(q || '').toLowerCase().replace(',', '.');
    if (COUNTABLE.has(unit)) {
      if (id === 'egg') { const m = /(\d+)/.exec(s); return m && +m[1] > 0 && +m[1] <= 30 ? +m[1] : null; }
      return 1;
    }
    const multi = /(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(s);
    const single = /(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(s);
    let val, u;
    if (multi) { val = +multi[1] * +multi[2]; u = multi[3]; } else if (single) { val = +single[1]; u = single[2]; } else return null;
    const toG = { g: 1, kg: 1000 }, toMl = { ml: 1, cl: 10, l: 1000 };
    const f = unit === 'g' ? (toG[u] || toMl[u]) : unit === 'ml' ? (toMl[u] || toG[u]) : null; // 1 ml ≈ 1 g is close enough for a fridge count
    return f ? round1(val * f) : null;
  }
  function productAllergens(p) {
    const contains = [...new Set((p?.allergens_tags || []).map((t) => OFF_ALLERGEN[t]).filter(Boolean))];
    const traces = [...new Set((p?.traces_tags || []).map((t) => OFF_ALLERGEN[t]).filter((a) => a && !contains.includes(a)))];
    return { contains, traces };
  }

  function addScanned(then) {
    const sel = $('#scan-ing');
    const choice = sel ? sel.value : '';
    if (!choice) { toast('Choose what this product is first'); sel?.focus(); return; }
    const qtyRaw = $('#scan-qty')?.value ?? '';
    const name = choice === '__custom' ? productName(scan.product) : INGREDIENTS[choice].name;
    const unit = choice === '__custom' ? 'pcs' : INGREDIENTS[choice].unit;
    const added = addItem(name, qtyRaw, unit);
    if (!added) return;
    save();
    scan.added += 1;
    toast(`Added ${added}`);
    if (then === 'done') closeScanner();
    else startCamera();
  }

  // ----- panel -----
  const ingOptions = (selected, customName) => `
    <option value="">Choose an ingredient…</option>
    ${SORTED_INGS.map(([id, x]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${ingEmoji(id)} ${esc(x.name)}</option>`).join('')}
    ${customName ? `<option value="__custom" ${selected === '__custom' ? 'selected' : ''}>🛒 Keep as “${esc(customName.slice(0, 30))}”</option>` : ''}`;

  const allergyTag = (id) => {
    if (!id || id === '__custom') return '';
    const hit = (INGREDIENTS[id].allergens || []).filter((a) => state.allergies.includes(a));
    return hit.length ? `<span class="tag warn">Contains ${esc(hit.map((a) => ALLERGEN_LABEL[a].toLowerCase()).join(', '))}</span>` : '';
  };

  function photoAddLabel() {
    const n = scan.items.filter((it) => it.on).length;
    return n ? `Add ${plural(n, 'item')} to fridge` : 'Tick items to add';
  }

  function renderScanPanel() {
    const panel = $('#scan-panel');
    if (!panel) return;
    const el = $('#scanner');
    $('#scan-count').textContent = scan.added ? `${scan.added} added` : '';
    el.classList.toggle('has-result', !['scanning', 'camera'].includes(scan.mode));
    el.classList.toggle('tall', scan.mode === 'review');
    const camMsg = {
      denied: ['Camera access is blocked', 'Allow camera access for this site in your browser settings and try again.'],
      nocamera: ['No camera found', "This device doesn't seem to have a camera."],
      unsupported: ["Camera isn't available here", 'The live camera needs a secure (https) page.'],
      offline: ["Couldn't load the scanner", 'Check your internet connection and try again.'],
      other: ["Couldn't start the camera", 'Another app might be using it. Try again.'],
    };

    if (scan.kind === 'photo') {
      const fileBtn = (label, cls) => `<label class="btn ${cls} block file-btn">${label}<input type="file" accept="image/*" capture="environment" id="photo-file" hidden></label>`;
      if (scan.mode === 'camera') {
        panel.innerHTML = `
          <p class="scan-h">Snap your fridge or groceries</p>
          <p class="scan-sub">Fit everything in the shot. I'll list what I see and you choose what to add.</p>
          <div class="shutter-row">
            <label class="round-file" aria-label="Upload a photo" title="Upload a photo">🖼<input type="file" accept="image/*" id="photo-file" hidden></label>
            <button class="shutter" type="button" data-photo-snap aria-label="Take photo"><span></span></button>
            <span class="round-file ghost" aria-hidden="true"></span>
          </div>`;
      } else if (scan.mode === 'camera-error') {
        const m = camMsg[scan.error] || camMsg.other;
        panel.innerHTML = `
          <div class="callout warn" style="margin-top:0"><span class="ic">📷</span><div><b>${m[0]}</b>${m[1]} You can still take or choose a photo.</div></div>
          <div class="scan-actions">
            ${fileBtn('📷 Take or choose a photo', 'primary')}
            <div class="foot-slot"><button class="btn secondary block" type="button" data-photo-retake>Try the live camera again</button></div>
          </div>`;
      } else if (scan.mode === 'analyzing') {
        panel.innerHTML = `<div class="scan-loading"><span class="spinner" aria-hidden="true"></span><p class="scan-h">Finding ingredients…</p><p class="scan-sub" style="margin:0">This usually takes a few seconds.</p></div>`;
      } else if (scan.mode === 'photo-error') {
        const m = {
          nothing: ["I couldn't spot any food", 'Try again closer, with the fridge light on and the labels facing the camera.'],
          not_configured: ["Photo scanning isn't switched on yet", 'The app needs an AI key on its server (see the README). You can use the barcode tab or search for now.'],
          busy: ['Lots of people are scanning', 'Wait a moment and try again.'],
          offline: ['No internet connection', 'Check your connection and try again.'],
          too_big: ['That photo is too large', 'Try a different photo.'],
          refused: ["I couldn't read this photo", 'Try a different photo of your food.'],
          failed: ['Something went wrong', 'Please try again in a moment.'],
        }[scan.error] || ['Something went wrong', 'Please try again.'];
        panel.innerHTML = `
          <div class="callout ${scan.error === 'nothing' ? '' : 'warn'}" style="margin-top:0"><span class="ic">${scan.error === 'nothing' ? '🔎' : '⚠️'}</span><div><b>${m[0]}</b>${m[1]}</div></div>
          <div class="scan-actions">
            <button class="btn primary block" type="button" data-photo-retake>Retake photo</button>
            <div class="foot-slot"><button class="btn secondary block" type="button" data-scan-kind="barcode">Scan a barcode instead</button></div>
          </div>`;
      } else if (scan.mode === 'review') {
        panel.innerHTML = `
          <p class="scan-h">Found ${plural(scan.items.length, 'item')}</p>
          <p class="scan-sub">Untick anything you don't want, and fix names or amounts if I got them wrong.</p>
          <ul class="detect-list">
            ${scan.items.map((it, i) => {
              const unit = it.id && it.id !== '__custom' ? INGREDIENTS[it.id].unit : 'pcs';
              return `
              <li class="det ${it.on ? 'on' : ''}" data-det-row="${i}">
                <label class="det-check" aria-label="Add ${esc(it.name)}"><input type="checkbox" data-det="${i}" ${it.on ? 'checked' : ''}><span class="box"></span></label>
                <div class="det-main">
                  <div class="det-top">
                    <span class="det-emo" aria-hidden="true">${it.id && it.id !== '__custom' ? ingEmoji(it.id) : '🛒'}</span>
                    <b>${esc(it.name)}</b>
                    ${it.confidence === 'low' ? '<span class="tag info">Not sure</span>' : ''}
                    <span class="det-allergy">${allergyTag(it.id)}</span>
                  </div>
                  <div class="det-row">
                    <select class="input" data-det-ing="${i}" aria-label="Add ${esc(it.name)} as">${ingOptions(it.id, it.name)}</select>
                    <div class="qty-wrap"><input class="input" type="number" inputmode="decimal" min="0" step="any" data-det-qty="${i}" value="${it.qty ?? ''}" placeholder="?" aria-label="Amount of ${esc(it.name)}"><span data-det-unit="${i}">${esc(unit)}</span></div>
                  </div>
                </div>
              </li>`;
            }).join('')}
          </ul>
          <div class="scan-actions sticky">
            <button class="btn primary block" type="button" data-photo-add>${photoAddLabel()}</button>
            <div class="foot-slot two">
              <button class="btn secondary" type="button" data-photo-retake>Retake</button>
              <button class="btn secondary" type="button" data-photo-all>${scan.items.every((it) => it.on) ? 'Select none' : 'Select all'}</button>
            </div>
          </div>`;
      }
      return;
    }

    // barcode
    const manualBtn = '<button class="btn secondary block" type="button" data-scan-manual>⌨️ Type the barcode instead</button>';
    if (scan.mode === 'scanning') {
      panel.innerHTML = `
        <p class="scan-h">Point at a barcode</p>
        <p class="scan-sub">Hold the product steady inside the frame. I'll look it up and add it to your fridge.</p>
        ${manualBtn}`;
    } else if (scan.mode === 'manual') {
      panel.innerHTML = `
        <p class="scan-h">Type the barcode</p>
        <p class="scan-sub">The numbers under the stripes, usually 8 or 13 digits.</p>
        <form class="manual-row" id="manual-form" autocomplete="off">
          <input class="input" id="manual-code" inputmode="numeric" pattern="[0-9]*" maxlength="14" placeholder="8 or 13 digits" aria-label="Barcode number" required>
          <button class="btn primary sm" type="submit">Look up</button>
        </form>
        <button class="btn secondary block" type="button" data-scan-retry>📷 Back to camera</button>`;
      setTimeout(() => $('#manual-code')?.focus(), 50);
    } else if (scan.mode === 'loading') {
      panel.innerHTML = `<div class="scan-loading"><span class="spinner" aria-hidden="true"></span><p class="scan-h">Looking up ${esc(scan.code)}…</p></div>`;
    } else if (scan.mode === 'camera-error') {
      const m = camMsg[scan.error] || camMsg.other;
      panel.innerHTML = `
        <div class="callout warn" style="margin-top:0"><span class="ic">📷</span><div><b>${m[0]}</b>${m[1]} You can also type the barcode.</div></div>
        <div class="scan-actions">
          <button class="btn primary block" type="button" data-scan-manual>⌨️ Type the barcode</button>
          <div class="foot-slot"><button class="btn secondary block" type="button" data-scan-retry>Try the camera again</button></div>
        </div>`;
    } else {
      const p = scan.product;
      const name = productName(p);
      const { contains, traces } = productAllergens(p);
      const hit = contains.filter((a) => state.allergies.includes(a));
      const maybe = traces.filter((a) => state.allergies.includes(a));
      const unit = scan.match ? INGREDIENTS[scan.match].unit : 'pcs';
      const notice = scan.error === 'notfound'
        ? `<div class="callout"><span class="ic">🔎</span><div><b>Not in the product database yet</b>Choose what it is below and I'll add it.</div></div>`
        : scan.error === 'network'
          ? `<div class="callout warn"><span class="ic">📶</span><div><b>Couldn't reach the product database</b>Check your connection, or choose what it is below.</div></div>`
          : !scan.match ? `<div class="callout"><span class="ic">🤔</span><div><b>I'm not sure what this is</b>Pick the closest ingredient below.</div></div>` : '';
      panel.innerHTML = `
        <div class="prod">
          ${p && p.image_front_small_url ? `<img src="${esc(p.image_front_small_url)}" alt="" class="prod-img">` : `<span class="prod-img ph" aria-hidden="true">${scan.match ? ingEmoji(scan.match) : '📦'}</span>`}
          <div class="prod-txt">
            ${p && p.brands ? `<small>${esc(p.brands.split(',')[0])}</small>` : ''}
            <b>${esc(name || 'Unknown product')}</b>
            <span class="code">${esc(scan.code)}${p && p.quantity ? ` · ${esc(p.quantity)}` : ''}</span>
          </div>
        </div>
        ${hit.length ? `<div class="callout danger"><span class="ic">⚠️</span><div><b>Label lists ${esc(hit.map((a) => ALLERGEN_LABEL[a].toLowerCase()).join(', '))}</b>You told me you're allergic. I'll keep it out of your meals, but take care with this product.</div></div>` : ''}
        ${maybe.length ? `<div class="callout warn"><span class="ic">🏷️</span><div><b>May contain ${esc(maybe.map((a) => ALLERGEN_LABEL[a].toLowerCase()).join(', '))}</b>Check the label before using it.</div></div>` : ''}
        ${notice}
        <div class="scan-form">
          <div class="field">
            <label for="scan-ing">Add to fridge as</label>
            <select class="input" id="scan-ing">${ingOptions(scan.match, name)}</select>
          </div>
          <div class="field qty-field">
            <label for="scan-qty">Amount</label>
            <div class="qty-wrap"><input class="input" id="scan-qty" type="number" inputmode="decimal" min="0" step="any" value="${scan.qty ?? ''}" placeholder="?"><span id="scan-unit">${esc(unit)}</span></div>
          </div>
        </div>
        <div class="scan-actions">
          <button class="btn primary block" type="button" data-scan-add="next">Add & scan next</button>
          <div class="foot-slot two">
            <button class="btn secondary" type="button" data-scan-add="done">Add & finish</button>
            <button class="btn secondary" type="button" data-scan-retry>Rescan</button>
          </div>
        </div>`;
    }
  }

  // ---------- render root ----------
  function render() {
    const app = $('#app');
    app.classList.toggle('no-tabs', !state.onboarded);
    const screen = $('#screen');
    screen.innerHTML = justLoggedOut ? renderGoodbye()
      : !state.onboarded ? renderOnboarding()
      : state.tab === 'fridge' ? renderFridge()
        : state.tab === 'list' ? renderList()
          : state.tab === 'me' ? renderMe()
            : renderMeals();
    screen.classList.toggle('has-bar', !!screen.querySelector(':scope > .action-bar'));
    $$('#tabbar [data-tab]').forEach((b) => {
      const on = b.dataset.tab === state.tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    const chosen = state.chosen && RECIPES.find((r) => r.id === state.chosen.recipeId);
    $('#list-dot').hidden = !(chosen && shoppingList(evaluate(chosen)).length);
    updateUnitSelect();
    renderSheet();
  }

  function commit() { save(); render(); }

  function go(tab) {
    state.tab = tab;
    sheetId = null;
    commit();
    window.scrollTo(0, 0);
  }

  // ---------- actions ----------
  function addItem(text, qtyRaw, unitSel) {
    const name = String(text).trim();
    if (!name) return null;
    const id = findIngredient(name);
    const info = id ? INGREDIENTS[id] : null;
    let qty = qtyRaw === '' || qtyRaw == null ? null : Number(qtyRaw);
    if (qty != null && (!isFinite(qty) || qty < 0)) qty = null;
    const base = info ? info.unit : 'pcs';
    if (qty != null && UNIT_ALT[base] && UNIT_ALT[base][unitSel]) qty *= UNIT_ALT[base][unitSel];
    const existing = state.inventory.find((x) => (id ? x.id === id : norm(x.name) === norm(name)));
    if (existing) { if (qty != null) existing.qty = round1((existing.qty || 0) + qty); }
    else state.inventory.unshift({ id: id || `custom:${norm(name)}`, name: info ? info.name : name.charAt(0).toUpperCase() + name.slice(1), qty, unit: base, useSoon: false, custom: !id });
    if (!state.timerStart) state.timerStart = Date.now();
    return info ? info.name : name;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  async function shareText(text) {
    if (navigator.share) {
      try { await navigator.share({ title: 'FridgeFlip shopping list', text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* ignore */ }
      ta.remove(); return ok ? 'copied' : 'fail';
    }
  }

  function exportKB() {
    const md = ['# FridgeFlip recipe knowledge base', '', 'Each recipe lists base servings, time, equipment and exact quantities. Scale quantities by servings ÷ base servings. Allergens follow the FDA major food allergens.', ''];
    for (const r of RECIPES) {
      const al = new Set(), may = new Set();
      r.ingredients.forEach((x) => { (INGREDIENTS[x.id].allergens || []).forEach((a) => al.add(ALLERGEN_LABEL[a])); (INGREDIENTS[x.id].mayContain || []).forEach((a) => may.add(ALLERGEN_LABEL[a])); });
      md.push(`## ${r.name}`, `- id: ${r.id}`, `- base servings: ${r.servings}`, `- time: ${r.time} min`, `- equipment: ${r.equipment.join(', ') || 'none'}`,
        `- contains allergens: ${[...al].join(', ') || 'none listed'}`, `- check labels for: ${[...may].join(', ') || 'none'}`, '', '### Ingredients');
      r.ingredients.forEach((x) => md.push(`- ${INGREDIENTS[x.id].name}: ${x.qty} ${INGREDIENTS[x.id].unit}${x.optional ? ' (optional)' : ''}`));
      md.push('', '### Steps', ...r.steps.map((s, n) => `${n + 1}. ${s}`), '', '---', '');
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md.join('\n')], { type: 'text/markdown' }));
    a.download = 'fridgeflip-knowledge-base.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const SCENARIOS = {
    sample: { inventory: [['egg', 6], ['rice', 500], ['tomato', 3], ['spring_onion', 4], ['soy_sauce', 200], ['frozen_veg', 300], ['chicken', 400], ['garlic', 6], ['onion', 2], ['spinach', 150, true], ['cheese', 100], ['milk', 500]], settings: { noAllergies: true, servings: 2 } },
    allergy: { inventory: [['pasta', 400], ['peanut_butter', 200], ['shrimp', 200], ['garlic', 5], ['cucumber', 1], ['soy_sauce', 150], ['egg', 4], ['curry_paste', 50], ['coconut_milk', 400], ['tofu', 300], ['rice', 300]], settings: { allergies: ['peanuts', 'shellfish'], servings: 2 } },
    short: { inventory: [['egg', 1], ['pasta', 100], ['tomato_can', 1], ['chicken', 100], ['onion', 1], ['garlic', 2], ['rice', 200]], settings: { noAllergies: true, servings: 4 } },
    missing: { inventory: [['egg', null], ['rice', null], ['tomato', 2], ['soy_sauce', null], ['spinach', null, true]], settings: { servings: 2 } },
  };

  function loadScenario(key) {
    const sc = SCENARIOS[key];
    if (!sc) return;
    state = { ...defaults(), ...sc.settings, onboarded: true, tab: 'meals', timerStart: Date.now() };
    state.inventory = sc.inventory.map(([id, qty, soon]) => ({ id, name: INGREDIENTS[id].name, qty, unit: INGREDIENTS[id].unit, useSoon: !!soon, custom: false }));
    sheetId = null; showWeak = false;
    commit(); window.scrollTo(0, 0);
    toast('Test scenario loaded · timer started');
  }

  // ---------- events ----------
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('button, [data-close-sheet]');
    if (!t) return;
    const d = t.dataset;

    if (d.onb) {
      const nameEl = $('#user-name');
      if (nameEl) state.name = nameEl.value.trim().slice(0, 30);
      if (d.onb === 'next') {
        if (state.onbStep === 4 && !allergyAnswered()) return;
        state.onbStep = Math.min(7, state.onbStep + 1);
        if (state.onbStep === 1) state.introSlide = 0;
      } else if (d.onb === 'back') {
        if (state.onbStep === 1 && state.introSlide > 0) state.introSlide -= 1;
        else { state.onbStep = Math.max(0, state.onbStep - 1); if (state.onbStep === 1) state.introSlide = INTRO.length - 1; }
      } else if (d.onb === 'intro-next') {
        if (state.introSlide < INTRO.length - 1) state.introSlide += 1; else state.onbStep = 2;
      } else if (d.onb === 'skip-intro') state.onbStep = 2;
      else if (d.onb === 'finish' || d.onb === 'finish-sample') {
        state.onboarded = true;
        if (d.onb === 'finish-sample') {
          state.inventory = SCENARIOS.sample.inventory.map(([id, qty, soon]) => ({ id, name: INGREDIENTS[id].name, qty, unit: INGREDIENTS[id].unit, useSoon: !!soon, custom: false }));
          state.timerStart = Date.now();
          state.tab = 'meals';
        } else state.tab = 'fridge';
        commit(); window.scrollTo(0, 0);
        toast(d.onb === 'finish-sample' ? 'Sample fridge loaded — here are your meals!' : `Welcome${state.name ? `, ${state.name}` : ''}! Add what's in your fridge.`);
        return;
      }
      commit(); window.scrollTo(0, 0);
    } else if (d.slide != null) { state.introSlide = Number(d.slide); commit(); }
    else if (d.scanKind) switchKind(d.scanKind);
    else if ('scanOpen' in d) openScanner(d.scanOpen === 'barcode' ? 'barcode' : 'photo');
    else if ('photoSnap' in d) snapPhoto();
    else if ('photoRetake' in d) startPhotoCamera();
    else if ('photoAdd' in d) addPhotoItems();
    else if ('photoAll' in d) { const all = scan.items.every((it) => it.on); scan.items.forEach((it) => { it.on = !all; }); renderScanPanel(); }
    else if ('scanClose' in d) closeScanner();
    else if ('scanManual' in d) { stopCamera(); scan.mode = 'manual'; renderScanPanel(); }
    else if ('scanRetry' in d) startCamera();
    else if (d.scanAdd) addScanned(d.scanAdd);
    else if (d.pick) pickSuggestion(d.pick);
    else if ('pickNew' in d) { hideSuggest(); $('#ing-qty').focus(); }
    else if (d.tab) go(d.tab);
    else if (d.goto) go(d.goto);
    else if (d.open) { sheetId = d.open; renderSheet(); }
    else if ('closeSheet' in d) { sheetId = null; logoutOpen = false; renderSheet(); }
    else if ('logout' in d) { logoutOpen = true; renderSheet(); }
    else if ('logoutConfirm' in d) {
      justLoggedOut = { name: state.name };
      logoutOpen = false; sheetId = null; showWeak = false;
      state = defaults();
      commit(); window.scrollTo(0, 0);
    } else if ('startAgain' in d) { justLoggedOut = null; render(); window.scrollTo(0, 0); }
    else if (d.choose) {
      const seconds = state.timerStart ? Math.round((Date.now() - state.timerStart) / 1000) : null;
      state.chosen = { recipeId: d.choose, seconds };
      go('list');
      toast(seconds != null ? `Great pick! Chosen in ${fmtDuration(seconds)}` : 'Great pick!');
    } else if (d.quick) {
      const name = addItem(INGREDIENTS[d.quick].name, '', INGREDIENTS[d.quick].unit);
      commit(); toast(`Added ${name} — tap the amount if you know it`);
    } else if (d.soon != null) { const it = state.inventory[d.soon]; it.useSoon = !it.useSoon; commit(); }
    else if (d.remove != null) { state.inventory.splice(Number(d.remove), 1); commit(); }
    else if (d.serv) { state.servings = Math.min(12, Math.max(1, state.servings + Number(d.serv))); commit(); }
    else if (d.time) { state.maxTime = d.time; commit(); }
    else if ('more' in d) { showWeak = !showWeak; render(); }
    else if (d.scenario) loadScenario(d.scenario);
    else if ('share' in d) {
      const recipe = RECIPES.find((r) => r.id === state.chosen?.recipeId);
      if (!recipe) return;
      const list = shoppingList(evaluate(recipe));
      const text = `🛒 FridgeFlip list — ${recipe.name} (${plural(state.servings, 'serving')})\n` + list.map((s) => `• ${s.name}: ${s.amount}`).join('\n');
      const res = await shareText(text);
      if (res === 'copied') toast('List copied — paste it anywhere');
      else if (res === 'fail') toast('Could not share on this device');
    } else if ('cooked' in d) {
      const recipe = RECIPES.find((r) => r.id === state.chosen?.recipeId);
      if (!recipe) return;
      for (const l of evaluate(recipe).lines) {
        const item = state.inventory.find((x) => x.id === l.id);
        if (item && item.qty != null) item.qty = round1(Math.max(0, item.qty - l.need));
      }
      state.inventory = state.inventory.filter((x) => x.qty == null || x.qty > 0);
      state.chosen = null; state.checked = {};
      go('fridge');
      toast('Fridge updated — enjoy your meal! 🍽️');
    } else if ('unchoose' in d) { state.chosen = null; go('meals'); }
    else if ('reset' in d) {
      if (!confirm('Start a new test? This clears everything and shows the welcome screen for the next tester.')) return;
      state = defaults();
      showWeak = false; sheetId = null; commit(); window.scrollTo(0, 0);
      toast('Ready for the next tester');
    } else if ('export' in d) exportKB();
    else if ('redo' in d) { state.onboarded = false; state.onbStep = 0; commit(); window.scrollTo(0, 0); }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'allergy') {
      state.allergies = $$('input[name="allergy"]:checked').map((c) => c.value);
      if (state.allergies.length) state.noAllergies = false;
    } else if (t.id === 'no-allergies') {
      state.noAllergies = t.checked;
      if (t.checked) { state.allergies = []; state.customAllergy = ''; }
    } else if (t.id === 'custom-allergy') {
      state.customAllergy = t.value;
      if (customTerms().length) state.noAllergies = false;
      if (!state.onboarded) { save(); return; } // live-updated by the input handler; avoid re-render under the tap
    } else if (t.id === 'user-name') {
      state.name = t.value.trim().slice(0, 30);
      if (!state.onboarded) { save(); return; }
    } else if (t.name === 'goal') state.goals = $$('input[name="goal"]:checked').map((c) => c.value);
    else if (t.name === 'diet') state.diet = t.value;
    else if (t.id === 'no-pork') state.noPork = t.checked;
    else if (t.name === 'equip') state.equipment = $$('input[name="equip"]:checked').map((c) => c.value);
    else if (t.dataset.qty != null) {
      const it = state.inventory[t.dataset.qty];
      it.qty = t.value === '' ? null : Math.max(0, Number(t.value));
    } else if (t.dataset.check) {
      state.checked[t.dataset.check] = t.checked;
      t.closest('li').classList.toggle('done', t.checked);
      save(); return;
    } else if (t.id === 'scenario') { loadScenario(t.value); return; }
    else if (t.id === 'photo-file') { const f = t.files && t.files[0]; t.value = ''; if (f) photoFromFile(f); return; }
    else if (t.dataset.det != null) {
      const it = scan.items[+t.dataset.det];
      it.on = t.checked;
      t.closest('.det').classList.toggle('on', t.checked);
      const add = $('[data-photo-add]'); if (add) add.textContent = photoAddLabel();
      const all = $('[data-photo-all]'); if (all) all.textContent = scan.items.every((x) => x.on) ? 'Select none' : 'Select all';
      return;
    } else if (t.dataset.detIng != null) {
      const i = +t.dataset.detIng, it = scan.items[i];
      it.id = t.value || '__custom';
      const real = it.id !== '__custom';
      $(`[data-det-unit="${i}"]`).textContent = real ? INGREDIENTS[it.id].unit : 'pcs';
      const row = $(`[data-det-row="${i}"]`);
      row.querySelector('.det-emo').textContent = real ? ingEmoji(it.id) : '🛒';
      row.querySelector('.det-allergy').innerHTML = allergyTag(it.id);
      return;
    } else if (t.dataset.detQty != null) {
      const v = t.value; scan.items[+t.dataset.detQty].qty = v === '' ? null : Math.max(0, Number(v));
      return;
    }
    else if (t.id === 'scan-ing') {
      const u = t.value && t.value !== '__custom' ? INGREDIENTS[t.value].unit : 'pcs';
      $('#scan-unit').textContent = u;
      if (t.value && t.value !== '__custom' && scan.product) { const q = parseQty(scan.product.quantity, t.value); $('#scan-qty').value = q ?? ''; }
      return;
    }
    else return;
    commit();
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'ing-name') { updateUnitSelect(); suggestIdx = -1; renderSuggest(); }
    else if (t.id === 'custom-allergy' && !state.onboarded) {
      // update the allergy step in place so the Continue tap isn't lost to a re-render
      state.customAllergy = t.value;
      if (customTerms().length) { state.noAllergies = false; const sw = $('#no-allergies'); if (sw) { sw.checked = false; sw.closest('.toggle-row').classList.remove('on'); } }
      const ok = allergyAnswered();
      const btn = $('[data-onb="next"]'); if (btn) btn.disabled = !ok;
      const hint = $('#allergy-hint'); if (hint) hint.hidden = ok;
      save();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'user-name') { e.preventDefault(); $('[data-onb="next"].btn')?.click(); }
    if (e.target.id === 'ing-name') {
      const open = !$('#suggest').hidden;
      if (e.key === 'ArrowDown' && open) { e.preventDefault(); suggestIdx = Math.min(suggestIds.length - 1, suggestIdx + 1); renderSuggest(); }
      else if (e.key === 'ArrowUp' && open) { e.preventDefault(); suggestIdx = Math.max(-1, suggestIdx - 1); renderSuggest(); }
      else if (e.key === 'Enter' && open && suggestIdx >= 0) { e.preventDefault(); pickSuggestion(suggestIds[suggestIdx]); }
      else if (e.key === 'Escape' && open) { e.preventDefault(); hideSuggest(); }
    }
  });
  document.addEventListener('focusout', (e) => {
    if (e.target.id !== 'ing-name') return;
    setTimeout(() => { if (!$('#add-form')?.contains(document.activeElement) || document.activeElement.id === 'ing-qty') hideSuggest(); }, 200);
  });

  // swipe between intro slides
  let touchX = null;
  document.addEventListener('touchstart', (e) => { touchX = e.target.closest('#intro-swipe') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < 50) return;
    if (dx < 0) { if (state.introSlide < INTRO.length - 1) state.introSlide += 1; else state.onbStep = 2; }
    else if (state.introSlide > 0) state.introSlide -= 1;
    commit();
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'manual-form') {
      e.preventDefault();
      const code = $('#manual-code').value.replace(/\D/g, '');
      if (code.length < 8 || code.length > 14) { toast('Barcodes are 8–14 digits'); return; }
      lookup(code);
      return;
    }
    if (e.target.id !== 'add-form') return;
    e.preventDefault();
    const name = addItem($('#ing-name').value, $('#ing-qty').value, $('#ing-unit').value);
    if (!name) return;
    commit();
    toast(`Added ${name}`);
    $('#ing-name')?.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && scan.open) { closeScanner(); return; }
    if (e.key === 'Escape' && (sheetId || logoutOpen)) { sheetId = null; logoutOpen = false; renderSheet(); }
  });

  setInterval(() => {
    const el = $('#timer');
    if (el && state.timerStart) el.textContent = fmtDuration(Math.round((Date.now() - state.timerStart) / 1000));
  }, 1000);

  render();
})();
