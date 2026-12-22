#!/usr/bin/env python3
"""Builds the game catalogue for Matchpoint.

Steam gives PC games with community tags, reviews and screenshots.
RAWG adds the platforms of each game and the games that are not on Steam (PlayStation, Xbox, Nintendo...).
Output: site/data/games.json, news.json, meta.json, and x/0..63.json (more pictures and clips, loaded when a card is shown).   Needs RAWG_API_KEY in the environment.
Only the Python standard library is used.
"""
import concurrent.futures as cf, datetime as dt, json, math, os, re, sys, threading, time, unicodedata, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'site', 'data')
CACHE = os.path.join(ROOT, '.cache', 'rawg.json')
KEY = os.environ.get('RAWG_API_KEY', '')
T0 = NOW = time.time()
DAY = 86400
FRESH = NOW - 120 * DAY                 # "new" means released in the last 120 days
STEAM_MAX, FRESH_MAX, RAWG_MAX = 9000, 450, 5000
RAWG_ID = 1_000_000_000                 # RAWG-only games get ids above this, so they never clash with Steam ids
report = {}


def fetch(url, tries=4, timeout=60):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Matchpoint/1.0'}), timeout=timeout) as r:
                return json.loads(r.read().decode('utf-8', 'replace') or '{}')
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404): return {'error': e.code}
        except Exception:
            pass
        time.sleep(1.5 * (i + 1))
    return {}


# ---------------------------------------------------------------- Steam
DATA = {"include_reviews": True, "include_tag_count": 20, "include_release": True, "include_assets": True, "include_screenshots": True}

def steam(service, body):
    body.update(context={"language": "english", "country_code": "US"}, data_request=DATA)
    return fetch(f'https://api.steampowered.com/{service}/v1?input_json=' + urllib.parse.quote(json.dumps(body))).get('response', {})

TAG = {}

def slim(x):
    a, r, rel = x.get('assets', {}), x.get('reviews', {}).get('summary_filtered', {}), x.get('release', {})
    c = set(x.get('categories', {}).get('supported_player_categoryids', []))
    d = rel.get('steam_release_date') or 0
    return dict(
        id=x['appid'], name=x.get('name', ''), n=r.get('review_count', 0), pct=r.get('percent_positive', 0),
        tags=[(TAG.get(t['tagid'], ''), t['weight']) for t in x.get('tags', [])],
        date=d, first=min([v for v in (d, rel.get('original_release_date'), rel.get('original_steam_release_date')) if v] or [0]),
        show=rel.get('coming_soon_display'), af=a.get('asset_url_format'), cap=a.get('library_capsule'),
        shots=[s['filename'] for s in x.get('screenshots', {}).get('all_ages_screenshots', [])][:6],
        mature=[s['filename'] for s in x.get('screenshots', {}).get('mature_content_screenshots', [])][:4],
        mode=('s' if 2 in c else '') + ('c' if c & {9, 38, 39, 48} else '') + ('p' if c & {1, 20, 36, 47, 49, 37} else ''),
        cd=x.get('content_descriptorids', []), free=bool(x.get('is_free')))

def items(r): return [slim(x) for x in r.get('store_items', []) if x.get('success') == 1 and x.get('visible')]

def steam_all():
    TAG.update({t['tagid']: t['name'].strip() for t in fetch('https://api.steampowered.com/IStoreService/GetTagList/v1?language=english')['response']['tags']})
    page = lambda s: steam('IStoreQueryService/Query', {"query": {"start": s, "count": 1000, "sort": 2, "filters": {"released_only": True, "type_filters": {"include_games": True}}}})
    total = page(0)['metadata']['total_matching_records']
    with cf.ThreadPoolExecutor(6) as ex:
        return list({g['id']: g for r in ex.map(page, range(0, total, 1000)) for g in items(r)}.values())

def steam_soon():
    ids = []
    for f in ('popularwishlist', 'popularcomingsoon'):
        for s in range(0, 250, 50):
            h = fetch(f'https://store.steampowered.com/search/results/?query&start={s}&count=50&filter={f}&category1=998&infinite=1&cc=us&l=english').get('results_html', '')
            ids += [int(i) for i in re.findall(r'data-ds-appid="(\d+)"', h)]
    ids = list(dict.fromkeys(ids)); pos = {a: i for i, a in enumerate(ids)}; found = []
    for i in range(0, len(ids), 50):
        found += items(steam('IStoreBrowseService/GetItems', {"ids": [{"appid": a} for a in ids[i:i + 50]]}))
    return sorted([g for g in found if g['show'] and (g['date'] > NOW or not g['date'])], key=lambda g: pos[g['id']])

NOTGAME = {'Hentai', 'NSFW', 'Utilities', 'Software', 'Animation & Modeling', 'Design & Illustration', 'Game Development', 'Video Production', 'Benchmark', 'Audio Production', 'Photo Editing', 'Web Publishing', 'Education', 'Software Training'}
BADNAME = re.compile(r'playtest|dedicated server|\bdemo\b|soundtrack|\bost\b|artbook|art book|public test|\bSDK\b|wallpaper|prologue|\bbundle\b|season pass|\bDLC\b|starter pack|expansion pass|\bbeta\b|test server|\balpha \d|hitler|nazi\b|netanyahu|putin|trump\b|epstein|\bsex|hentai|cuck|for girls|tentacle|being a dik|\berotic|\bnude', re.I)

KEEP = set(json.load(open(os.path.join(ROOT, 'tools', 'keep.json'))))   # games people may already have rated

def ok(g, shots=4):
    if g['id'] in KEEP and g['cap'] and g['af'] and g['tags']: return True
    t = [a for a, _ in g['tags']]
    return not ({3, 4} & set(g['cd']) or NOTGAME & set(t) or {'Sexual Content', 'Nudity'} & set(t[:9]) and g['n'] < 60000
                or len(g['shots']) < shots and g['n'] < 1500 or not g['cap'] or not g['af'] or len(t) < 5
                or not re.search('[A-Za-z]{2}', g['name']) or BADNAME.search(g['name']))


# ---------------------------------------------------------------- RAWG
_lock, _last, calls = threading.Lock(), [0.0], [0]

def rawg(path, **q):
    with _lock:                         # at most ~8 requests a second
        wait = _last[0] + .12 - time.time()
        if wait > 0: time.sleep(wait)
        _last[0] = time.time(); calls[0] += 1
    return fetch(f'https://api.rawg.io/api/{path}?' + urllib.parse.urlencode(dict(q, key=KEY)))

SHORT = {'PC': 'PC', 'PlayStation 5': 'PS5', 'PlayStation 4': 'PS4', 'PlayStation 3': 'PS3', 'PlayStation 2': 'PS2', 'PlayStation': 'PS1', 'PSP': 'PSP', 'PS Vita': 'PS Vita',
         'Xbox Series S/X': 'Xbox Series', 'Xbox One': 'Xbox One', 'Xbox 360': 'Xbox 360', 'Xbox': 'Xbox', 'Nintendo Switch': 'Switch', 'Nintendo Switch 2': 'Switch 2',
         'Wii U': 'Wii U', 'Wii': 'Wii', 'GameCube': 'GameCube', 'Nintendo 64': 'N64', 'Nintendo 3DS': '3DS', 'Nintendo DS': 'DS', 'Nintendo DSi': 'DS', 'Game Boy Advance': 'GBA',
         'Game Boy Color': 'Game Boy', 'Game Boy': 'Game Boy', 'SNES': 'SNES', 'NES': 'NES', 'iOS': 'iOS', 'Android': 'Android', 'Dreamcast': 'Dreamcast', 'Genesis': 'Mega Drive'}
CONSOLE = {'PS5', 'PS4', 'Xbox Series', 'Xbox One', 'Switch', 'Switch 2'}
MODERN = {'PC', 'PS5', 'PS4', 'Xbox Series', 'Xbox One', 'Switch', 'Switch 2'}
ORDER = list(dict.fromkeys(SHORT.values()))

def rslim(x):
    pf = [SHORT.get(p['platform']['name']) for p in x.get('platforms') or []]
    return dict(rid=x['id'], slug=x['slug'], name=x['name'], released=x.get('released'), tba=x.get('tba'), img=x.get('background_image'), rating=x.get('rating') or 0, rc=x.get('ratings_count') or 0,
                added=x.get('added') or 0, meta=x.get('metacritic'), pf=sorted({p for p in pf if p}, key=ORDER.index), genres=[g['name'] for g in x.get('genres') or []],
                tags=[t['name'] for t in x.get('tags') or [] if t.get('language') == 'eng'], steam=any(s['store']['id'] == 1 for s in x.get('stores') or []),
                shots=[s['image'] for s in x.get('short_screenshots') or [] if s.get('id', -1) != -1][:5])

def rawg_all():
    if os.path.exists(CACHE) and NOW - os.path.getmtime(CACHE) < 20 * 3600:
        L = json.load(open(CACHE)); report['rawg_cached'] = True
        if len(L) > 3000: return L
    if not KEY: sys.exit('RAWG_API_KEY is missing')
    today = dt.date.today(); iso = lambda d: d.isoformat(); jobs = []
    def add(pages, **q): jobs.extend(dict(q, page=p, page_size=40, ordering='-added') for p in range(1, pages + 1))
    for y in range(2010, today.year + 1): add(12, dates=f'{y}-01-01,{y}-12-31')
    for y in range(1995, 2010): add(5, dates=f'{y}-01-01,{y}-12-31')
    add(6, dates='1975-01-01,1994-12-31')
    for parent, pages in ((2, 15), (7, 18), (3, 8)): add(pages, parent_platforms=parent, platforms_count=1)   # exclusives: PlayStation, Nintendo, Xbox
    since, year2 = iso(today - dt.timedelta(120)), iso(today + dt.timedelta(730))
    add(6, dates=f'{since},{iso(today)}'); add(6, dates=f'{iso(today)},{year2}')
    for parent in (2, 3, 7): add(4, dates=f'{since},{iso(today)}', parent_platforms=parent); add(3, dates=f'{iso(today)},{year2}', parent_platforms=parent)
    with cf.ThreadPoolExecutor(8) as ex: res = list(ex.map(lambda q: rawg('games', **q), jobs))
    bad = [r.get('error') for r in res if 'results' not in r]
    L = {x['id']: rslim(x) for r in res for x in r.get('results', [])}
    report.update(rawg_requests=calls[0], rawg_failed_pages=len(bad), rawg_errors=sorted({str(b) for b in bad}), rawg_games=len(L))
    if len(L) < 3000: sys.exit(f'RAWG returned only {len(L)} games ({report})')
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); json.dump(list(L.values()), open(CACHE, 'w'))
    return list(L.values())


# ---------------------------------------------------------------- merging
ROMAN = 'o i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi'.split()

def core(n):
    n = unicodedata.normalize('NFKD', re.sub(r'\([^)]*\)', '', n.lower().replace('&', 'and')))
    n = re.sub(r'\b(ii|iii|iv|v|vi|vii|viii|ix|xi|xii|xiii|xiv|xv|xvi)\b', lambda m: str(ROMAN.index(m[1])), re.sub('[™®©\u0300-\u036f]', '', n))
    n = re.sub(r"\b(remastered|remaster|(the )?(definitive|complete|special|enhanced|legacy|anniversary|ultimate|gold|deluxe|standard|digital|premium) edition|enhanced|game of the year.*|goty.*|director.?s cut|the final cut)\b", '', n)
    return re.sub(r'[^a-z0-9]', '', n) or n

def year(t): return dt.datetime.fromtimestamp(t, dt.timezone.utc).year if t else 0
def ryear(r): return int(r['released'][:4]) if r['released'] else 0
def day(t): return dt.datetime.fromtimestamp(t, dt.timezone.utc).date().isoformat()

def uniq(L, key=lambda g: (core(g['name']), year(g['first']))):
    seen, out = {}, []
    for g in L:
        k, y = key(g)
        if g.get('id') not in KEEP and any(abs(y - z) <= 4 for z in seen.get(k, [])): continue
        seen.setdefault(k, []).append(y); out.append(g)
    return out

def adult(r):
    t = {x.lower() for x in r['tags']}
    return bool(t & {'nsfw', 'hentai', 'erotic', 'porn'} or t & {'sexual content', 'nudity'} and r['added'] < 700)

def tidy(n):
    n = re.sub(r'\s+', ' ', re.sub('[™®©]', '', n)).strip(); n = re.sub(r'^[^\x00-\u024f]+\s*(?=[A-Za-z])', '', n); n = re.sub(r'\s*\((19|20)\d\d\)$', '', n)
    if n.isupper() and len(n) > 9 and ' ' in n and '.' not in n:
        words = n.split(' ')
        n = ' '.join(w.lower() if i and words[i - 1][-1:] != ':' and w in ('OF', 'THE', 'TO', 'IN', 'AND', 'A', 'FOR') else w if re.fullmatch(r'[IVX\d:]+', w) or len(w) <= 3 and w not in ('THE', 'OF', 'BOY', 'DAY', 'MAN', 'WAR', 'SUN') else w.capitalize() for i, w in enumerate(words))
    return n

MUTE = set("Singleplayer|Multiplayer|Controller|Female Protagonist|LGBTQ+|Nudity|Sexual Content|Violent|Gore|Great Soundtrack|Soundtrack|Indie|Early Access|Classic|Modern|Epic|Memes|VR|Free to Play|Remake|Moddable|Level Editor|Mouse only|Mouse Only|Touch-Friendly|Action|Adventure|2D|3D|Dating Sim|Romance|Beautiful|Sequel|Old School|Nostalgia|Short|Linear|Immersive|Science|Gambling|FMV|Faith|Split Screen|Third Person|First-Person|Replay Value|Experimental|Lore-Rich|2.5D|Stylized|Psychological|Music|Character Customization|Logic|Combat|Class-Based|Narrative|Narration|Dynamic Narration|Surreal|Dark|Realistic|Online Co-Op|Mature|Family Friendly|Casual|3D Vision|Masterpiece|Blood|Reboot|Based On A Novel|Movie|TrackIR|Voice Control|Asynchronous Multiplayer|Steam Machine|Hardware|Documentary|Feature Film|Crowdfunded|Kickstarter|Intentionally Awkward Controls|Tutorial|Unforgiving|Well-Written|Vikings|Snow|Mod|Gaming|Ambient|Instrumental Music|Quick-Time Events|Attack on Titan".split('|'))
ALIAS = {'cooperative': 'Co-op', 'online co-op': 'Co-op', 'local co-op': 'Co-op', 'co-op campaign': 'Co-op', 'science fiction': 'Sci-fi', 'football': 'Football (Soccer)', 'soccer': 'Football (Soccer)', 'turn-based': 'Turn-Based Combat',
         'roguelike': 'Roguelike', 'rogue-like': 'Roguelike', 'rogue-lite': 'Roguelite', 'role-playing': 'RPG', 'massively multiplayer': 'MMORPG', 'card': 'Card Game', 'board games': 'Board Game', 'souls-like': 'Souls-like', 'soulslike': 'Souls-like', 'zombie': 'Zombies', 'survival horror': 'Survival Horror'}

def steam_row(g, pf):
    t = sorted([x for x in g['tags'] if x[0] and x[0] not in MUTE], key=lambda x: -x[1])[:11] or [('Indie', 1)]
    base = f"steam/apps/{g['id']}/"
    cut = lambda f: f.split('?')[0].replace(base, '', 1)
    r = dict(id=g['id'], name=tidy(g['name']), year=year(g['first'] or g['date'] or NOW), pct=g['pct'], n=g['n'], mode=g['mode'], pf=pf, tags={k: round((w / t[0][1]) ** .6, 2) for k, w in t},
             cover=cut(g['af'].replace('${FILENAME}', g['cap'])), shots=[cut(s) for s in g['shots'][:4]])
    if g['free']: r['free'] = 1
    if g['show'] and (g['date'] > NOW or not g['date']):
        r.update(soon=1, when={'date_full': 'd', 'date_month': 'm', 'date_quarter': 'q', 'date_year': 'y'}.get(g['show'], '') if g['date'] else ''); r.pop('pct'); r.pop('n')
        if g['date']: r['date'] = day(g['date'])
    elif g['date'] >= FRESH: r['date'] = day(g['date'])
    return r

def rawg_row(g, extra, known):
    e = extra.get(g['slug'], {}); tags = {}
    for x in e.get('tags', []): tags[x] = round(1 - .04 * len(tags), 2)
    for x in g['genres']:
        k = ALIAS.get(x.lower(), x)
        if k not in MUTE and k in known: tags.setdefault(k, .9)
    if {'Action', 'Adventure'} <= set(g['genres']): tags.setdefault('Action-Adventure', .6)
    for x in g['tags']:
        k = ALIAS.get(x.lower()) or known.get(x.lower())
        if k and k not in MUTE and len(tags) < 11: tags.setdefault(k, .75)
    low = {x.lower() for x in g['tags']}
    cut = lambda u: u.split('/media/')[-1]
    r = dict(id=RAWG_ID + g['rid'], slug=g['slug'], name=e.get('name') or tidy(g['name']), year=ryear(g), pct=max(30, min(99, round(50 + (g['rating'] - 2.5) * 20))) if g['rc'] >= 5 else 72, n=g['added'] * 35,
             mode=('s' if 'singleplayer' in low else '') + ('c' if low & {'co-op', 'cooperative', 'online co-op', 'local co-op'} else '') + ('p' if low & {'multiplayer', 'pvp', 'online pvp', 'online multiplayer'} else ''),
             pf=e.get('pf') or g['pf'], tags=tags or {'Action-Adventure': .6}, cover=cut(g['img']), shots=[cut(s) for s in (g['shots'] or [g['img']])[:4]])
    if g['rc'] >= 5: r['rate'] = round(g['rating'], 1)
    if g['meta']: r['meta'] = g['meta']
    if e.get('he'): r['he'] = e['he']
    if 'free to play' in low: r['free'] = 1
    today = dt.date.today().isoformat()
    if not g['released'] or g['released'] > today:
        r.update(soon=1, when='' if not g['released'] else 'y' if g['tba'] or g['released'].endswith('12-31') else 'd'); r.pop('n'); r.pop('pct')
        if g['released']: r['date'] = g['released']
        else: r['year'] = dt.date.today().year
    elif g['released'] >= day(FRESH): r['date'] = g['released']
    return r

def steam_news(ids):
    noise = re.compile(r'survey|maintenance|banned|twitch|steam awards|vote for|nominat|\bsale\b|% off|playtest|merch|giveaway|bundle', re.I)
    def one(a):
        for n in fetch(f'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid={a}&count=4&maxlength=1', 2, 20).get('appnews', {}).get('newsitems', []):
            if n['feedname'] == 'steam_community_announcements' and n['date'] > NOW - 12 * DAY and sum(c < '\u0250' for c in n['title']) > .9 * len(n['title']) and not noise.search(n['title']):
                return dict(id=a, title=n['title'].strip()[:110], date=day(n['date']), gid=str(n['gid']))
    with cf.ThreadPoolExecutor(14) as ex: return sorted([x for x in ex.map(one, ids) if x], key=lambda x: x['date'], reverse=True)

CINEMATIC = re.compile(r'teaser|cinematic|animated|announce|accolade|story|live.?action|reveal|music|soundtrack|review|dev(eloper)? diary|launch', re.I)

def steam_extra(ids):
    """Clips (6-8 silent seconds that Steam cuts from each trailer) and today's price in shekels."""
    def part(L):
        body = {"ids": [{"appid": a} for a in L], "context": {"language": "english", "country_code": "IL"}, "data_request": {"include_trailers": True}}
        return fetch('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + urllib.parse.quote(json.dumps(body))).get('response', {}).get('store_items', [])
    out = {}
    with cf.ThreadPoolExecutor(6) as ex: res = [x for L in ex.map(part, [ids[i:i + 50] for i in range(0, len(ids), 50)]) for x in L]
    for x in res:
        T = x.get('trailers', {}); T = [t for t in T.get('highlights', []) + T.get('other_trailers', []) if t.get('all_ages', True) or x['appid'] in KEEP]
        rank = lambda t: 0 if re.search(r'game ?play|in-?game', t.get('trailer_name', ''), re.I) else 1 if t.get('trailer_category') == 1 else 3 if CINEMATIC.search(t.get('trailer_name', '')) else 2
        clips = [m['filename'].removesuffix('/microtrailer.mp4') for t in sorted(T, key=rank) for m in t.get('microtrailer', []) if m['filename'].endswith('/microtrailer.mp4')]
        e = dict(clips=clips[:2]); b = x.get('best_purchase_option') or {}
        if b.get('final_price_in_cents') and '\u20aa' in b.get('formatted_final_price', ''):
            e['pr'] = round(int(b['final_price_in_cents']) / 100, 2)
            if b.get('discount_pct'):
                e['off'] = b['discount_pct']; end = [d.get('discount_end_date') for d in b.get('active_discounts', []) if d.get('discount_end_date')]
                if end: e['till'] = day(min(end))
        out[x['appid']] = e
    return out

def dump(name, rows): open(os.path.join(OUT, name), 'w').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')


def main():
    os.makedirs(OUT, exist_ok=True)
    A = steam_all(); report['steam_total'] = len(A); print('steam', len(A), round(time.time() - T0), 's')
    if len(A) < 50000: sys.exit('Steam returned too few games')
    good = [g for g in A if ok(g)]
    big = sorted([g for g in good if g['date'] < FRESH and (g['id'] in KEEP or g['pct'] >= 74 or g['n'] >= 40000 and g['pct'] >= 40)], key=lambda g: (g['id'] not in KEEP, -g['n']))
    big = uniq(big)[:STEAM_MAX]
    new = sorted([g for g in good if g['date'] >= FRESH and (g['n'] >= 5000 and g['pct'] >= 45 or g['pct'] >= 65 and (g['n'] >= 200 or g['date'] > NOW - 14 * DAY and g['n'] >= 20))], key=lambda g: -g['n'])
    new = uniq(new); late = [g for g in new[FRESH_MAX - 120:] if g['date'] > NOW - 21 * DAY][:120]; new = new[:FRESH_MAX - 120] + late
    have = {(core(g['name'])) for g in big + new}
    soon = [g for g in uniq(steam_soon()) if ok(g, 3)]
    dated = [g for g in soon if g['date'] and g['show'] == 'date_full' and g['date'] < NOW + 240 * DAY][:90]; soon = dated + [g for g in soon if g not in dated][:50]
    S = {g['id']: g for g in big + new + soon}; print('steam picked', len(big), len(new), len(soon), round(time.time() - T0), 's')

    R = rawg_all(); print('rawg', len(R), 'requests', calls[0], round(time.time() - T0), 's')
    by = {}
    for r in R: by.setdefault(core(r['name']), []).append(r)
    used, rows, he = set(), [], json.load(open(os.path.join(ROOT, 'tools', 'he.json')))
    for g in S.values():
        y, pf = year(g['first'] or g['date']), {'PC'}; first = y or 9999; match = []
        for r in by.get(core(g['name']), []):
            ry = ryear(r)
            if not y or not ry or ry >= y - 4 or (r['steam'] and len(by[core(g['name'])]) == 1): used.add(r['rid']); match.append(r); pf |= set(r['pf']); first = min(first, ry or first)
        if len(g['shots']) < 4:            # Steam hides the pictures of some violent games: take RAWG's, or Steam's when nothing in them is sexual
            other = max((r['shots'] for r in match), key=len, default=[])
            if len(other) >= 3: g['shots'] = g['shots'] + ['r:' + s.split('/media/')[-1] for s in other]
            elif not {1, 3, 4} & set(g['cd']): g['shots'] = g['shots'] + g['mature']
            if not g['shots']: continue
        row = steam_row(g, sorted(pf, key=ORDER.index))
        if first < row['year'] and first > 1970: row['year'] = first
        if str(g['id']) in he: row['he'] = he[str(g['id'])]
        rows.append(row)
    def close(r):
        a, y = core(r['name']), ryear(r)
        return len(a) > 6 and any(abs(z - y) <= 1 and (k.startswith(a) or len(k) > 6 and a.startswith(k)) for k, z in picked)
    picked = [(core(g['name']), year(g['first'])) for g in S.values() if g['n'] > 1500]
    bases = {(core(g['name']), year(g['first'])) for g in S.values()} | {(core(r['name']), ryear(r)) for r in R if r['added'] > 40}
    def addon(r):                          # "Ghost of Yotei: Echoes of ..." is an expansion of a recent game
        head = re.split(r':| [-–—] ', r['name'])[0]
        return head != r['name'] and any((core(head), ryear(r) - d) in bases for d in range(4)) or bool(re.search(r'\brtx\b', r['name'], re.I))
    steam_names = {}
    for g in A:
        if g['n'] >= 10: steam_names.setdefault(core(g['name']), []).append(year(g['first']))
    extra = json.load(open(os.path.join(ROOT, 'tools', 'extra.json'))); known = {t.lower(): t for t in TAG.values()}; known.update({t: t for t in TAG.values()})
    today, only = dt.date.today().isoformat(), []
    for r in sorted(R, key=lambda r: -r['added']):
        if extra.get(r['slug'], {}).get('released'): r['released'] = extra[r['slug']]['released']
        coming, recent = not r['released'] or r['released'] > today, bool(r['released']) and r['released'] >= day(FRESH)
        curated = r['slug'] in extra
        if r['rid'] in used or not r['img'] or not r['pf'] or BADNAME.search(r['name']) or adult(r): continue
        if not re.search('[A-Za-z]{2}|^\\d+$', r['name']) or extra.get(r['slug'], {}).get('skip'): continue
        if not curated:
            if len(r['shots']) < (1 if r['added'] >= 20 and coming or r['added'] >= 300 else 3): continue
            if (coming or recent) and addon(r): continue
            if r['steam'] and not coming and (r['added'] < 1500 or close(r)): continue
            if r['added'] < (40 if not r['released'] else 6 if coming else 25 if recent and not CONSOLE & set(r['pf']) else 2 if recent else 25): continue
            if (coming or recent) and not MODERN & set(r['pf']) or not r['released'] and not {'PS5', 'Xbox Series', 'Switch', 'PC'} & set(r['pf']): continue
            if r['rc'] >= 10 and r['rating'] < 2.7: continue
            if any(abs(z - ryear(r)) <= 3 for z in steam_names.get(core(r['name']), [])) and r['added'] < 400: continue
        only.append(r)
    only = uniq(only, key=lambda r: (core(r['name']), ryear(r)))
    coming = [r for r in only if not r['released'] or r['released'] > today][:120]; past = [r for r in only if r['released'] and r['released'] <= today][:RAWG_MAX]
    rows += [rawg_row(r, extra, known) for r in past + coming]
    print('rawg only', len(past), 'coming', len(coming), round(time.time() - T0), 's')

    ex, shards = steam_extra(list(S)), [{} for _ in range(64)]
    for r in rows:
        e = ex.get(r['id'], {}); more = {'s': r['shots'][1:]}
        if e.get('clips'): more['c'] = e['clips']; r['clip'] = 1
        for k in ('pr', 'off', 'till'):
            if k in e and not r.get('free'): r[k] = e[k]
        shards[r['id'] % 64][r['id']] = more; r['shots'] = r['shots'][:1]
    os.makedirs(os.path.join(OUT, 'x'), exist_ok=True)
    for i, sh in enumerate(shards): json.dump(sh, open(os.path.join(OUT, 'x', f'{i}.json'), 'w'), separators=(',', ':'))
    report.update(clips=sum('clip' in r for r in rows), priced=sum('pr' in r for r in rows), on_sale=sum('off' in r for r in rows)); print('clips and prices', report['clips'], report['priced'], report['on_sale'], round(time.time() - T0), 's')

    news = steam_news([g['id'] for g in big[:2500] + new])
    count = {}
    for r in rows:
        for p in r['pf']: count[p] = count.get(p, 0) + 1
    report.update(built=dt.datetime.now(dt.timezone.utc).isoformat(timespec='minutes'), games=len(rows), steam_games=len(S), rawg_only=len(past), new=sum('date' in r and 'soon' not in r for r in rows), soon=sum('soon' in r for r in rows), news=len(news), platforms=count)
    if len(rows) < 6000 or report['new'] < 100: sys.exit(f'Too few games, keeping the previous version online: {report}')
    dump('games.json', rows); dump('news.json', news); json.dump(report, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
    print(json.dumps(report, indent=1)); print('done', round(time.time() - T0), 's')


if __name__ == '__main__': main()
