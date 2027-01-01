/* Store pages, bag, studio and manage. Views are strings; one click listener runs every data-act. */
{
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const copy = o => JSON.parse(JSON.stringify(o));
  const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const KEY = 'knit-store-1:';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };

  /* A store saved under the first look keeps its edits, photos and added designs, and takes the new colors. */
  function newLook(s) {
    if (!s || s.look === DEFAULT_STORE.look) return s || {};
    if (s.look === 2) {
      for (const p of s.products) {
        const was = SECOND_LOOK[p.id], now = was && DEFAULT_STORE.products.find(x => x.id === p.id); if (!now) continue;
        for (const k in was) if (JSON.stringify(p[k]) === JSON.stringify(was[k])) p[k] = copy(now[k]);
      }
      s.look = 3; keep('store', s); return s;
    }
    keep('store-first-look', s);
    const base = copy(DEFAULT_STORE), was = FIRST_LOOK, products = [];
    for (const p of s.products || []) {
      const n = base.products.find(x => x.id === p.id);
      if (!n) { if (!was.cut.includes(p.id) || p.photo) products.push(p); continue; }
      products.push({ ...n, name: p.name, price: p.price, desc: was.desc[p.id] === p.desc ? n.desc : p.desc, ...(p.photo && { photo: p.photo }) });
    }
    const out = { ...base, brand: s.brand, headline: s.headline === was.headline ? base.headline : s.headline, intro: s.intro === was.intro ? base.intro : s.intro, products };
    keep('store', out); return out;
  }
  let store = { ...copy(DEFAULT_STORE), ...newLook(load('store', null)) }, bag = load('bag', []), ship = load('ship', {});
  const NEW_DRAFT = { type: 'turtleneck', knit: 'rays', body: '#1b1b1b', trim: '#151515', thread: '#e9e9e9', emblem: 'none', text: '', art: '', place: 'chest', size: 50, name: '', price: 950 };
  let draft = { ...NEW_DRAFT, ...load('draft', {}) }, query = '', sort = 'featured', pick = {}, zoomLight = null, order = null;

  const spec = (p, c = 0) => { const [, body, trim, thread] = p.colors[c] || p.colors[0]; return { type: p.type, knit: p.knit, emblem: p.emblem, text: p.text, art: p.art, place: p.place, size: p.size, body, trim, thread }; };
  const find = id => store.products.find(p => p.id === id);

  /* ---------- canvases: painted when they come near the screen ---------- */
  let specs = new Map(), sn = 0;
  const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); queue(e.target); } }), { rootMargin: '400px' });
  const todo = new Set(); let busy = 0;
  function queue(c) { todo.add(c); if (!busy) busy = requestAnimationFrame(work); }
  function work() {
    const t = performance.now(); busy = 0;
    for (const c of todo) { todo.delete(c); paint(c); if (performance.now() - t > 14) break; }
    if (todo.size) busy = requestAnimationFrame(work);
  }
  function paint(c) { const s = specs.get(c.dataset.g); if (s && c.isConnected) { Garment.paint(c, s[0], { ...s[1], light: c.light }); c.done = 1; } }
  const art = (s, o = {}, cls = '', label = '') => {
    const k = 'g' + sn++, w = o.w || 640, h = o.h || Math.round(w * Garment.RATIO); specs.set(k, [s, o]);
    return `<canvas class="${cls}" data-g="${k}" width="${w}" height="${h}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}></canvas>`;
  };
  const picture = (p, c, w, name) => p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}"${name ? ` style="view-transition-name:garment"` : ''}>` : art(spec(p, c), { w }, name ? 'morph' : '', `${p.name}, ${p.colors[c]?.[0] || ''}`);
  const watch = root => $$('canvas[data-g]', root).forEach(c => see.observe(c));
  const repaintAll = () => $$('canvas[data-g]').forEach(c => c.done && queue(c));
  addEventListener('garment-repaint', repaintAll);
  document.fonts?.load('40px "Bodoni Moda"').then(() => { Garment.setBrand(store.brand); repaintAll(); fit(); }).catch(() => {});

  /* ---------- shared pieces ---------- */
  const card = (p, w) => `<a class="card" href="#item-${p.id}"><span class="tile">${picture(p, 0, w > 1 ? w : 560)}</span>
    <span class="info"><h3>${esc(p.name)}</h3><span class="price">${money(p.price)}</span></span></a>`;
  const chips = (act, opts, on) => `<div class="opts">${Object.entries(opts).map(([k, v]) => `<button class="chip" data-act="${act}" data-v="${k}" aria-pressed="${k === on}">${v}</button>`).join('')}</div>`;
  const count = () => bag.reduce((n, l) => n + l.qty, 0), total = () => bag.reduce((n, l) => n + l.qty * l.price, 0);

  function chrome(route) {
    const t = store.theme; for (const k in t) document.documentElement.style.setProperty('--' + k, t[k]);
    document.title = store.brand;
    const on = h => (route === h ? ' aria-current="page"' : '');
    $('#top').innerHTML = `<nav aria-label="Shop">${Object.entries(TYPES).map(([k, v]) => `<a href="#shop-${v.toLowerCase()}"${on('shop-' + v.toLowerCase())}>${v}</a>`).join('')}<a class="small" href="#studio"${on('studio')}>Studio</a><a class="small" href="#manage"${on('manage')}>Manage</a></nav>
      <a class="mark" href="#home">${esc(store.brand)}</a>
      <nav aria-label="Account"><a href="#studio"${on('studio')}>Studio</a><a href="#manage"${on('manage')}>Manage</a><button data-act="bag">Bag<span id="n">${count()}</span></button></nav>`;
    $('#foot').innerHTML = `<a class="mark" href="#home">${esc(store.brand)}</a><a href="#shop">Shop</a><a href="#studio">Studio</a><a href="#manage">Manage</a>
      <p class="note">Preview store. Products and prices are samples, and no payment is taken.</p>`;
  }
  /* The house name fills the first screen from edge to edge, whatever its length. */
  const shortName = () => store.brand.replace(/^(maison|house of|the|le|la)\s+/i, '').trim() || 'Maison';
  function fit() {
    const w = $('.word span'); if (!w) return; const box = w.parentElement; box.style.fontSize = '100px';
    box.style.fontSize = Math.min(100 * innerWidth * .97 / w.offsetWidth, innerHeight * .8) + 'px';
  }
  addEventListener('resize', fit);

  /* ---------- pages ---------- */
  const pages = {
    home() {
      const ps = store.products, lead = ps[0];
      return `<section class="hero"><div class="word" aria-hidden="true"><span>${esc(shortName())}</span></div>
        ${lead ? `<a class="lead" href="#item-${lead.id}" aria-label="${esc(lead.name)}">${lead.photo ? `<img class="worn" src="${esc(lead.photo)}" alt="">` : art(spec(lead), { w: 1000 }, 'worn lit morph', lead.name)}</a>` : ''}
        <div class="foot"><p>${esc(store.headline)}</p><a class="link" href="#shop">Shop all</a></div></section>
        <section class="grid edit">${ps.slice(1, 6).map(p => card(p, 760)).join('')}</section>
        <section class="band done"><h2>${esc(store.intro)}</h2><a class="btn" href="#shop">See all ${ps.length} pieces</a></section>
        <section class="macro">${art({ type: 'turtleneck', knit: 'wave', body: '#1e1e1e', trim: '#161616', thread: '#ffffff', emblem: 'none' }, { w: 1500, h: 860, view: [.5, .56, .36, .206] })}
        <div><h2>Make your own</h2><a class="btn" href="#studio">Open the studio</a></div></section>`;
    },
    shop(cat) {
      const t = Object.keys(TYPES).find(k => TYPES[k].toLowerCase() === cat);
      return `<section class="band" style="padding-top:48px"><div class="head"><h1>${t ? TYPES[t] : 'The collection'}</h1></div>
        <div class="tools"><div class="tabs"><a href="#shop"${t ? '' : ' aria-current="page"'}>Everything</a>${Object.entries(TYPES).map(([k, v]) => `<a href="#shop-${v.toLowerCase()}"${k === t ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</div>
        <input id="find" type="search" placeholder="Search by name or color" aria-label="Search" value="${esc(query)}">
        <select id="sort" aria-label="Sort">${[['featured', 'Featured'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['name', 'Name']].map(([k, v]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="grid" id="results" data-t="${t || ''}">${results(t)}</div></section>`;
    },
    item(id) {
      const p = find(id); if (!p) return pages.missing();
      if (pick.id !== id) pick = { id, c: 0, size: '' };
      return `<section class="item"><div class="shots" id="shots">${shots(p)}</div><div class="buy"><div><h1>${esc(p.name)}</h1><p class="price">${money(p.price)}</p></div><p>${esc(p.desc)}</p>
        <fieldset><legend>Color: <span id="cname">${esc(p.colors[pick.c][0])}</span></legend><div class="opts">${p.colors.map((c, i) => `<button class="sw" style="background:linear-gradient(135deg,${esc(c[1])} 62%,${esc(c[3])} 62%)" data-act="colour" data-v="${i}" aria-label="${esc(c[0])}" aria-pressed="${i === pick.c}"></button>`).join('')}</div></fieldset>
        <fieldset><legend id="slab">Size</legend>${chips('size', Object.fromEntries(SIZES.map(s => [s, s])), pick.size)}</fieldset>
        <div class="row"><button class="btn" style="flex:1" data-act="add">Add to bag</button><button class="btn line" data-act="remix">Customize this</button></div>
        <dl><dt>Fabric</dt><dd>${esc(p.fabric)}</dd><dt>Stitch</dt><dd>${KNIT_NAMES[p.knit]}</dd><dt>Care</dt><dd>Hand wash cold, dry flat</dd></dl></div></section>
        <section class="band" style="padding-bottom:0"><div class="head"><h2>More</h2></div><div class="rail" tabindex="0" aria-label="More products">${store.products.filter(x => x.id !== id).sort((a, b) => (b.type === p.type) - (a.type === p.type)).slice(0, 5).map(p => card(p)).join('')}</div></section>`;
    },
    studio() {
      const d = draft, col = (k, n) => `<label class="pick"><input type="color" id="d-${k}" data-d="${k}" value="${esc(d[k])}">${n}</label>`;
      return `<section class="studio"><div class="stage">${art(d, { w: 1000 }, 'lit', 'Your design')}</div><div class="panel"><div><h1>Design your own</h1><p class="soft" style="margin-top:10px">Pick a piece and change anything. It saves as you go.</p></div>
        <fieldset><legend>Garment</legend>${chips('d-type', TYPE_ONE, d.type)}</fieldset><fieldset><legend>Stitch</legend>${chips('d-knit', KNIT_NAMES, d.knit)}</fieldset>
        <fieldset><legend>Colors</legend><div class="picks">${col('body', 'Body')}${col('trim', 'Trim')}${col('thread', 'Thread')}</div>
        <div class="opts" style="margin-top:6px">${[['#1b1b1b', '#151515', '#e9e9e9'], ['#f1f1ef', '#e9e9e7', '#1a1a1a'], ['#f1f1ef', '#1a1a1a', '#8a8a8a'], ['#1b1b1b', '#ededeb', '#8a8a8a'], ['#8c8c8c', '#7e7e7e', '#f4f4f4'], ['#3d3d3e', '#343435', '#e9e9e9']].map((c, i) => `<button class="sw" data-act="combo" data-v="${c}" aria-label="Color set ${i + 1}" style="background:linear-gradient(135deg,${c[0]} 50%,${c[1]} 50% 72%,${c[2]} 72%)"></button>`).join('')}</div></fieldset>
        <fieldset><legend>On the front</legend>${chips('d-emblem', { none: 'Nothing', crest: 'Crest', name: 'House name', text: 'Your words', art: 'Your artwork' }, d.emblem)}
        <label class="f"${d.emblem === 'text' ? '' : ' hidden'}>Words<input id="d-text" data-d="text" maxlength="40" value="${esc(d.text)}"></label>
        <label class="f"${d.emblem === 'art' ? '' : ' hidden'}>Artwork, a PNG with a clear background looks best<input id="d-art" type="file" accept="image/*" data-file="draft"></label>
        <div${d.emblem === 'none' ? ' hidden' : ''}>${chips('d-place', { chest: 'Small, at the chest', center: 'Large, in the middle' }, d.place)}<label class="f" style="margin-top:12px">Size<input type="range" id="d-size" data-d="size" min="25" max="85" value="${d.size}"></label></div></fieldset>
        <div class="two"><label class="f">Name<input id="d-name" data-d="name" placeholder="Untitled design" maxlength="40" value="${esc(d.name)}"></label><label class="f">Price in dollars<input id="d-price" data-d="price" type="number" min="0" value="${esc(d.price)}"></label></div>
        <div class="row"><button class="btn" data-act="publish">Add to the store</button><button class="btn line" data-act="bagdraft">Add to bag, size M</button><button class="link" data-act="fresh">Start again</button></div></div></section>`;
    },
    manage() {
      const th = { ground: 'Background', panel: 'Behind products', text: 'Text and buttons' };
      return `<section class="band"><div class="manage"><div><h1>Manage</h1><p class="soft" style="margin-top:12px">Changes save as you type, in this browser only. To make them permanent, copy the settings and send them to whoever looks after the code.</p></div>
        <div class="two"><label class="f">Store name<input id="m-brand" data-m="brand" value="${esc(store.brand)}"></label><label class="f">Headline<input id="m-headline" data-m="headline" value="${esc(store.headline)}"></label><label class="f all">Introduction<textarea id="m-intro" data-m="intro">${esc(store.intro)}</textarea></label></div>
        <fieldset><legend>Site colors</legend><div class="themes">${Object.entries(th).map(([k, n]) => `<label class="pick"><input type="color" id="t-${k}" data-theme-key="${k}" value="${esc(store.theme[k])}">${n}</label>`).join('')}</div></fieldset>
        <div><div class="head row" style="justify-content:space-between;margin-bottom:20px"><h2>Products</h2><a class="btn line" href="#studio">Design a new one</a></div>${store.products.map(editor).join('') || '<p>No products yet. Design one in the studio and it will appear here.</p>'}</div>
        <div class="row"><button class="btn" data-act="export">Copy store settings</button><button class="link" data-act="reset">Restore the original store</button></div></div></section>`;
    },
    checkout() {
      if (!bag.length) return `<section class="band done"><h1>Your bag is empty</h1><a class="btn" href="#shop">Shop the collection</a></section>`;
      const f = (k, n, a, x = '') => `<label class="f ${x}">${n}<input id="s-${k}" name="${k}" autocomplete="${a}" required ${k === 'email' ? 'type="email"' : ''} value="${esc(ship[k])}"></label>`;
      return `<section class="band"><form class="check" id="ship"><div style="display:grid;gap:28px"><h1>Checkout</h1><div class="two">${f('email', 'Email', 'email', 'all')}${f('name', 'Full name', 'name', 'all')}${f('street', 'Street address', 'street-address', 'all')}${f('city', 'City', 'address-level2')}${f('zip', 'ZIP or postcode', 'postal-code')}</div>
        <p class="soft">This is a test checkout. Card payment gets connected before launch, so nothing is charged or sent.</p><button class="btn">Place test order</button></div>
        <aside><h2>Your order</h2>${bag.map(l => `<div class="sum"><span>${esc(l.name)}, ${esc(l.size)}${l.qty > 1 ? ` × ${l.qty}` : ''}</span><span class="price">${money(l.price * l.qty)}</span></div>`).join('')}<div class="sum"><span>Delivery</span><span>Free</span></div><div class="sum total"><span>Total</span><span>${money(total())}</span></div></aside></form></section>`;
    },
    thanks() {
      return order ? `<section class="band done"><h1>Test order placed</h1><p>${esc(order.n)} pieces, ${money(order.t)}. Nothing was charged, and no email was sent.</p><a class="btn" href="#shop">Keep shopping</a></section>` : pages.home();
    },
    missing: () => `<section class="band done"><h1>That piece is no longer here</h1><a class="btn" href="#shop">See the collection</a></section>`
  };

  function results(t) {
    const q = query.trim().toLowerCase();
    let ps = store.products.filter(p => (!t || p.type === t) && (!q || [p.name, p.fabric, TYPE_ONE[p.type], KNIT_NAMES[p.knit], ...p.colors.map(c => c[0])].join(' ').toLowerCase().includes(q)));
    if (sort !== 'featured') ps = [...ps].sort(sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => sort === 'low' ? a.price - b.price : b.price - a.price);
    return ps.map(p => card(p)).join('') || `<p>Nothing matches. Try a garment, such as “hoodie”, or a color, such as “black”.</p>`;
  }
  const shots = p => `<div class="tile">${picture(p, pick.c, 1000, 1)}</div>` + (p.photo ? '' : [[.5, .22, .42], p.emblem && p.emblem !== 'none' ? (p.place === 'center' ? [.5, p.type === 'hoodie' ? .53 : .46, .36] : [.6, .36, .2]) : [.5, .6, .24]].map(v => `<div class="tile">${art(spec(p, pick.c), { w: 700, h: 700, view: v })}</div>`).join(''));
  const editor = p => `<details data-id="${p.id}"><summary>${picture(p, 0, 160)}<h3>${esc(p.name)}</h3><span class="price">${money(p.price)}</span></summary><div class="edit">
    <div class="two"><label class="f">Name<input id="n-${p.id}" data-p="name" value="${esc(p.name)}"></label><label class="f">Price in dollars<input id="p-${p.id}" data-p="price" type="number" min="0" value="${esc(p.price)}"></label>
    <label class="f all">Description<textarea id="x-${p.id}" data-p="desc">${esc(p.desc)}</textarea></label><label class="f">Fabric<input id="f-${p.id}" data-p="fabric" value="${esc(p.fabric)}"></label>
    <label class="f">Your own product photo<input id="i-${p.id}" type="file" accept="image/*" data-file="${p.id}"></label></div>
    <fieldset><legend>Colors: body, trim, thread</legend><div class="cols">${p.colors.map((c, i) => `<div><input id="c-${p.id}-${i}" aria-label="Color name" data-c="${i},0" value="${esc(c[0])}">${[1, 2, 3].map(j => `<input id="c-${p.id}-${i}-${j}" type="color" aria-label="${['', 'Body', 'Trim', 'Thread'][j]}" data-c="${i},${j}" value="${esc(c[j])}">`).join('')}<button class="link" data-act="delcolour" data-v="${i}"${p.colors.length < 2 ? ' hidden' : ''}>Remove</button></div>`).join('')}</div></fieldset>
    <div class="row"><button class="btn line" data-act="addcolour">Add a color</button>${p.photo ? '<button class="btn line" data-act="nophoto">Remove photo</button>' : ''}<a class="link" href="#item-${p.id}">View page</a><button class="link" data-act="del">Delete product</button></div></div></details>`;

  /* ---------- routing, with shared-element transitions where supported ---------- */
  let current = null;
  function render(keepScroll) {
    const h = decodeURIComponent(location.hash.slice(1)) || 'home', i = h.indexOf('-'), page = i < 0 ? h : h.slice(0, i), arg = i < 0 ? '' : h.slice(i + 1);
    const known = Object.hasOwn(pages, page) && page !== 'missing';
    specs.clear(); todo.clear(); see.disconnect();
    chrome(h); $('#main').innerHTML = known ? pages[page](arg) : pages.home(); watch(document); fit();
    if (!keepScroll) scrollTo({ top: 0, behavior: 'instant' });
    $$('canvas[data-g]').slice(0, 2).forEach(paint); current = h;
  }
  const swap = f => { if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const t = document.startViewTransition(f); t.finished.catch(() => {}); t.ready.catch(() => {}); return t; } f(); };
  function go() {
    const h = location.hash.slice(1) || 'home'; if (h === current || h === 'main') return;
    const from = h.startsWith('item-') && $$(`a[href="#${CSS.escape(h)}"] .tile canvas, a[href="#${CSS.escape(h)}"] .worn`).find(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    if (from) from.style.viewTransitionName = 'garment';
    swap(() => { render(); const m = from && $('#shots .morph'); if (m) m.style.viewTransitionName = 'garment'; });
    $('#main').focus({ preventScroll: true });
  }
  addEventListener('hashchange', go);

  /* ---------- saving ---------- */
  let tt; function toast(msg, act, label) { const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-act="${act}">${label}</button>` : ''}`; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), act ? 7000 : 2600); }
  const save = () => keep('store', store) || toast('This browser is out of space. Remove a photo and try again.');
  const saveBag = () => { keep('bag', bag); const n = $('#n'); if (n) n.textContent = count(); };
  const saveDraft = () => keep('draft', draft);
  const stage = () => { const c = $('.stage canvas'); if (c) queue(c); };
  function put(line) { const k = JSON.stringify([line.id, line.size, line.spec]), old = bag.find(l => JSON.stringify([l.id, l.size, l.spec]) === k); if (old) old.qty++; else bag.push({ ...line, qty: 1 }); saveBag(); openBag(); }

  function openBag() {
    const b = $('#bag');
    b.innerHTML = `<div class="top"><h2>Your bag</h2><button class="link" data-act="close">Close</button></div><div class="list">${bag.map((l, i) => `<div class="line-item"><div class="tile">${l.photo ? `<img src="${esc(l.photo)}" alt="">` : art(l.spec, { w: 200 })}</div><div><h3>${esc(l.name)}</h3><span class="soft">${esc(l.colour)}, size ${esc(l.size)}</span><span class="price">${money(l.price * l.qty)}</span><div class="row"><span class="qty"><button data-act="less" data-v="${i}" aria-label="One fewer">−</button><span>${l.qty}</span><button data-act="more" data-v="${i}" aria-label="One more">+</button></span><button class="link" data-act="drop" data-v="${i}">Remove</button></div></div></div>`).join('') || '<p>Nothing in here yet. Pieces you add will wait for you in this browser.</p>'}</div>
      <div class="end">${bag.length ? `<div class="sum total"><span>Total</span><span>${money(total())}</span></div><button class="btn wide" data-act="checkout">Go to checkout</button>` : '<button class="btn wide" data-act="browse">Shop the collection</button>'}</div>`;
    if (!b.open) b.showModal(); watch(b);
  }
  const closeBag = () => $('#bag').close();

  /* ---------- clicks ---------- */
  let undo, armed;
  const slug = n => { const base = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'design'; let s = base, i = 2; while (find(s)) s = base + '-' + i++; return s; };
  const draftSpec = () => { const { name, price, ...s } = draft; return copy(s); };
  const acts = {
    bag: openBag, close: closeBag, skip: e => { e.preventDefault(); $('#main').focus(); },
    checkout() { closeBag(); location.hash = 'checkout'; }, browse() { closeBag(); location.hash = 'shop'; },
    more(e, v) { bag[v].qty++; saveBag(); openBag(); }, less(e, v) { if (--bag[v].qty < 1) bag.splice(v, 1); saveBag(); openBag(); }, drop(e, v) { bag.splice(v, 1); saveBag(); openBag(); },
    rail(e, v) { const r = $('.rail'); r.scrollBy({ left: v * r.firstElementChild.offsetWidth * 1.5, behavior: 'smooth' }); },
    colour(e, v, b) { pick.c = +v; const p = find(pick.id); $$('[data-act=colour]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#cname').textContent = p.colors[v][0]; $$('#shots canvas').forEach(c => { specs.get(c.dataset.g)[0] = spec(p, +v); queue(c); }); },
    size(e, v, b) { pick.size = v; $('#slab').textContent = 'Size'; $('#slab').style.fontWeight = ''; $$('[data-act=size]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    add() {
      if (!pick.size) { const l = $('#slab'); l.textContent = 'Choose a size first'; l.style.fontWeight = 600; l.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const p = find(pick.id); put({ id: p.id, name: p.name, price: p.price, size: pick.size, colour: p.colors[pick.c][0], spec: spec(p, pick.c), photo: p.photo });
    },
    remix() { const p = find(pick.id); draft = { ...NEW_DRAFT, ...spec(p, pick.c), name: '', price: p.price }; draft.place ||= 'chest'; draft.size ||= 50; draft.emblem ||= 'none'; draft.text ||= ''; saveDraft(); location.hash = 'studio'; },
    combo(e, v) { [draft.body, draft.trim, draft.thread] = v.split(','); ['body', 'trim', 'thread'].forEach(k => $('#d-' + k).value = draft[k]); saveDraft(); stage(); },
    fresh() { draft = { ...NEW_DRAFT }; saveDraft(); render(true); },
    publish() {
      const s = draftSpec(), name = draft.name.trim() || 'Untitled design', id = slug(name);
      store.products.unshift({ id, name, type: s.type, price: +draft.price || 0, knit: s.knit, emblem: s.emblem, text: s.text, art: s.emblem === 'art' ? s.art : '', place: s.place, size: s.size, fabric: 'To be decided', desc: 'Designed in the studio.', colors: [['First color', s.body, s.trim, s.thread]] });
      if (save() === true) { location.hash = 'item-' + id; toast('Added to the store'); } else store.products.shift();
    },
    bagdraft() { put({ id: 'custom', name: draft.name.trim() || 'Untitled design', price: +draft.price || 0, size: 'M', colour: 'Custom', spec: draftSpec() }); },
    del(e, v, b) { const id = b.closest('details').dataset.id, i = store.products.findIndex(p => p.id === id); undo = [i, store.products.splice(i, 1)[0]]; save(); render(true); toast('Product deleted', 'undo', 'Undo'); },
    undo() { if (undo) { store.products.splice(undo[0], 0, undo[1]); undo = null; save(); render(true); toast('Product restored'); } },
    addcolour(e, v, b) { edit(b, p => p.colors.push([...p.colors.at(-1)].with(0, 'New color'))); }, delcolour(e, v, b) { edit(b, p => p.colors.splice(v, 1)); }, nophoto(e, v, b) { edit(b, p => delete p.photo); },
    async export() { try { await navigator.clipboard.writeText(JSON.stringify(store, null, 2)); toast('Store settings copied'); } catch { toast('Copying is blocked in this browser.'); } },
    reset(e, v, b) { if (!armed) { armed = 1; b.textContent = 'Press again to lose your changes'; setTimeout(() => { armed = 0; if (b.isConnected) b.textContent = 'Restore the original store'; }, 4000); return; } armed = 0; store = copy(DEFAULT_STORE); save(); Garment.setBrand(store.brand); render(); toast('Original store restored'); }
  };
  for (const k of ['type', 'knit', 'emblem', 'place']) acts['d-' + k] = (e, v, b) => {
    draft[k] = v; if (k === 'place') draft.size = v === 'center' ? 60 : 50; saveDraft();
    if (k === 'emblem' || k === 'place') { const y = scrollY; render(true); scrollTo({ top: y, behavior: 'instant' }); $(`[data-act="d-${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else { $$(`[data-act="d-${k}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); stage(); }
  };
  function edit(el, f) { const id = el.closest('details').dataset.id; f(find(id)); save(); render(true); const d = $(`details[data-id="${id}"]`); if (d) d.open = true; }
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act](e, b.dataset.v, b); else if (e.target.id === 'bag') closeBag(); });

  /* ---------- typing ---------- */
  function shrink(file, max) { return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/webp', .86)); }; i.onerror = no; i.src = u; }); }
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (t.id === 'find') { query = t.value; redo(); } else if (t.id === 'sort') { sort = t.value; redo(); }
    else if (d.d) { draft[d.d] = d.d === 'size' ? +t.value : t.value; saveDraft(); if (d.d !== 'name' && d.d !== 'price') stage(); }
    else if (d.m) { store[d.m] = t.value; save(); if (d.m === 'brand') Garment.setBrand(t.value); chrome('manage'); }
    else if (d.themeKey) { store.theme[d.themeKey] = t.value; save(); chrome('manage'); }
    else if (d.p || d.c) {
      const box = t.closest('details'), p = find(box.dataset.id);
      if (d.p) p[d.p] = d.p === 'price' ? Math.max(0, +t.value || 0) : t.value; else { const [i, j] = d.c.split(','); p.colors[i][j] = t.value; }
      save(); $('h3', box).textContent = p.name; $('summary .price', box).textContent = money(p.price); const c = $('summary canvas', box); if (c) { specs.get(c.dataset.g)[0] = spec(p); queue(c); }
    } else if (t.form?.id === 'ship') { ship[t.name] = t.value; keep('ship', ship); }
  });
  function redo() { const r = $('#results'); r.innerHTML = results(r.dataset.t); watch(r); }
  document.addEventListener('change', async e => {
    const t = e.target, f = t.dataset.file; if (!f || !t.files[0]) return;
    try { if (f === 'draft') { draft.art = await shrink(t.files[0], 512); saveDraft(); stage(); } else { const src = await shrink(t.files[0], 1000); edit(t, p => p.photo = src); toast('Photo added'); } }
    catch { toast('That file could not be read as an image. Try a PNG or JPEG.'); }
  });
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id !== 'ship') return; order = { n: count(), t: total() }; bag = []; ship = {}; keep('ship', ship); saveBag(); location.hash = 'thanks'; });
  document.addEventListener('keydown', e => { const r = e.target.closest?.('.rail'); if (r === e.target && r && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * r.firstElementChild.offsetWidth, behavior: 'smooth' }); } });

  /* ---------- the light follows the pointer; switched off where drawing is slow ---------- */
  let lag = 0, lit = 0;
  addEventListener('pointermove', e => {
    if (lag > 2 || lit || e.pointerType === 'touch') return; const c = $('.lit'); if (!c?.done) return;
    lit = requestAnimationFrame(() => { lit = 0; const r = c.getBoundingClientRect(); if (r.bottom < 0) return; c.light = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; const t = performance.now(); paint(c); if (performance.now() - t > 40) lag++; });
  }, { passive: true });

  Garment.setBrand(store.brand); render();
}
