{
const NEED = 3, KEY = "matchpoint-v1", DAY = 864e5, HAND = 5;
const STEAM = "https://shared.akamai.steamstatic.com/store_item_assets/", CLIP = "https://video.akamai.steamstatic.com/store_trailers/", RAWG = "https://media.rawg.io/media/";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

// What a person can say about a game.
const WANT = 2, LOVED = 1, FINE = 3, NO = -1, BAD = -2, LATER = 0;
const SAID = { 2: "רוצה לשחק", 1: "שיחקתי ואהבתי", 3: "שיחקתי, סביר", "-2": "שיחקתי, לא בשבילי", "-1": "לא מעניין", 0: "אולי אחר כך" };

const svg = (d, c = "") => `<svg class="${c}" viewBox="0 0 24 24">${d}</svg>`;
const I = {
  save: svg('<path d="M7 4h10v16l-5-4-5 4z"/>'), cross: svg('<path d="M6 6l12 12M18 6 6 18"/>'), play: svg('<path d="M8 5.500v13l11-6.500z"/>', "pl"), check: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  heart: svg('<path d="M12 20C5.700 15.400 3.500 12.300 3.500 9 3.500 6.400 5.400 4.500 7.800 4.500c1.700 0 3.200.9 4.200 2.500 1-1.600 2.500-2.500 4.200-2.500 2.400 0 4.300 1.900 4.300 4.500 0 3.300-2.200 6.400-8.500 11z"/>'),
  find: svg('<circle cx="11" cy="11" r="6.500"/><path d="M20 20l-4.200-4.200"/>'), cards: svg('<rect x="8" y="4" width="12" height="16" rx="2.500"/><path d="M4.500 7v10"/>'), grid: svg('<path d="M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z"/>'),
  match: svg('<path d="M12 3.500l2.500 5.600 6 .6-4.500 4 1.300 6L12 16.600 6.700 19.700l1.300-6-4.500-4 6-.6z"/>'), new: svg('<path d="M13 3 5 13.500h6L10 21l9-11.500h-6z"/>'), gem: svg('<path d="M7 5h10l4 5-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5z"/>'),
  classic: svg('<path d="M4 6h16v12H4zM8 18l1.500-3.500h5L16 18"/><circle cx="8.700" cy="10.500" r="1.400"/><circle cx="15.300" cy="10.500" r="1.400"/>'), joker: svg('<path d="M4 8l4 4 4-7 4 7 4-4-2 10H6zM6.500 20.500h11"/>'),
};
I.hit = I.match;
const ROLE = { match: "הכי מתאים לך", hit: "כולם שיחקו בזה", new: "חדש מהתנור", gem: "פנינה נסתרת", classic: "קלאסיקה שפספסת", joker: "ג׳וקר" };

const EXTRA_FIRST = ["grand-theft-aito-vi", "the-last-of-us-part-2", "bloodborne", "the-legend-of-zelda-breath-of-the-wild", "animal-crossing-2019", "super-mario-odyssey", "minecraft", "fornite-battle-royale"];
const FIRST = [1245620,413150,3240220,730,1086940,1145360,367520,1174180,1091500,292030,105600,2379780,620,250900,3405690,2050650,252490,289070,427520,1426210,782330,1794680,945360,739630,2483190,489830,588650,1364780,1454400,1222670];
const PLATS = [["pc", "PC"], ["ps", "PlayStation"], ["xb", "Xbox"], ["sw", "Nintendo Switch"], ["mob", "נייד"], ["old", "קונסולות ישנות"]];
const FAMILY = { PC: "pc", PS5: "ps", PS4: "ps", "Xbox Series": "xb", "Xbox One": "xb", Switch: "sw", "Switch 2": "sw", iOS: "mob", Android: "mob" };
const GENRES = [["הכול",null],["חדשים","new"],["במבצע","sale"],["Roguelike","Roguelike|Roguelite|Action Roguelike|Roguelike Deckbuilder|Bullet Heaven"],["Souls-like","Souls-like"],["RPG","RPG|Action RPG|JRPG|CRPG|Party-Based RPG|MMORPG|Tactical RPG"],["Metroidvania ופלטפורמה","Metroidvania|Platformer|2D Platformer|Precision Platformer|3D Platformer|Puzzle Platformer"],["Shooter","FPS|Shooter|Third-Person Shooter|Looter Shooter|Boomer Shooter|Hero Shooter|Top-Down Shooter|Extraction Shooter"],["Horror","Horror|Survival Horror|Psychological Horror"],["Strategy","Strategy|RTS|Turn-Based Strategy|4X|Grand Strategy|Tower Defense|Turn-Based Tactics|Auto Battler"],["Idle","Idler|Incremental|Clicker"],["Puzzle","Puzzle|Logic|Escape Room|Hidden Object|Sokoban"],["Survival","Survival|Open World Survival Craft|Base Building"],["Simulation","Simulation|Farming Sim|Life Sim|Automation|Colony Sim|Management|City Builder"],["Co-op","mode:c"],["סיפור","Story Rich|Visual Novel|Choices Matter|Walking Simulator|Interactive Fiction"],["קלפים","Card Game|Deckbuilding|Card Battler|Roguelike Deckbuilder"],["Racing","Racing|Driving|Automobile Sim"],["Sports","Sports|Football (Soccer)|Basketball|Football (American)|Golf|Hockey"],["Fighting","Fighting|2D Fighter|3D Fighter|Beat 'em up"],["חינם","free"]];
const MOODS = [["לא משנה",null],["להתפרק","Hack and Slash|FPS|Shooter|Action Roguelike|Fast-Paced|Fighting|Bullet Heaven|Racing|Third-Person Shooter|Souls-like"],["להירגע","Relaxing|Cozy|Farming Sim|Life Sim|Idler|Incremental|Walking Simulator|Wholesome|Casual|Fishing"],["לחשוב","Puzzle|Strategy|Turn-Based Tactics|Automation|Deckbuilding|Detective|Turn-Based Strategy|Base Building|City Builder"],["סיפור טוב","Story Rich|Choices Matter|Visual Novel|Emotional|Cinematic"],["לפחד","Horror|Survival Horror|Psychological Horror"],["לצחוק","Funny|Comedy|Party Game|Dark Humor|Parody"]];
const LONG = ["לא משנה", "סיבוב קצר", "ערב שלם"], SHORT_T = "Roguelike|Roguelite|Action Roguelike|Arcade|Sports|Racing|Fighting|PvP|Card Game|Deckbuilding|Puzzle|Bullet Heaven|Idler|Incremental|Party Game|Battle Royale|2D Fighter|Rhythm".split("|"), LONG_T = "RPG|JRPG|CRPG|Action RPG|Open World|Story Rich|Survival|Base Building|4X|Grand Strategy|Management|Colony Sim|City Builder|Metroidvania".split("|");

const S = { p: {}, seen: [], plats: [], clips: true, day: null, tab: "today", hand: false, view: "cards", genre: 0, recGenre: 0, all: 0, list: WANT, shown: 12, newShown: 6, bout: { from: "all", who: 0, long: 0, mood: 0 } };
let ready = false, refill, built = null, fresh = [], soon = [], NEWS = null, KNOWN = [], queue = [], hist = [], cards = new Map(), fight = null;

/* ================= saving ================= */
const picks = () => { const o = {}; for (const id in S.p) if (S.p[id][0] !== null && Engine.by[id]) o[id] = S.p[id][0]; return o; };
const said = id => S.p[id]?.[0] ?? null;
const likes = () => Object.values(picks()).filter(v => v === WANT || v === LOVED).length;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ p: S.p, seen: S.seen, plats: S.plats, clips: S.clips, day: S.day })); } catch {} };
function say(id, v) { S.p[id] = [v, Date.now()]; store(); }
// Moving picks between devices: a short code with the ids of the games under each answer.
const GROUPS = [LOVED, NO, LATER, WANT, BAD, FINE];
const encode = () => GROUPS.map(v => { let last = 0; return Object.entries(picks()).filter(x => x[1] === v).map(x => +x[0]).sort((a, b) => a - b).map(id => { const d = id - last; last = id; return d.toString(36); }).join("."); }).join("_");
function decode(text) {
  const code = String(text).trim().split("#i=").pop(), parts = code.split("_"); let n = 0;
  if (parts.length < 3 || parts.length > 6 || !/^[0-9a-z._]*$/.test(code)) return -1;
  parts.forEach((part, k) => { let id = 0; if (part) for (const d of part.split(".")) { id += parseInt(d, 36); if (Engine.by[id] && said(id) === null) { S.p[id] = [GROUPS[k], Date.now() - n]; n++; } } });
  if (n) { store(); queue = []; } return n;
}

/* ================= words and numbers ================= */
const nm = g => `<bdi>${esc(g.name)}</bdi>`;
const local0 = d => { const [y, m, a] = d.split("-").map(Number); return new Date(y, m - 1, a); };
const today0 = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; };
const days = d => Math.round((local0(today0()) - local0(d)) / DAY);
const ago = d => { const n = days(d); return n <= 0 ? "היום" : n === 1 ? "אתמול" : n === 2 ? "לפני יומיים" : n < 31 ? `לפני ${n} ימים` : local0(d).toLocaleDateString("he-IL", { day: "numeric", month: "long" }); };
const due = g => { if (!g.when) return "עוד אין תאריך"; const d = local0(g.date), y = d.getFullYear(); if (g.when === "y") return "במהלך " + y; if (g.when === "q") return `רבעון ${Math.floor(d.getMonth() / 3) + 1}, ${y}`; if (g.when === "m") return d.toLocaleDateString("he-IL", { month: "long", year: "numeric" }); const n = -days(g.date); return n <= 0 ? "היום" : n === 1 ? "מחר" : d.toLocaleDateString("he-IL", { day: "numeric", month: "long", ...(y !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const nis = n => `<bdi>₪${(+n).toFixed(2).replace(/\.00$/, "")}</bdi>`;
const price = g => g.free ? "חינם" : g.pr == null ? "" : g.off ? `<span class="price">${nis(g.pr)} <span class="off"><bdi>-${+g.off}%</bdi></span></span>` : `<span class="price">${nis(g.pr)}</span>`;
const score = g => g.soon ? "" : !g.slug ? `${+g.pct}% אהבו` : g.meta ? `<bdi>Metacritic ${+g.meta}</bdi>` : g.rate ? `ציון <bdi>${+g.rate}/5</bdi>` : "";
const facts = g => [g.soon ? due(g) : g.date ? "יצא " + ago(g.date) : g.year, score(g), price(g)].filter(Boolean).join(" · ");
const plats = g => `<p class="pfs" aria-label="פלטפורמות">${g.pf.slice(0, 6).map(p => `<b><bdi>${esc(p)}</bdi></b>`).join("")}</p>`;
const page = g => g.slug ? "https://rawg.io/games/" + encodeURIComponent(g.slug) : "https://store.steampowered.com/app/" + (+g.id) + "/";
const tube = g => "https://www.youtube.com/results?search_query=" + encodeURIComponent(g.name + " gameplay");
const matchOf = g => likes() >= NEED ? Engine.of(picks(), g) : null;
const sticker = g => { const r = matchOf(g); return r && r.match >= 50 ? `<span class="stick">${r.match}%</span>` : ""; };
const and = L => L.length > 1 ? L.slice(0, -1).join(", ") + " ו" + L.at(-1) : L[0] || "";
const does = (g, n = 3) => esc(and(Engine.verbs(g, n)));
function likeLine(g) {
  const e = Engine.explain(g, picks(), KNOWN); if (!e) return "";
  const a = nm(e.base); if (e.series) return `מאותה סדרה כמו ${a}`; return e.diff.length ? `${e.mine ? "כמו" : "בסגנון של"} ${a}, ${e.mine ? "אבל " : ""}${e.diff.map(esc).join(" ו")}` : (e.mine ? `דומה ל-${a}` : `בסגנון של ${a}`);
}
const CREDIT = 'הנתונים, הקליפים והתמונות מ-<a href="https://store.steampowered.com/" target="_blank" rel="noopener">Steam</a> ומ-<a href="https://rawg.io/" target="_blank" rel="noopener">RAWG</a>, והזכויות שייכות ליוצרי המשחקים. המחירים הם ב-Steam בישראל, נכון לעדכון האחרון.';
const has = (g, list, min = .45) => list.some(t => g.tags[t] >= min);
const inGenre = i => { const f = GENRES[i][1]; if (!f) return () => true; if (f === "new") return g => !!g.date && !g.soon; if (f === "sale") return g => g.off > 0; if (f === "free") return g => !!g.free; if (f === "mode:c") return g => g.mode.includes("c"); const t = f.split("|"); return g => has(g, t, .5); };
// With no platform chosen, games that only run on old consoles stay out of the way (search still finds them).
const inPlat = g => S.plats.length ? S.plats.some(p => g.fam.has(p)) : !(g.fam.size === 1 && g.fam.has("old"));

/* ================= pictures and clips ================= */
const own = (g, f) => f.startsWith("steam/") ? STEAM + f : STEAM + "steam/apps/" + g.id + "/" + f;
const shotUrl = (g, f, big) => { const r = f.startsWith("r:"); if (r) f = f.slice(2); return g.slug || r ? RAWG + (big ? "resize/1280/-/" : "crop/600/400/") + f : own(g, f).replace(/\.(jpg|png)$/, big ? ".1920x1080.$1" : ".600x338.$1"); };
const image = (src, lazy) => `<img src="${esc(src)}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ""} draggable="false">`;
const shot = (g, lazy = true) => `<span class="im shot">${image(shotUrl(g, g.shots[0]), lazy)}</span>`;
// Steam covers carry the title; RAWG pictures do not, so the name is written on them.
const cov = g => g.slug ? `<span class="im cov">${image(RAWG + "crop/600/400/" + g.cover, true)}<em>${esc(g.name)}</em></span>`
  : `<span class="im cov"><img src="${esc(own(g, g.cover))}" srcset="${esc(own(g, g.cover))} 300w, ${esc(own(g, g.cover).replace(/\.jpg$/, "_2x.jpg"))} 600w" sizes="(min-width:760px) 180px, 45vw" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
const parts = {};
// The rest of a game's pictures and its clips sit in 64 small files, loaded only when a card needs them.
function media(g) {
  if (g.media) return Promise.resolve(g.media);
  const k = g.id % 64; parts[k] ??= fetch(`data/x/${k}.json?v=${built}`).then(r => r.ok ? r.json() : {}).catch(() => { delete parts[k]; return {}; });
  return parts[k].then(x => { const m = x[g.id] || {}; g.last = m.s?.at(-1) || g.shots[0]; return g.media = [...(m.c || []).map(c => ({ clip: CLIP + c + "/microtrailer.mp4" })), ...[g.shots[0], ...(m.s || [])].map(f => ({ shot: f }))].slice(0, 5); });
}
const gallery = g => `<div class="gal" data-gal="${g.id}"><span class="im shot stage">${image(shotUrl(g, g.shots[0], innerWidth >= 860), false)}</span><div class="th"></div></div>`;
async function fill(gal) {
  const g = Engine.by[gal.dataset.gal], m = await media(g); if (gal.dataset.full) return; gal.dataset.full = 1;
  gal.querySelector(".th").innerHTML = m.length > 1 ? m.map((x, k) => `<button data-k="${k}" aria-pressed="${!k}" aria-label="${x.clip ? "קליפ" : "תמונה"} ${k + 1}"><span class="im shot">${image(shotUrl(g, x.shot || (k ? g.last : g.shots[0])), false)}</span>${x.clip ? I.play : ""}</button>`).join("") : "";
  if (m[0].clip) stage(gal, 0, false); if (gal.dataset.run) run(gal);
}
// Show item k on the stage. Clips are silent, 6 to 8 seconds, and loop.
function stage(gal, k, start = true) {
  const g = Engine.by[gal.dataset.gal], x = g.media?.[k], st = gal.querySelector(".stage"); if (!x) return;
  gal.dataset.now = k; gal.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.k === k));
  st.querySelector("video")?.remove(); st.querySelector(".pl")?.remove();
  if (x.shot) { st.querySelector("img").src = shotUrl(g, x.shot, innerWidth >= 860); return; }
  st.querySelector("img").src = shotUrl(g, g.shots[0], innerWidth >= 860);
  if (!start && !S.clips) { st.insertAdjacentHTML("beforeend", I.play); return; }
  clip(st, x.clip, start);
}
function clip(st, src, start) {
  const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = start ? "auto" : "metadata"; v.src = src;
  v.addEventListener("playing", () => v.classList.add("on")); v.addEventListener("error", () => v.remove()); st.append(v);
  if (start) v.play().catch(() => { if (!st.querySelector(".pl")) st.insertAdjacentHTML("beforeend", I.play); });
}
// Only what is on screen moves. Games without a clip turn their pictures over instead.
let slide;
function run(gal) {
  gal.dataset.run = 1; const g = Engine.by[gal.dataset.gal]; if (!g.media) return;
  const v = gal.querySelector(".stage video"); if (v) { v.preload = "auto"; v.play().catch(() => { if (!gal.querySelector(".stage .pl")) gal.querySelector(".stage").insertAdjacentHTML("beforeend", I.play); }); return; }
  if (!g.media.some(x => x.clip) && g.media.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches) { clearInterval(slide); slide = setInterval(() => { if (!gal.isConnected || gal.dataset.held) return clearInterval(slide); stage(gal, ((+gal.dataset.now || 0) + 1) % g.media.length); }, 2200); }
}
const hush = () => { clearInterval(slide); $$("video").forEach(v => v.pause()); };

/* ================= the cards ================= */
function headLine(q, g) {
  if (q.role) return `<span class="stick">${ROLE[q.role]}</span>${matchOf(g)?.match >= 55 ? `<span>${matchOf(g).match}% התאמה</span>` : ""}`;
  const r = matchOf(g), st = r && r.match >= 60 ? `<span class="stick">${r.match}%</span>` : "";
  if (g.date && !g.soon && days(g.date) <= 45) return `${st}<span>חדש, יצא ${ago(g.date)}</span>`;
  return st ? `${st}<span>התאמה לטעם שלך</span>` : q.why === "wild" ? "<span>משהו אחר ממה שראית עד עכשיו</span>" : q.why === "hit" ? "<span>אחד המשחקים הפופולריים ביותר</span>" : "";
}
const body = (g, top) => { const l = likeLine(g), d = does(g); return `${top ? `<div class="why">${top}</div>` : ""}<h2${g.name.length > 22 ? ' class="long"' : ""}>${nm(g)}</h2>${l ? `<p class="like">${l}</p>` : ""}${d ? `<p class="does"><b>מה עושים:</b> ${d}</p>` : ""}${g.he ? `<p class="about">${esc(g.he)}</p>` : ""}<p class="facts">${facts(g)}${g.slug ? ` · <a href="${page(g)}" target="_blank" rel="noopener">RAWG</a>` : ""}</p>${plats(g)}`; };
function makeCard(q) {
  const g = Engine.by[q.id], el = document.createElement("article"); el.className = "card" + (q.role && !q.open ? " shut" : "");
  el.innerHTML = `<div class="face">${gallery(g)}<div class="txt">${body(g, headLine(q, g))}</div><div class="verdict y"><span>${I.save}</span></div><div class="verdict n"><span>${I.cross}</span></div></div>${q.role ? `<div class="back ${q.role}"><span class="o">${I[q.role]}</span><span>${ROLE[q.role]}</span></div>` : ""}`;
  drag(el); fill(el.querySelector(".gal")); return el;
}
const keepDeck = () => { const f = inGenre(S.genre); return g => f(g) && inPlat(g); };
function layout(more = true) {
  const deck = $("#deck"), p = picks();
  if (S.hand) { if (more) queue = S.day.cards.slice(S.day.i).map(c => ({ id: c.id, role: c.role, open: c.open })); }
  else while (more && queue.length < 4) { const n = Engine.next(p, queue.map(q => q.id), keepDeck()); if (!n) break; queue.push({ id: n.g.id, why: n.why }); }
  deck.querySelector(".empty")?.remove(); const ids = queue.map(q => q.id);
  for (const [id, el] of cards) if (!ids.includes(id)) { cards.delete(id); if (!el.classList.contains("out")) el.remove(); }
  queue.slice(0, 4).forEach((q, i) => { let el = cards.get(q.id); if (!el) { el = makeCard(q); cards.set(q.id, el); deck.append(el); } el.dataset.i = i; el.style.zIndex = 10 - i; el.inert = i > 0; });
  if (more && !queue.length && !S.hand) deck.insertAdjacentHTML("beforeend", `<div class="empty"><h2>נגמרו המשחקים כאן</h2><p>${S.genre || S.plats.length ? "עברת על כל המשחקים בסינון הזה." : "עברת על כל הקטלוג. מחר מגיעים חדשים."}</p>${S.genre || S.plats.length ? '<button class="btn go" data-g0>להציג הכול</button>' : ""}</div>`);
  const top = queue[0] && cards.get(queue[0].id);
  if (top) {
    if (top.classList.contains("shut") && !top.classList.contains("turn")) { queue[0].open = true; S.day.cards[S.day.i].open = true; store(); setTimeout(() => { top.classList.add("turn"); top.style.transform = ""; void top.offsetWidth; top.classList.remove("shut"); setTimeout(() => top.classList.remove("turn"), 560); }, 420); top.classList.add("turn"); }
    run(top.querySelector(".gal"));
  }
  for (const b of ["#no", "#want", "#played", "#later"]) $(b).disabled = !queue.length;
  ask(false); pips();
}
const ask = open => { $("#ask").hidden = open; $("#how").hidden = !open; $("#undo").disabled = !open && !hist.length; };
function pips() { badge(); const h = S.hand && S.tab === "play"; $("#pips").hidden = !h; if (h) $("#pips").innerHTML = S.day.cards.map((c, i) => `<i class="${i < S.day.i ? "d" : ""}"></i>`).join("") + `<span>${Math.min(S.day.i + 1, S.day.cards.length)} מתוך ${S.day.cards.length}</span>`; }
function decide(v, dy = 0) {
  if (!queue.length) return;
  const q = queue.shift(), el = cards.get(q.id), before = likes(), side = v === WANT ? 1 : v === NO ? -1 : 0;
  clearInterval(slide); el.querySelector("video")?.pause(); el.classList.remove("drag", "turn", "shut"); el.classList.add("out"); el.style.zIndex = 20;
  el.querySelector(".y").style.opacity = side > 0 ? 1 : 0; el.querySelector(".n").style.opacity = side < 0 ? 1 : 0; void el.offsetWidth;
  el.style.transform = side ? `translate(${side * (innerWidth * .75 + 340)}px,${dy * .5}px) rotate(${side * 16}deg)` : "translateY(-120vh)"; setTimeout(() => el.remove(), 300);
  hist.push({ q, v, hand: S.hand }); say(q.id, v); $("#live").textContent = Engine.by[q.id].name + ": " + SAID[v];
  if (S.hand) { S.day.cards[S.day.i].v = v; S.day.i++; store(); if (S.day.i >= S.day.cards.length) { pips(); setTimeout(() => { S.hand = false; queue = []; hist = []; go("today"); }, 330); return; } }
  if (before === NEED - 1 && likes() === NEED) { queue = queue.slice(0, 1); toast("עכשיו ההמלצות מותאמות לטעם שלך"); }
  layout(false); clearTimeout(refill); refill = setTimeout(() => { if (S.tab === "play") layout(); }, 310);
}
function undo() {
  const h = hist.pop(); if (!h) return; say(h.q.id, null);
  if (S.hand) { S.day.i--; delete S.day.cards[S.day.i].v; store(); }
  queue = [h.q, ...queue.filter(x => x.id !== h.q.id)]; layout(!S.hand);
  const el = cards.get(h.q.id), side = h.v === WANT ? 1 : h.v === NO ? -1 : 0; el.classList.add("drag"); el.style.transform = side ? `translate(${side * innerWidth}px,0) rotate(${side * 14}deg)` : "translateY(-110vh)"; void el.offsetWidth; el.classList.remove("drag"); el.style.transform = "";
}
function drag(el) {
  let x0, y0, dx = 0, dy = 0, id = null, t0 = 0, on = false;
  const show = () => { el.style.transform = dx ? `translate(${dx}px,${dy * .3}px) rotate(${dx / 28}deg)` : ""; el.querySelector(".y").style.opacity = Math.max(0, Math.min(1, dx / 90)); el.querySelector(".n").style.opacity = Math.max(0, Math.min(1, -dx / 90)); };
  el.addEventListener("pointerdown", e => { if (e.button || id !== null || el.classList.contains("out") || el.classList.contains("shut")) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; t0 = e.timeStamp; on = false; });
  el.addEventListener("pointermove", e => { if (e.pointerId !== id) return; dx = e.clientX - x0; dy = e.clientY - y0; if (!on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; on = true; el.setPointerCapture(id); el.classList.add("drag"); } show(); });
  const end = e => { if (e.pointerId !== id) return; id = null; if (!on) return; el.classList.remove("drag"); const speed = Math.abs(dx) / Math.max(1, e.timeStamp - t0); if (e.type === "pointerup" && (Math.abs(dx) > 90 || (Math.abs(dx) > 32 && speed > .5))) return decide(dx > 0 ? WANT : NO, dy); dx = dy = 0; show(); };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
}

/* ================= today ================= */
function deal() {
  const d = today0(); if (S.day?.d === d && S.day.cards.every(c => Engine.by[c.id])) return;
  S.day = { d, i: 0, cards: Engine.five(picks(), inPlat, g => days(g.date)).map(c => ({ id: c.g.id, role: c.role })) }; store();
}
const mark = v => v === WANT || v === LOVED ? `<span class="v w">${v === WANT ? I.save : I.heart}</span>` : `<span class="v">${v === NO || v === BAD ? I.cross : I.check}</span>`;
function handBox() {
  const D = S.day, n = D.cards.length, done = D.i >= n, kept = D.cards.filter(c => c.v === WANT).length;
  const fan = D.cards.map((c, k) => c.v !== undefined ? `<span class="f" style="--k:${k + (5 - n) / 2}">${cov(Engine.by[c.id])}${mark(c.v)}</span>` : `<span class="f back ${c.role}" style="--k:${k + (5 - n) / 2}"><span class="o">${I[c.role]}</span></span>`).join("");
  const h = 24 - new Date().getHours();
  return `<section class="hand"><button class="fan" ${done ? "data-t=\"play\" aria-label=\"עוד קלפים\"" : "data-hand aria-label=\"לפתוח את החמישייה של היום\""}>${fan}</button>
    <h3>${done ? kept ? `שמרת ${kept === 1 ? "משחק אחד" : kept + " משחקים"} היום` : "סיימת את החמישייה" : D.i ? `נשארו ${n - D.i} קלפים` : "החמישייה של היום"}</h3>
    <p class="soft">${done ? `חמישייה חדשה בעוד ${h === 1 ? "שעה" : h + " שעות"}.` : "חמישה משחקים שנבחרו בשבילך, כל אחד מסיבה אחרת."}</p>
    ${done ? `<div class="two" style="width:100%;max-width:400px"><button class="btn" data-sharehand>לשתף</button><button class="btn go" data-t="play">עוד קלפים</button></div>` : `<button class="btn go" data-hand>${D.i ? "להמשיך" : "לפתוח את הקלפים"}</button>`}</section>`;
}
const saveBtn = g => `<button class="save" data-save="${g.id}" aria-pressed="${said(g.id) === WANT}" aria-label="${g.soon ? "מחכה ל" : "רוצה לשחק: "}${esc(g.name)}">${I.save}</button>`;
const row = (g, sub) => `<div class="it"><button data-open="${g.id}"><span class="pic">${shot(g)}${sticker(g)}</span><span><b>${nm(g)}</b><span class="soft">${sub}</span></span></button>${saveBtn(g)}</div>`;
const cv = (g, sub) => `<div class="cv"><button data-open="${g.id}">${cov(g)}<b>${nm(g)}</b><span class="soft">${sub}</span></button>${sticker(g)}${saveBtn(g)}</div>`;
const undecided = g => { const v = said(g.id); return v === null || v === LATER; };
function badge() { const n = ready && S.day ? S.day.cards.length - S.day.i : 0; $("#badge").hidden = !n; $("#badge").textContent = n; }
function drawToday() {
  deal(); const box = $("#today .page"), p = picks(), me = likes() >= NEED, mine = me && !S.all, old = new Set(S.seen), isNew = g => old.size && !old.has(g.id), of = g => Engine.of(p, g);
  let out = fresh.filter(g => undecided(g) && inPlat(g) && !S.day.cards.some(c => c.id === g.id));
  if (mine) { const sc = g => of(g).score + .28 * Math.exp(-days(g.date) / 25) + (isNew(g) ? .15 : 0); out = out.filter(g => of(g).match >= 58).sort((a, b) => sc(b) - sc(a)); }
  else out.sort((a, b) => b.n / (days(b.date) + 3) - a.n / (days(a.date) + 3));
  let up = soon.filter(g => said(g.id) !== NO && inPlat(g)); if (mine) up = up.filter(g => said(g.id) === WANT || of(g).match >= 55);
  const dated = up.filter(g => g.when === "d").sort((a, b) => a.date < b.date ? -1 : 1), far = up.filter(g => g.when !== "d"), groups = [];
  for (const g of dated.slice(0, 16)) { const t = due(g); groups.at(-1)?.t === t ? groups.at(-1).l.push(g) : groups.push({ t, l: [g] }); }
  const wantSale = Engine.games.filter(g => said(g.id) === WANT && g.off).sort((a, b) => b.off - a.off);
  const deals = me ? Engine.rank(p).filter(g => g.off >= 40 && undecided(g) && inPlat(g)).slice(0, 12) : Engine.games.filter(g => g.off >= 50 && undecided(g) && inPlat(g)).sort((a, b) => b.n - a.n).slice(0, 12);
  const sale = g => `${price(g)}${g.till ? `<br>עד ${local0(g.till).toLocaleDateString("he-IL", { day: "numeric", month: "long" })}` : ""}`;
  box.innerHTML = `<div class="mast"><h2>${new Date().toLocaleDateString("he-IL", { weekday: "long" })}</h2><p>${new Date().toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" })}<br><span class="soft">עודכן ${ago(built.slice(0, 10))} ב-${new Date(built).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</span></p></div>
    ${handBox()}
    ${wantSale.length ? `<section><h3>מהרשימה שלך, במבצע</h3><div class="list">${wantSale.slice(0, 8).map(g => row(g, sale(g))).join("")}</div></section>` : ""}
    ${deals.length ? `<section><h3>${me ? "במבצע, ומתאים לך" : "מבצעים גדולים"}</h3><div class="scroll">${deals.map(g => cv(g, price(g))).join("")}</div></section>` : ""}
    <section><h3>יצאו לאחרונה</h3>${me ? `<div class="scroll"><button class="chip" data-all="0" aria-pressed="${!S.all}">מתאים לי</button><button class="chip" data-all="1" aria-pressed="${!!S.all}">הכול, לפי פופולריות</button></div>` : ""}<div class="list">${out.slice(0, S.newShown).map(g => row(g, `${isNew(g) ? '<span class="fresh">נוסף מאז הביקור הקודם</span><br>' : ""}${ago(g.date)}${price(g) ? " · " + price(g) : ""}<br>${does(g, 2)}`)).join("") || "<p>אין כרגע משחקים חדשים שמתאימים לך. כדאי להציץ ב\"הכול\".</p>"}</div>${out.length > S.newShown ? '<button class="btn" data-morenew>עוד משחקים חדשים</button>' : ""}</section>
    ${groups.length ? `<section><h3>בקרוב</h3><div>${groups.map(d => `<p class="tall when">${d.t}</p><div class="list">${d.l.map(g => row(g, `${does(g, 2)}<br><bdi>${esc(g.pf.slice(0, 3).join(", "))}</bdi>`)).join("")}</div>`).join("")}</div></section>` : ""}
    ${far.length ? `<section><h3>רחוק יותר באופק</h3><div class="scroll">${far.slice(0, 40).map(g => cv(g, due(g))).join("")}</div></section>` : ""}
    <section id="nwbox"></section><p class="note">${CREDIT}</p>`;
  drawNews(); const ids = fresh.map(g => g.id); if (ids.some(id => !old.has(id))) { S.seen = ids; store(); }
}
async function drawNews() {
  if (!NEWS) try { NEWS = await (await fetch("data/news.json?v=" + built)).json(); } catch { NEWS = []; }
  const box = $("#nwbox"); if (!box) return;
  let L = NEWS.filter(n => [WANT, LOVED].includes(said(n.id)) && Engine.by[n.id]).slice(0, 12), t = "חדש במשחקים שלך";
  if (!L.length) { t = "עדכונים במשחקים הגדולים"; L = NEWS.filter(n => Engine.by[n.id]?.n > 150000).slice(0, 6); }
  box.innerHTML = L.length ? `<h3>${t}</h3><div class="list">${L.map(n => `<a class="nw" target="_blank" rel="noopener" href="https://store.steampowered.com/news/app/${+n.id}/view/${esc(n.gid)}">${cov(Engine.by[n.id])}<span><b><bdi>${esc(n.title)}</bdi></b><span class="soft">${nm(Engine.by[n.id])} · ${ago(n.date)}</span></span></a>`).join("")}</div>` : "";
}

/* ================= recommendations as a list ================= */
function drawRecs() {
  const box = $("#recs .page"), p = picks(), n = likes(), f = inGenre(S.recGenre), keep = g => f(g) && inPlat(g);
  if (n < NEED) { box.innerHTML = `<section><h2>עוד ${NEED - n === 1 ? "משחק אחד" : NEED - n + " משחקים"} וזה נפתח</h2><p>צריך ${NEED} משחקים שאהבת או רוצה לשחק כדי להבין את הטעם שלך.</p><div class="wrap"><button class="btn go" data-cards>לקלפים</button><button class="btn" data-find>לחפש משחק שאהבת</button></div></section>`; return; }
  const R = Engine.recommend(p, S.shown, keep).filter(r => r.match >= 50);
  box.innerHTML = `<section><h2>בשבילך</h2><p class="soft">לפי ${n} משחקים שאהבת או רוצה לשחק, מתוך ${Engine.games.length.toLocaleString("he-IL")}.</p><div class="scroll">${GENRES.map(([t], i) => `<button class="chip" data-rg="${i}" aria-pressed="${S.recGenre === i}">${t}</button>`).join("")}</div></section>
    <div class="covs">${R.map(r => cv(r.g, likeLine(r.g) || does(r.g))).join("") || "<p>אין כאן התאמות טובות עדיין.</p>"}</div>${R.length >= S.shown ? '<button class="btn" data-more>עוד המלצות</button>' : ""}<p class="note">${CREDIT}</p>`;
}

/* ================= knockout: what do we play tonight ================= */
function drawDuel() {
  const box = $("#duel"); if (fight?.done) return drawChamp(); if (fight) return drawBout();
  const B = S.bout, mine = Engine.games.filter(g => said(g.id) === WANT && !g.soon).length, set = (k, L) => L.map((t, i) => `<button class="chip" data-b="${k}" data-v="${i}" aria-pressed="${B[k] === i}">${Array.isArray(t) ? t[0] : t}</button>`).join("");
  box.innerHTML = `<div class="set"><div><h2>מה משחקים הערב?</h2><p>שמונה משחקים, שבע החלטות, מנצח אחד.</p></div>
    <section><b>מאיפה הם באים?</b><div class="wrap"><button class="chip" data-b="from" data-v="all" aria-pressed="${B.from === "all"}">הפתיעו אותי</button><button class="chip" data-b="from" data-v="mine" aria-pressed="${B.from === "mine"}">מהרשימה שלי (${mine})</button></div></section>
    <section><b>איזה מצב רוח?</b><div class="wrap">${set("mood", MOODS)}</div></section>
    <section><b>כמה זמן יש?</b><div class="wrap">${set("long", LONG)}</div></section>
    <section><b>עם מי?</b><div class="wrap">${set("who", ["לא משנה", "לבד", "עם חברים"])}</div></section>
    <button class="btn go" id="bell">להתחיל את הנוק-אאוט</button></div>`;
}
function startFight() {
  const B = S.bout, p = picks(), mood = MOODS[B.mood][1]?.split("|");
  const fits = g => !g.soon && inPlat(g) && (!mood || has(g, mood)) && (B.long === 0 || has(g, B.long === 1 ? SHORT_T : LONG_T)) && (B.who === 0 || g.mode.includes(B.who === 1 ? "s" : "c") || (B.who === 2 && g.mode.includes("p")));
  const mix = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), pool = [];
  if (B.from === "mine") pool.push(...mix(Engine.games.filter(g => said(g.id) === WANT && fits(g))).slice(0, 8));
  const more = (likes() ? Engine.rank(p) : Engine.pop ??= [...Engine.games].sort((a, b) => (b.n || 0) - (a.n || 0))).filter(g => fits(g) && ![NO, BAD, FINE].includes(said(g.id)) && !pool.includes(g) && (g.n || 0) > 800).slice(0, 48);
  for (const g of mix(more)) { if (pool.length >= 8) break; if (!pool.some(x => Engine.sim(x, g) > .85)) pool.push(g); }
  if (pool.length < 8) return toast("אין מספיק משחקים שמתאימים. כדאי לשחרר אחד מהתנאים.");
  fight = { round: mix(pool), next: [], i: 0, n: 0 }; drawBout();
}
function drawBout() {
  const F = fight, a = F.round[F.i * 2], b = F.round[F.i * 2 + 1], name = { 8: "רבע גמר", 4: "חצי גמר", 2: "גמר" }[F.round.length];
  $("#duel").innerHTML = `<div class="ring"><div class="top"><span class="tall">${name}</span><span class="dots" aria-label="${F.n} מתוך 7">${Array.from({ length: 7 }, (_, i) => `<i class="${i < F.n ? "d" : ""}"></i>`).join("")}</span><button class="chip" id="quit">ביטול</button></div>
    <div class="pair">${[a, b].map(g => `<button class="side1" data-win="${g.id}"><span class="im shot">${image(shotUrl(g, g.shots[0], innerWidth >= 860), false)}</span><span class="t"><span class="nm">${esc(g.name)}</span><span class="d">${does(g)}</span></span></button>`).join("")}<span class="stick vs" aria-hidden="true">VS</span></div></div>`;
  if (S.clips) $$(".side1").forEach((el, i) => { const g = [a, b][i]; media(g).then(m => { const c = m.find(x => x.clip); if (c && el.isConnected) clip(el.querySelector(".im"), c.clip, true); }); });
  const nx = F.round[F.i * 2 + 2]; if (nx) media(nx);
}
function win(id) {
  const F = fight, els = $$(".side1"); if (F.lock) return; F.lock = true; const w = Engine.by[id];
  els.forEach(el => el.classList.add(+el.dataset.win === id ? "win" : "lose")); F.next.push(w); F.i++; F.n++;
  setTimeout(() => { F.lock = false; if (F.i * 2 >= F.round.length) { F.round = F.next; F.next = []; F.i = 0; } if (F.round.length === 1) { F.done = w; drawChamp(); } else drawBout(); }, 430);
}
function drawChamp() {
  const g = fight.done, v = said(g.id);
  $("#duel").innerHTML = `<div class="champ"><span class="stick">הערב משחקים</span>${gallery(g)}<h2>${nm(g)}</h2>${likeLine(g) ? `<p class="like">${likeLine(g)}</p>` : ""}<p class="does"><b>מה עושים:</b> ${does(g)}</p><p class="facts">${facts(g)}</p>${plats(g)}
    <a class="btn go" target="_blank" rel="noopener" href="${page(g)}">לעמוד המשחק ב-${g.slug ? "RAWG" : "Steam"}</a><div class="two"><button class="btn" data-save="${g.id}" aria-pressed="${v === WANT}">${I.save}לרשימה</button><button class="btn" data-sharewin>לשתף</button></div><button class="btn" id="again">סיבוב חדש</button></div>`;
  const gal = $("#duel .gal"); fill(gal); run(gal); $("main").scrollTop = 0;
}

/* ================= mine ================= */
function drawMine() {
  const p = picks(), by = v => Engine.games.filter(g => p[g.id] === v), want = by(WANT);
  const sets = { 2: want.filter(g => !g.soon), 9: want.filter(g => g.soon), 1: [...by(LOVED), ...by(FINE), ...by(BAD)], "-1": by(NO), 0: by(LATER) };
  const now = sets[S.list].sort((a, b) => S.p[b.id][1] - S.p[a.id][1]);
  const list = S.list === WANT ? `<div class="list">${now.map(g => row(g, `${price(g) || "אין מחיר ב-Steam"}<br>${does(g, 2)}`)).join("")}</div>`
    : `<div class="covs sm">${now.slice(0, 400).map(g => `<div class="cv"><button data-open="${g.id}" aria-label="${esc(g.name)}">${cov(g)}<span class="soft">${g.soon ? due(g) : S.list === 1 ? { 1: "אהבתי", 3: "סביר", "-2": "לא בשבילי" }[p[g.id]] : ""}</span></button></div>`).join("")}</div>`;
  $("#mine .page").innerHTML = `<section><h2>שלי</h2><button class="btn" data-find style="justify-content:flex-start">${I.find}להוסיף משחק ששיחקת</button>
    <div class="scroll">${[[2, "רוצה לשחק"], [9, "מחכה להם"], [1, "שיחקתי"], [-1, "לא מעניין"], [0, "אולי אחר כך"]].map(([v, t]) => `<button class="chip" data-list="${v}" aria-pressed="${S.list === v}">${t} ${sets[v].length}</button>`).join("")}</div></section>
    ${now.length ? list : `<p>אין כאן משחקים עדיין.</p>`}${S.list === WANT && now.length > 1 ? `<button class="btn go" data-fromlist>לא יודע במה להתחיל? נוק-אאוט</button>` : ""}
    ${likes() >= NEED ? `<section><h3>הטעם שלך</h3><div class="taste">${Engine.taste(p, 6).map(([t, w]) => `<div><bdi>${esc(t)}</bdi><i style="width:${Math.round(w * 100)}%"></i></div>`).join("")}</div></section>` : ""}
    <section><h3>הגדרות</h3><b>על מה משחקים?</b><div class="wrap" data-plats>${platChips()}</div><b>קליפים</b><div class="wrap"><button class="chip" data-clips="1" aria-pressed="${S.clips}">רצים לבד</button><button class="chip" data-clips="0" aria-pressed="${!S.clips}">רק בלחיצה</button></div><p class="soft">קליפ שוקל בערך 2MB. "רק בלחיצה" חוסך גלישה, וגם עוזר למי שלא רוצה ספוילרים.</p></section>
    <div class="wrap"><button class="btn" data-share>לשתף את האפליקציה</button><button class="btn" data-move>להעביר למכשיר אחר</button></div>${Object.keys(p).length ? '<button id="reset">לאפס את כל הבחירות</button>' : ""}<p class="note">${CREDIT}</p>`;
}
const platChips = () => PLATS.map(([k, t]) => `<button class="chip" data-plat="${k}" aria-pressed="${S.plats.includes(k)}">${t}</button>`).join("");

/* ================= sheets, first visit, sharing ================= */
function openGame(id) {
  const g = Engine.by[id]; if (!g) return; hush(); const v = said(id), d = $("#sheet"), nw = (NEWS || []).find(n => n.id === g.id), r = matchOf(g), sim = Engine.similar(g, 10, inPlat), modes = [g.mode.includes("s") && "לבד", g.mode.includes("c") && "Co-op", g.mode.includes("p") && "נגד אחרים"].filter(Boolean).join(", ");
  d.innerHTML = `<button class="x" data-close aria-label="סגירה">${I.cross}</button>${gallery(g)}<div class="in">${body(g, r && r.match >= 50 ? `<span class="stick">${r.match}%</span><span>התאמה לטעם שלך</span>` : "")}${modes ? `<p class="soft">איך משחקים: ${modes}</p>` : ""}
    <div class="two"><button class="btn go" data-set="${WANT}" aria-pressed="${v === WANT}">${I.save}${g.soon ? "מחכה לו" : "רוצה לשחק"}</button><button class="btn" data-set="${NO}" aria-pressed="${v === NO}">${I.cross}לא מעניין</button></div>
    ${g.soon ? "" : `<p class="soft">שיחקת בו? איך היה?</p><div class="how"><button class="btn" data-set="${LOVED}" aria-pressed="${v === LOVED}">אהבתי</button><button class="btn" data-set="${FINE}" aria-pressed="${v === FINE}">סביר</button><button class="btn" data-set="${BAD}" aria-pressed="${v === BAD}">לא בשבילי</button></div>`}
    <a class="link" target="_blank" rel="noopener" href="${tube(g)}">לראות gameplay ב-YouTube</a><a class="link" target="_blank" rel="noopener" href="${page(g)}">לעמוד המשחק ב-${g.slug ? "RAWG" : "Steam"}</a>
    ${nw ? `<a class="link" target="_blank" rel="noopener" href="https://store.steampowered.com/news/app/${+g.id}/view/${esc(nw.gid)}">עדכון אחרון:&nbsp;<bdi>${esc(nw.title)}</bdi></a>` : ""}
    <div class="tags">${Object.keys(g.tags).map(t => `<bdi>${esc(t)}</bdi>`).join("")}</div><h3>דומים לו</h3><div class="scroll" style="--gut:18px">${sim.map(x => cv(x, price(x))).join("")}</div></div>`;
  d.dataset.id = id; if (!d.open) d.showModal(); d.scrollTop = 0; const gal = d.querySelector(".gal"); fill(gal); run(gal);
}
function find() {
  const q = $("#q").value.trim().toLowerCase(); Engine.pop ??= [...Engine.games].sort((a, b) => (b.n || 0) - (a.n || 0));
  const L = q.length < 2 ? Engine.pop.slice(0, 20) : Engine.games.map(g => { const n = g.name.toLowerCase(), i = n.indexOf(q); return [g, i < 0 ? -1 : (i ? n[i - 1] === " " ? 1 : 0 : 2) * 10 + Math.log10((g.n || 0) + 10)]; }).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1]).slice(0, 30).map(x => x[0]);
  $("#found").innerHTML = L.map(g => row(g, `${facts(g)}${said(g.id) !== null ? `<br><span class="fresh">${SAID[said(g.id)]}</span>` : ""}`)).join("") || `<p style="padding:12px 0">לא מצאתי "${esc($("#q").value)}". כדאי לנסות את השם באנגלית.</p>`;
}
function drawFirst() {
  const slugs = new Map(Engine.games.filter(g => g.slug).map(g => [g.slug, g.id])), more = EXTRA_FIRST.map(s => slugs.get(s)), ids = []; for (let i = 0; i < FIRST.length; i++) { ids.push(FIRST[i]); if (i % 3 === 1 && more.length) ids.push(more.shift()); }
  $("#first").innerHTML = `<div><h3>על מה משחקים?</h3><div class="scroll" data-plats style="margin-top:8px">${platChips()}</div></div><div><h3>מה כבר שיחקת ואהבת?</h3><p class="soft">לפי זה נבחר לך חמישה קלפים בכל יום.</p></div>
    <div class="g">${ids.filter(id => Engine.by[id]).map(id => `<button data-first="${id}" aria-pressed="false" aria-label="${esc(Engine.by[id].name)}">${cov(Engine.by[id])}${I.heart}</button>`).join("")}</div><div class="two" style="grid-template-columns:1fr 2fr"><button class="btn" id="fskip">דילוג</button><button class="btn go" id="fgo">יאללה, להתחיל</button></div>`;
}
let toastT; const toast = t => { const b = $("#toast"); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => b.hidden = true, 3800); };
const site = () => location.origin + location.pathname;
function share(text, b) { const full = text + "\n" + site(); if (navigator.share) navigator.share({ text: full }).catch(() => {}); else (navigator.clipboard?.writeText(full) || Promise.reject()).then(() => toast("הועתק. אפשר להדביק בכל מקום.")).catch(() => toast("לא הצלחתי להעתיק")); }

/* ================= moving around ================= */
function draw() {
  hush(); const none = !Object.keys(S.p).length && !S.started, t = none ? "first" : S.tab === "play" && S.view === "list" && !S.hand ? "recs" : S.tab;
  for (const x of ["first", "today", "play", "recs", "duel", "mine"]) $("#" + x).hidden = x !== t;
  const free = S.tab === "play" && !S.hand && !none; $("#filter").hidden = !free || S.view === "list"; $("#view").hidden = !free; $("#view").innerHTML = S.view === "list" ? I.cards + "קלפים" : I.grid; $("#view").setAttribute("aria-label", S.view === "list" ? "לעבור לקלפים" : "לעבור לרשימה");
  $("#fname").textContent = S.genre ? GENRES[S.genre][0] : S.plats.length === 1 ? PLATS.find(x => x[0] === S.plats[0])[1] : S.plats.length ? S.plats.length + " פלטפורמות" : "הכול";
  const cur = S.hand ? "today" : S.tab; $$("nav button").forEach(b => b.dataset.t === cur ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("#find-open").hidden = S.hand && S.tab === "play"; pips();
  ({ first: drawFirst, today: drawToday, play: layout, recs: drawRecs, duel: drawDuel, mine: drawMine })[t](); badge();
}
const clear = () => { queue = []; for (const el of cards.values()) el.remove(); cards.clear(); };
function go(t) { if (S.hand || t === "play") { if (S.hand) { S.hand = false; hist = []; } if (S.tab !== "play" || queue[0]?.role) clear(); } S.tab = t; S.shown = 12; S.newShown = 6; draw(); $("main").scrollTop = 0; }
function toggle(id, v) { say(id, said(id) === v ? null : v); queue = queue.filter(q => q.id !== id || S.hand); $$(`[data-save="${id}"]`).forEach(b => b.setAttribute("aria-pressed", said(id) === WANT)); }
const keepScroll = f => { const m = $("main"), y = m.scrollTop; f(); m.scrollTop = y; };
document.addEventListener("click", e => {
  if (!ready) return; if (e.target.tagName === "DIALOG") return e.target.close();
  const st = e.target.closest(".stage"); if (st) { const gal = st.closest(".gal"), n = Engine.by[gal.dataset.gal].media?.length || 1; gal.dataset.held = 1; return stage(gal, st.querySelector(".pl") ? +gal.dataset.now || 0 : ((+gal.dataset.now || 0) + 1) % n); }
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.k) { const gal = b.closest(".gal"); gal.dataset.held = 1; stage(gal, +d.k); }
  else if ("close" in d) b.closest("dialog").close();
  else if (d.save) toggle(+d.save, WANT);
  else if (d.open) { $("#search").open && $("#search").close(); openGame(+d.open); }
  else if (d.set) { toggle(+$("#sheet").dataset.id, +d.set); $("#sheet").close(); }
  else if (d.t) go(d.t);
  else if ("hand" in d) { clear(); hist = []; S.hand = true; S.tab = "play"; draw(); }
  else if (b.id === "want") decide(WANT); else if (b.id === "no") decide(NO); else if (b.id === "later") decide(LATER); else if (b.id === "played") ask(true); else if (d.how) decide(+d.how); else if (b.id === "undo") $("#how").hidden ? undo() : ask(false);
  else if (b.id === "view") { S.view = S.view === "list" ? "cards" : "list"; draw(); $("main").scrollTop = 0; }
  else if ("cards" in d) { S.view = "cards"; draw(); }
  else if (d.b) { S.bout[d.b] = d.b === "from" ? d.v : +d.v; keepScroll(drawDuel); }
  else if (b.id === "bell") startFight(); else if (d.win) win(+d.win); else if (b.id === "quit" || b.id === "again") { fight = null; drawDuel(); $("main").scrollTop = 0; }
  else if ("fromlist" in d) { S.bout = { from: "mine", who: 0, long: 0, mood: 0 }; fight = null; go("duel"); startFight(); }
  else if (d.first) { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); const n = $$('#first [data-first][aria-pressed=true]').length; $("#fgo").textContent = n ? `להמשיך עם ${n}` : "יאללה, להתחיל"; }
  else if (b.id === "fgo" || b.id === "fskip") { S.started = true; if (b.id === "fgo") $$('#first [data-first][aria-pressed=true]').forEach(x => say(+x.dataset.first, LOVED)); S.day = null; go("today"); }
  else if (b.id === "filter") { $("#glist").innerHTML = GENRES.map(([t], i) => `<button class="chip" data-genre="${i}" aria-pressed="${S.genre === i}">${t}</button>`).join(""); $$("[data-plats]").forEach(x => x.innerHTML = platChips()); hush(); $("#genres").showModal(); }
  else if (d.plat) { S.plats = S.plats.includes(d.plat) ? S.plats.filter(x => x !== d.plat) : [...S.plats, d.plat]; if (S.day && !S.day.i) S.day = null; store(); queue = []; $$(`[data-plat="${d.plat}"]`).forEach(x => x.setAttribute("aria-pressed", S.plats.includes(d.plat))); }
  else if (d.clips) { S.clips = d.clips === "1"; store(); clear(); $$("[data-clips]").forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if ("share" in d) share("מאצ׳פוינט: חמישה משחקים בשבילך, כל יום.");
  else if ("sharewin" in d) share(`הערב משחקים ${fight.done.name}. ככה החלטתי:`);
  else if ("sharehand" in d) { const w = S.day.cards.filter(c => c.v === WANT).map(c => Engine.by[c.id].name); share(w.length ? `החמישייה שלי היום במאצ׳פוינט. שמרתי: ${w.join(", ")}.` : "אף משחק מהחמישייה של היום לא עבר אצלי. ומה אצלך?"); }
  else if ("move" in d) { $("#movemsg").textContent = ""; $("#move").showModal(); }
  else if (b.id === "copycode") { const c = encode(); (navigator.clipboard?.writeText(c) || Promise.reject()).then(() => $("#movemsg").textContent = "הקוד הועתק. עכשיו מדביקים אותו במכשיר השני.").catch(() => { $("#code").value = c; $("#code").select(); $("#movemsg").textContent = "אפשר להעתיק את הקוד מהשדה."; }); }
  else if (b.id === "usecode") { const n = decode($("#code").value); $("#movemsg").textContent = n < 0 ? "הקוד לא תקין. כדאי להעתיק אותו שוב." : n ? `נטענו ${n} בחירות.` : "אין בקוד בחירות חדשות."; }
  else if ("g0" in d) { S.genre = 0; S.plats = []; store(); queue = []; draw(); }
  else if (d.genre) { S.genre = +d.genre; clear(); $$("#glist .chip").forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (b.id === "find-open" || "find" in d) { hush(); $("#q").value = ""; find(); $("#search").showModal(); $("#q").focus(); }
  else if (d.all) { S.all = +d.all; S.newShown = 6; keepScroll(drawToday); }
  else if ("morenew" in d) { S.newShown += 12; keepScroll(drawToday); }
  else if ("more" in d) { S.shown += 12; keepScroll(drawRecs); }
  else if (d.rg) { S.recGenre = +d.rg; S.shown = 12; const x = b.parentElement.scrollLeft; keepScroll(drawRecs); $("#recs .scroll").scrollLeft = x; }
  else if (d.list) { S.list = +d.list; keepScroll(drawMine); }
  else if (b.id === "reset") { if (!d.sure) { d.sure = 1; b.textContent = "בטוח? עוד לחיצה מוחקת הכול"; return; } S.p = {}; S.day = null; S.started = false; hist = []; clear(); store(); go("today"); }
});
$("#q").addEventListener("input", find);
for (const d of $$("dialog")) d.addEventListener("close", () => { d.id === "sheet" && (d.innerHTML = ""); if (S.tab === "play" && !(S.view === "list")) draw(); else if (S.tab === "duel") { if (fight) drawDuel(); } else keepScroll(draw); });
// A picture that has no large version falls back to the small one.
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG") { if (i.srcset) i.removeAttribute("srcset"); else if (/1920x1080/.test(i.src)) i.src = i.src.replace("1920x1080", "600x338"); else i.style.visibility = "hidden"; } }, true);
document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); else if (ready && S.tab === "play" && queue[0]) run(cards.get(queue[0].id)?.querySelector(".gal")); });
addEventListener("keydown", e => {
  if (!ready || S.tab !== "play" || S.view === "list" && !S.hand || $("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const act = { ArrowRight: () => decide(WANT), ArrowLeft: () => decide(NO), ArrowDown: () => decide(LATER), ArrowUp: () => cards.get(queue[0]?.id)?.querySelector(".stage").click(), Backspace: undo }[e.key]; if (act) { e.preventDefault(); act(); }
});

async function start() {
  try { const l = JSON.parse(localStorage.getItem(KEY)); if (l) { for (const id in l.p) if (+id && Array.isArray(l.p[id]) && l.p[id][0] !== null) S.p[id] = l.p[id]; S.seen = l.seen || []; S.plats = l.plats || []; S.clips = l.clips ?? true; S.day = l.day || null; } else if (navigator.connection?.saveData) S.clips = false; } catch {}
  const load = async f => { const r = await fetch(f); if (!r.ok) throw r.status; return r.json(); };
  try {
    const meta = await load("data/meta.json"); built = meta.built; $("#today .empty").innerHTML = `<h3>טוען ${(+meta.games).toLocaleString("he-IL")} משחקים…</h3>`;
    const games = await load("data/games.json?v=" + built); for (const g of games) g.fam = new Set(g.pf.map(p => FAMILY[p] || "old"));
    // Something that was "coming soon" when the list was built may be out by now.
    Engine.init(games.filter(g => !(g.soon && g.when === "d" && days(g.date) > 2)));
  } catch { $("#today .page").innerHTML = '<div class="empty"><h3>המשחקים לא נטענו</h3><p>כדאי לבדוק את החיבור ולרענן.</p></div>'; return; }
  fresh = Engine.games.filter(g => g.date && !g.soon); soon = Engine.games.filter(g => g.soon);
  KNOWN = [...new Set([...FIRST.map(id => Engine.by[id]).filter(Boolean), ...[...Engine.games].sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 130)])];
  for (const g of soon) if (said(g.id) === LOVED) S.p[g.id][0] = WANT;     // an unreleased game can only be awaited
  if (location.hash.startsWith("#i=")) { decode(location.hash); history.replaceState(null, "", location.pathname); }
  ready = true; draw();
}
start();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
