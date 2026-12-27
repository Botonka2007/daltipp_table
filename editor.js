const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CARD_ACCENTS = ['#FF4F7B', '#2EC4FF', '#12D6A0', '#FFD43B', '#9B5DE5', '#FF7F2A'];

const BANNED_TITLE_KEYWORDS = [
  'remix', 'rmx', 'bootleg', 'mashup', 'rework', 'vip', 'edit',
  'karaoke', 'instrumental', 'tribute', 'cover', 'lullaby',
  'sped up', 'slowed', 'nightcore', '8-bit', 'acappella', 'a cappella',
];

const DEFAULT_DECKS = [
  {
    id: 'all',
    name: 'Mindent bele',
    minYear: 1950,
    maxYear: 2026,
    emoji: '🌍',
    color: '#2EC4FF',
    desc: 'Világslágerek 1950-től napjainkig minden műfajból.',
    targetCount: 240,
    queries: [
      ['Elvis Presley', 1950], ['Chuck Berry', 1950], ['Frank Sinatra', 1950], ['Buddy Holly', 1950], ['Ray Charles', 1950],
      ['The Beatles', 1960], ['The Rolling Stones', 1960], ['Bob Dylan', 1960], ['The Beach Boys', 1960], ['Aretha Franklin', 1960],
      ['ABBA', 1970], ['Queen', 1970], ['Bee Gees', 1970], ['Boney M', 1970], ['Fleetwood Mac', 1970], ['Eagles', 1970], ['Pink Floyd', 1970], ['Bob Marley', 1970], ['Stevie Wonder', 1970], ['Elton John', 1970],
      ['Michael Jackson', 1980], ['Madonna', 1980], ['Whitney Houston', 1980], ['Prince', 1980], ['David Bowie', 1980], ['Cyndi Lauper', 1980], ['George Michael', 1980], ['Bon Jovi', 1980], ['Depeche Mode', 1980], ['a-ha', 1980], ['Modern Talking', 1980], ['Toto', 1980], ['Phil Collins', 1980],
      ['Guns N Roses', 1990], ['Nirvana', 1990], ['Oasis', 1990], ['Spice Girls', 1990], ['Backstreet Boys', 1990], ['Britney Spears', 1990], ['Red Hot Chili Peppers', 1990], ['Eminem', 1990],
      ['Rihanna', 2000], ['Beyonce', 2000], ['Coldplay', 2000], ['Daft Punk', 2000], ['Shakira', 2000], ['Maroon 5', 2000], ['Katy Perry', 2000], ['Justin Timberlake', 2000], ['Alicia Keys', 2000], ['Usher', 2000], ['Linkin Park', 2000],
      ['Lady Gaga', 2010], ['Adele', 2010], ['Ed Sheeran', 2010], ['Bruno Mars', 2010], ['Taylor Swift', 2010], ['The Weeknd', 2010], ['Dua Lipa', 2010],
      ['Billie Eilish', 2020], ['Harry Styles', 2020], ['Miley Cyrus', 2020], ['Olivia Rodrigo', 2020], ['Sabrina Carpenter', 2020], ['Chappell Roan', 2020], ['SZA', 2020],
    ],
  },
  {
    id: 'hungarian',
    name: 'Csak Magyar',
    minYear: 1950,
    maxYear: 2026,
    emoji: '🇭🇺',
    color: '#FF4F7B',
    desc: 'Hazai legendák, retro slágerek és modern magyar kedvencek.',
    targetCount: 240,
    queries: [
      ['Karády Katalin', 1950], ['Honthy Hanna', 1950], ['Kazal László', 1950],
      ['Illés', 1960], ['Omega', 1960], ['Szécsi Pál', 1960], ['Koncz Zsuzsa', 1960], ['Kovács Kati', 1960],
      ['LGT Locomotiv GT', 1970], ['Piramis', 1970], ['Máté Péter', 1970], ['Cserháti Zsuzsa', 1970], ['Neoton Familia', 1970], ['Demjén Ferenc', 1970],
      ['Edda Művek', 1980], ['Hungária', 1980], ['Dolly Roll', 1980], ['R-GO', 1980], ['Első Emelet', 1980], ['Bikini', 1980],
      ['Republic', 1990], ['Kispál és a Borz', 1990], ['Quimby', 1990], ['Tankcsapda', 1990], ['Ákos', 1990], ['Zorán', 1990], ['Péterfy Bori', 1990], ['Animal Cannibals', 1990],
      ['Caramel', 2000], ['Magna Cum Laude', 2000], ['Rúzsa Magdi', 2000], ['Kowalsky meg a Vega', 2000], ['Presser Gábor', 2000],
      ['Halott Pénz', 2010], ['Wellhello', 2010], ['Punnany Massif', 2010], ['Irie Maffia', 2010], ['Margaret Island', 2010], ['Majka', 2010], ['Follow The Flow', 2010], ['Honeybeast', 2010],
      ['Blahalouisiana', 2020], ['Carson Coma', 2020], ['Krúbi', 2020], ['Beton.Hofi', 2020], ['Azahriah', 2020], ['DESH', 2020], ['Valmar', 2020], ['T. Danny', 2020], ['Dzsúdló', 2020], ['Pogány Induló', 2020],
    ],
  },
  {
    id: 'electronic',
    name: 'Csak Elektronikus',
    minYear: 1970,
    maxYear: 2026,
    emoji: '🎧',
    color: '#9B5DE5',
    desc: 'Szinti-pop, eurodance, house, techno, EDM és drum & bass.',
    targetCount: 240,
    queries: [
      ['Kraftwerk', 1970], ['Jean-Michel Jarre', 1970], ['Giorgio Moroder', 1970], ['Tangerine Dream', 1970],
      ['New Order', 1980], ['Depeche Mode', 1980], ['Pet Shop Boys', 1980], ['Soft Cell', 1980], ['Yazoo', 1980],
      ['The Prodigy', 1990], ['The Chemical Brothers', 1990], ['Fatboy Slim', 1990], ['Moby', 1990], ['Faithless', 1990], ['Darude', 1990], ['Eiffel 65', 1990], ['Gigi D Agostino', 1990], ['Scooter', 1990],
      ['Daft Punk', 2000], ['Tiesto', 2000], ['Armin van Buuren', 2000], ['David Guetta', 2000], ['Deadmau5', 2000], ['Pendulum', 2000],
      ['Calvin Harris', 2010], ['Avicii', 2010], ['Swedish House Mafia', 2010], ['Skrillex', 2010], ['Martin Garrix', 2010], ['Kygo', 2010], ['Alan Walker', 2010], ['Zedd', 2010], ['Disclosure', 2010], ['Flume', 2010], ['Robin Schulz', 2010], ['Lost Frequencies', 2010], ['Rudimental', 2010], ['DJ Snake', 2010],
      ['Fred again', 2020], ['Peggy Gou', 2020], ['Fisher', 2020], ['Purple Disco Machine', 2020],
    ],
  },
  {
    id: 'rockpop',
    name: 'Rock & Pop Klasszikusok',
    minYear: 1950,
    maxYear: 2026,
    emoji: '🎸',
    color: '#FFD43B',
    desc: 'Időtlen gitárriffek, stadionhimnuszok és popikonok.',
    targetCount: 240,
    queries: [
      ['Elvis Presley', 1950], ['Chuck Berry', 1950], ['Little Richard', 1950], ['Buddy Holly', 1950],
      ['The Rolling Stones', 1960], ['The Beatles', 1960], ['The Who', 1960], ['Jimi Hendrix', 1960], ['The Doors', 1960],
      ['Led Zeppelin', 1970], ['AC DC', 1970], ['Queen', 1970], ['Pink Floyd', 1970], ['Black Sabbath', 1970], ['Deep Purple', 1970], ['Aerosmith', 1970], ['ABBA', 1970], ['Fleetwood Mac', 1970], ['Elton John', 1970], ['Blondie', 1970],
      ['Journey', 1980], ['Toto', 1980], ['Dire Straits', 1980], ['U2', 1980], ['The Police', 1980], ['Bruce Springsteen', 1980], ['Bryan Adams', 1980], ['Bon Jovi', 1980], ['Scorpions', 1980], ['Van Halen', 1980], ['Michael Jackson', 1980], ['Madonna', 1980], ['Whitney Houston', 1980], ['Phil Collins', 1980],
      ['Metallica', 1990], ['Guns N Roses', 1990], ['R.E.M.', 1990], ['Radiohead', 1990], ['Pearl Jam', 1990], ['Foo Fighters', 1990], ['Green Day', 1990],
      ['The Killers', 2000], ['Arctic Monkeys', 2000], ['Muse', 2000], ['Coldplay', 2000],
      ['Imagine Dragons', 2010], ['Twenty One Pilots', 2010], ['The Black Keys', 2010],
      ['Måneskin', 2020], ['Olivia Rodrigo', 2020], ['Greta Van Fleet', 2020],
    ],
  },
  {
    id: 'modern2000',
    name: '2000-től napjainkig',
    minYear: 2000,
    maxYear: 2026,
    emoji: '✨',
    color: '#12D6A0',
    desc: 'Az ezredforduló legnagyobb slágereitől a legfrissebb kedvencekig.',
    targetCount: 240,
    queries: [
      ['Eminem', 2000], ['Britney Spears', 2000], ['Nelly Furtado', 2000], ['Justin Timberlake', 2000], ['Rihanna', 2000], ['Beyonce', 2000], ['Coldplay', 2000], ['Maroon 5', 2000], ['Black Eyed Peas', 2000], ['Amy Winehouse', 2000], ['Alicia Keys', 2000], ['Usher', 2000], ['Sean Paul', 2000], ['OneRepublic', 2000],
      ['Katy Perry', 2010], ['Lady Gaga', 2010], ['Adele', 2010], ['Pitbull', 2010], ['Bruno Mars', 2010], ['Taylor Swift', 2010], ['One Direction', 2010], ['Ed Sheeran', 2010], ['Sam Smith', 2010], ['Sia', 2010], ['Shawn Mendes', 2010], ['Ariana Grande', 2010], ['The Weeknd', 2010], ['Post Malone', 2010], ['Drake', 2010], ['Kendrick Lamar', 2010], ['Hozier', 2010],
      ['Dua Lipa', 2020], ['Billie Eilish', 2020], ['Doja Cat', 2020], ['Harry Styles', 2020], ['Olivia Rodrigo', 2020], ['Miley Cyrus', 2020], ['Sabrina Carpenter', 2020], ['Benson Boone', 2020], ['Teddy Swims', 2020],
    ],
  },
];

const FETCH_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json,text/plain,*/*',
  'Accept-Language': 'hu-HU,hu;q=0.9,en-US;q=0.8,en;q=0.7',
};

function safeFilename(text, maxLen = 40) {
  return (String(text || '').replace(/[^\w\s-]/g, '').replace(/[\s-]+/g, '_').replace(/^_+|_+$/g, '') || 'track').slice(0, maxLen);
}

function sanitizeDeckId(id) {
  return String(id || '').toLowerCase().trim().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
}

function isBannedTitle(title) {
  const low = String(title || '').toLowerCase();
  return BANNED_TITLE_KEYWORDS.some((kw) => low.includes(kw));
}

function isValidArtist(expected, actual) {
  const exp = String(expected || '').toLowerCase().trim();
  const act = String(actual || '').toLowerCase().trim();
  if (!exp) return true;
  if (exp === act) return true;
  const words = exp.split(/[\s,&.-]+/).filter((w) => w.length > 1);
  if (words.length === 0) return act.includes(exp);
  return words.every((w) => act.includes(w));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url, timeoutMs = 12000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: FETCH_HEADERS, signal: ac.signal });
    if (res.status === 429 || res.status === 403 || res.status === 503) {
      return { _rateLimited: true, status: res.status };
    }
    if (!res.ok) return { _error: `HTTP ${res.status}` };
    return await res.json();
  } catch (err) {
    return { _error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function searchItunes(query, limit = 25, byArtist = false) {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    limit: String(limit),
    country: 'HU',
  });
  if (byArtist) params.set('attribute', 'artistTerm');
  const data = await fetchJson(`https://itunes.apple.com/search?${params.toString()}`);
  if (data._rateLimited) return { rateLimited: true, results: [] };
  const results = (data.results || [])
    .filter((it) => it.previewUrl && it.releaseDate && it.trackName && it.artistName)
    .map((it) => ({
      trackId: String(it.trackId || ''),
      trackName: String(it.trackName).trim(),
      artistName: String(it.artistName).trim(),
      releaseDate: String(it.releaseDate),
      year: parseInt(String(it.releaseDate).slice(0, 4), 10) || 0,
      previewUrl: it.previewUrl,
      ext: 'm4a',
      source: 'itunes',
    }));
  return { rateLimited: false, results };
}

async function searchDeezer(query, limit = 20) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const data = await fetchJson(`https://api.deezer.com/search?${params.toString()}`);
  const results = [];
  for (const item of data.data || []) {
    const preview = item.preview;
    const title = String(item.title || '').trim();
    const artist = String(item.artist?.name || '').trim();
    const albumId = item.album?.id;
    if (!(preview && title && artist && albumId)) continue;
    const alb = await fetchJson(`https://api.deezer.com/album/${albumId}`);
    const rel = String(alb.release_date || '');
    const year = rel.length >= 4 ? parseInt(rel.slice(0, 4), 10) : 0;
    if (!year) continue;
    results.push({
      trackId: `dz-${item.id}`,
      trackName: title,
      artistName: artist,
      releaseDate: rel,
      year,
      previewUrl: preview,
      ext: 'mp3',
      source: 'deezer',
    });
    await sleep(120);
  }
  return results;
}

async function downloadAudioFile(url, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 10000) return true;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20000);
  try {
    const res = await fetch(url, { headers: FETCH_HEADERS, signal: ac.signal });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) return false;
    fs.writeFileSync(destPath, buf);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error('Túl nagy kérés'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Érvénytelen JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJsonRes(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function createEditorModule({ rootDir, musicDir, catalogPath, getExpectedGmCode, getDecks, setDecks, getCatalog, saveCatalog, resolveLocalAudioPath, sendFileWithRange, mimeTypes }) {
  const decksPath = path.join(musicDir, 'decks.json');
  const tokens = new Map(); // token -> expiresAt
  const jobs = new Map(); // deckId -> job state

  function ensureDecksFile() {
    if (!fs.existsSync(musicDir)) fs.mkdirSync(musicDir, { recursive: true });
    if (fs.existsSync(decksPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(decksPath, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDecks(parsed.map(normalizeDeck));
          return;
        }
      } catch (err) {
        console.error('[Editor] decks.json olvasási hiba:', err.message);
      }
    }
    const defaults = DEFAULT_DECKS.map(normalizeDeck);
    fs.writeFileSync(decksPath, JSON.stringify(defaults, null, 2), 'utf8');
    setDecks(defaults);
  }

  function normalizeDeck(d) {
    const minYear = Math.max(1000, Math.min(2100, parseInt(d.minYear, 10) || 1950));
    const maxYear = Math.max(minYear, Math.min(2100, parseInt(d.maxYear, 10) || 2026));
    const queries = Array.isArray(d.queries)
      ? d.queries
          .map((q) => {
            if (Array.isArray(q)) return [String(q[0] || '').trim(), Math.max(1000, Math.min(2100, parseInt(q[1], 10) || Math.floor(minYear / 10) * 10))];
            if (q && typeof q === 'object') return [String(q.artist || '').trim(), Math.max(1000, Math.min(2100, parseInt(q.decade, 10) || Math.floor(minYear / 10) * 10))];
            return null;
          })
          .filter((q) => q && q[0])
      : [];
    return {
      id: sanitizeDeckId(d.id) || `deck_${Date.now()}`,
      name: String(d.name || 'Új pakli').trim().slice(0, 48),
      years: `${minYear}–${maxYear}`,
      minYear,
      maxYear,
      emoji: String(d.emoji || '🎵').trim().slice(0, 8),
      color: /^#[0-9a-fA-F]{6}$/.test(d.color || '') ? d.color.toUpperCase() : '#2EC4FF',
      desc: String(d.desc || '').trim().slice(0, 140),
      targetCount: Math.max(1, Math.min(1000, parseInt(d.targetCount, 10) || 240)),
      queries,
    };
  }

  function saveDecks() {
    if (!fs.existsSync(musicDir)) fs.mkdirSync(musicDir, { recursive: true });
    fs.writeFileSync(decksPath, JSON.stringify(getDecks(), null, 2), 'utf8');
  }

  function getDeckStats(deck) {
    const tracks = Array.isArray(getCatalog()[deck.id]) ? getCatalog()[deck.id] : [];
    const decadeCounts = {};
    let totalBytes = 0;
    for (const t of tracks) {
      const dec = Math.floor((Number(t.year) || 1950) / 10) * 10;
      decadeCounts[dec] = (decadeCounts[dec] || 0) + 1;
      const lp = resolveLocalAudioPath(t.previewUrl);
      if (lp) {
        try { totalBytes += fs.statSync(lp).size; } catch {}
      }
    }
    const job = jobs.get(deck.id) || null;
    return {
      ...deck,
      trackCount: tracks.length,
      totalBytes,
      decadeCounts,
      job: job ? { status: job.status, added: job.added, current: job.current, target: job.target, currentArtist: job.currentArtist, log: job.log.slice(-20) } : null,
    };
  }

  function extractToken(req, reqUrl) {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
    if (req.headers['x-editor-token']) return String(req.headers['x-editor-token']).trim();
    if (reqUrl.searchParams.get('token')) return reqUrl.searchParams.get('token').trim();
    return '';
  }

  function isValidToken(token) {
    if (!token) return false;
    const exp = tokens.get(token);
    if (!exp) return false;
    if (Date.now() > exp) {
      tokens.delete(token);
      return false;
    }
    return true;
  }

  function pushLog(job, line) {
    const ts = new Date().toLocaleTimeString('hu-HU', { hour12: false });
    job.log.push(`[${ts}] ${line}`);
    if (job.log.length > 60) job.log.shift();
  }

  async function runDownloadJob(deckId) {
    const job = jobs.get(deckId);
    const deck = getDecks().find((d) => d.id === deckId);
    if (!job || !deck) return;

    const catalog = getCatalog();
    if (!Array.isArray(catalog[deckId])) catalog[deckId] = [];
    const tracks = catalog[deckId];
    const deckDir = path.join(musicDir, deckId);
    fs.mkdirSync(deckDir, { recursive: true });

    const seenKeys = new Set(tracks.map((t) => `${String(t.artist).toLowerCase().trim()}__${String(t.title).toLowerCase().trim()}`));
    const artistCounts = {};
    const decadeCounts = {};
    for (const t of tracks) {
      const ak = String(t.artist).toLowerCase().trim();
      artistCounts[ak] = (artistCounts[ak] || 0) + 1;
      const dec = Math.floor((Number(t.year) || 1950) / 10) * 10;
      decadeCounts[dec] = (decadeCounts[dec] || 0) + 1;
    }

    const byDecade = {};
    for (const [artist, dec] of deck.queries || []) {
      const d = Number(dec);
      if (!byDecade[d]) byDecade[d] = [];
      byDecade[d].push(artist);
    }
    const decades = Object.keys(byDecade).map(Number).sort((a, b) => a - b);
    if (decades.length === 0) {
      job.status = 'done';
      pushLog(job, 'Nincs megadott előadó ebben a pakliban!');
      return;
    }

    const targetPerDeck = deck.targetCount || 240;
    const targetPerDecade = Math.ceil(targetPerDeck / decades.length);
    job.target = targetPerDeck;
    job.current = tracks.length;

    const queues = {};
    let maxLen = 0;
    for (const dec of decades) {
      const arr = [...byDecade[dec]].sort(() => Math.random() - 0.5);
      const quota = Math.ceil(targetPerDecade / Math.max(1, arr.length));
      queues[dec] = arr.map((a) => ({ artist: a, dec, maxForArtist: quota }));
      if (queues[dec].length > maxLen) maxLen = queues[dec].length;
    }

    const plan = [];
    for (let i = 0; i < maxLen; i++) {
      for (const dec of decades) {
        if (i < queues[dec].length) plan.push(queues[dec][i]);
      }
    }

    pushLog(job, `Letöltés indult: ${deck.name} (${tracks.length}/${targetPerDeck} dal, ${plan.length} előadó).`);

    try {
      for (const step of plan) {
        if (job.cancel) {
          pushLog(job, 'Megszakítva a felhasználó által — minden letöltött dal mentve.');
          break;
        }
        if (tracks.length >= targetPerDeck) break;
        if ((decadeCounts[step.dec] || 0) >= targetPerDecade) continue;

        job.currentArtist = `${step.artist} (${step.dec}-es)`;
        pushLog(job, `Keresés: ${step.artist} [${step.dec}s, max ${step.maxForArtist} dal]...`);

        let res = await searchItunes(step.artist, 40, true);
        let items = res.results;
        if (res.rateLimited || items.length === 0) {
          pushLog(job, `  ↳ iTunes üres/korlátozott, átváltás Deezer API-ra...`);
          items = await searchDeezer(step.artist, 25);
        }

        let addedHere = 0;
        for (const item of items) {
          if (job.cancel || tracks.length >= targetPerDeck) break;
          if ((decadeCounts[step.dec] || 0) >= targetPerDecade) break;
          if (isBannedTitle(item.trackName)) continue;
          if (!isValidArtist(step.artist, item.artistName)) continue;
          if (item.year < deck.minYear || item.year > deck.maxYear) continue;
          const songDec = Math.floor(item.year / 10) * 10;
          if (songDec !== step.dec) continue;

          const key = `${item.artistName.toLowerCase().trim()}__${item.trackName.toLowerCase().trim()}`;
          if (seenKeys.has(key)) continue;
          const ak = item.artistName.toLowerCase().trim();
          if ((artistCounts[ak] || 0) >= step.maxForArtist) continue;

          const idx = tracks.length + 1;
          const fname = `${String(idx).padStart(3, '0')}_${item.year}_${safeFilename(item.artistName, 22)}_${safeFilename(item.trackName, 28)}.${item.ext}`;
          const dest = path.join(deckDir, fname);

          if (await downloadAudioFile(item.previewUrl, dest)) {
            seenKeys.add(key);
            artistCounts[ak] = (artistCounts[ak] || 0) + 1;
            decadeCounts[songDec] = (decadeCounts[songDec] || 0) + 1;
            tracks.push({
              id: item.trackId || `${deckId}-${idx}-${Date.now()}`,
              title: item.trackName,
              artist: item.artistName,
              year: item.year,
              previewUrl: `music/${deckId}/${fname}`,
              accent: CARD_ACCENTS[(idx - 1) % CARD_ACCENTS.length],
            });
            addedHere++;
            job.added++;
            job.current = tracks.length;
            await sleep(350);
          }
        }

        saveCatalog();
        pushLog(job, `  ↳ +${addedHere} dal letöltve (${tracks.length}/${targetPerDeck})`);
        await sleep(2200 + Math.random() * 1200);
      }

      job.status = job.cancel ? 'stopped' : 'done';
      job.currentArtist = '';
      pushLog(job, job.cancel ? 'Leállítva.' : `Kész! Összesen ${tracks.length} dal a pakliban.`);
    } catch (err) {
      job.status = 'error';
      job.currentArtist = '';
      pushLog(job, `Hiba: ${err.message}`);
    }
  }

  function extractSpotifyPlaylistId(input) {
    const s = String(input || '').trim();
    if (!s) return '';
    const uriMatch = s.match(/spotify:playlist:([A-Za-z0-9]+)/i);
    if (uriMatch) return uriMatch[1];
    const urlMatch = s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?playlist\/([A-Za-z0-9]+)/i);
    if (urlMatch) return urlMatch[1];
    if (/^[A-Za-z0-9]{15,32}$/.test(s)) return s;
    return '';
  }

  async function fetchSpotifyGuestToken() {
    const urls = [
      'https://open.spotify.com/get_access_token?reason=transport&productType=web_player',
      'https://open.spotify.com/get_access_token?reason=init&productType=embed',
    ];
    for (const u of urls) {
      try {
        const res = await fetch(u, {
          headers: {
            ...FETCH_HEADERS,
            Accept: 'application/json',
            'App-Platform': 'WebPlayer',
          },
        });
        if (!res.ok) continue;
        const data = await res.json();
        if (data && data.accessToken) return data.accessToken;
      } catch {}
    }
    return null;
  }

  async function fetchSpotifyAllTracksViaApi(playlistId, accessToken) {
    const headers = {
      ...FETCH_HEADERS,
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    };
    const metaRes = await fetch(`https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}?fields=name,tracks(total)`, { headers });
    if (!metaRes.ok) throw new Error(`Spotify API HTTP ${metaRes.status}`);
    const meta = await metaRes.json();
    const name = String(meta.name || 'Spotify Pakli').trim();
    const total = Number(meta.tracks?.total) || 0;

    const tracks = [];
    let nextUrl = `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks?limit=100&offset=0&fields=next,items(track(name,artists(name)))`;
    let guard = 0;
    while (nextUrl && guard < 30) {
      guard++;
      const r = await fetch(nextUrl, { headers });
      if (!r.ok) break;
      const page = await r.json();
      for (const item of page.items || []) {
        const tr = item?.track;
        if (!tr || !tr.name) continue;
        const artist = (tr.artists || []).map((a) => a.name).filter(Boolean).join(', ');
        if (artist) tracks.push({ title: String(tr.name).trim(), artist: artist.trim() });
      }
      nextUrl = page.next || null;
      if (nextUrl) await sleep(120);
    }

    if (tracks.length === 0) throw new Error('A Spotify API nem adott vissza dalokat.');
    return { playlistId, name, tracks, total: total || tracks.length, partial: false, source: 'api' };
  }

  async function fetchSpotifyPlaylist(playlistId) {
    // 1. Stratégia: Teljes lista lapozással (100+ dalhoz!) anonim web-player tokennel
    try {
      const token = await fetchSpotifyGuestToken();
      if (token) {
        const full = await fetchSpotifyAllTracksViaApi(playlistId, token);
        if (full.tracks.length > 0) return full;
      }
    } catch (err) {
      console.warn('[Spotify] Teljes API lekérés nem sikerült, váltás embedre:', err.message);
    }

    // 2. Stratégia (fallback): Nyilvános embed oldal (max. 100 dal)
    const embedUrl = `https://open.spotify.com/embed/playlist/${encodeURIComponent(playlistId)}`;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 15000);
    let html = '';
    try {
      const res = await fetch(embedUrl, {
        headers: {
          ...FETCH_HEADERS,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: ac.signal,
      });
      if (!res.ok) throw new Error(`Spotify HTTP ${res.status}`);
      html = await res.text();
    } finally {
      clearTimeout(timer);
    }

    const nextMatch = html.match(/<script\s+id="__NEXT_DATA__"\s+type="application\/json"[^>]*>([\s\S]*?)<\/script>/i);
    if (!nextMatch) {
      throw new Error('Nem sikerült kiolvasni a Spotify beágyazott adatokat (ellenőrizd, hogy nyilvános-e a lista!).');
    }
    const data = JSON.parse(nextMatch[1]);
    const entity = data?.props?.pageProps?.state?.data?.entity;
    if (!entity || !Array.isArray(entity.trackList)) {
      throw new Error('Üres vagy privát Spotify lejátszási lista!');
    }

    const name = String(entity.name || entity.title || 'Spotify Pakli').trim();
    const tracks = entity.trackList
      .map((t) => ({
        title: String(t.title || t.name || '').trim(),
        artist: String(t.subtitle || '').replace(/\u00A0/g, ' ').trim(),
      }))
      .filter((t) => t.title && t.artist);

    return {
      playlistId,
      name,
      tracks,
      total: tracks.length,
      partial: tracks.length >= 100,
      source: 'embed',
    };
  }

  function parseCsvRow(line) {
    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  }

  function parsePastedTracklist(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return [];

    // Exportify / CSV automatikus felismerése (pl. "Track Name","Artist Name(s)")
    if (lines[0].includes(',') && /track\s*name/i.test(lines[0]) && /artist/i.test(lines[0])) {
      const header = parseCsvRow(lines[0]).map((h) => h.toLowerCase());
      const titleIdx = header.findIndex((h) => h.includes('track name'));
      const artistIdx = header.findIndex((h) => h.includes('artist'));
      if (titleIdx >= 0 && artistIdx >= 0) {
        const csvOut = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvRow(lines[i]);
          const title = (cols[titleIdx] || '').trim();
          const artist = (cols[artistIdx] || '').replace(/;/g, ', ').trim();
          if (title && artist) csvOut.push({ artist, title });
        }
        if (csvOut.length > 0) return csvOut;
      }
    }

    const out = [];
    for (const raw of lines) {
      const line = raw.replace(/^\d+[\.\)]\s*/, '').trim();
      if (!line) continue;
      // Tab-elválasztott ("Title\tArtist" vagy "Artist\tTitle") vagy "Artist - Title"
      const parts = line.split(/\s+[–—-]\s+/);
      if (parts.length >= 2) {
        const artist = parts[0].trim();
        const title = parts.slice(1).join(' - ').trim();
        if (artist && title) out.push({ artist, title });
      }
    }
    return out;
  }

  async function runSpotifyImportJob(deckId, spotifyTracks) {
    const job = jobs.get(deckId);
    const deck = getDecks().find((d) => d.id === deckId);
    if (!job || !deck) return;

    const catalog = getCatalog();
    if (!Array.isArray(catalog[deckId])) catalog[deckId] = [];
    const tracks = catalog[deckId];
    const deckDir = path.join(musicDir, deckId);
    fs.mkdirSync(deckDir, { recursive: true });

    const seenKeys = new Set(
      tracks.map((t) => `${String(t.artist).toLowerCase().trim()}__${String(t.title).toLowerCase().trim()}`)
    );

    job.target = spotifyTracks.length;
    job.current = 0;
    pushLog(job, `Spotify import elindult: ${spotifyTracks.length} dal keresése (iTunes / Deezer)...`);

    let skipped = 0;
    let minFoundYear = tracks.length > 0 ? Math.min(...tracks.map((t) => Number(t.year) || 2026)) : Infinity;
    let maxFoundYear = tracks.length > 0 ? Math.max(...tracks.map((t) => Number(t.year) || 1950)) : -Infinity;

    try {
      for (let i = 0; i < spotifyTracks.length; i++) {
        if (job.cancel) {
          pushLog(job, 'Import megszakítva — az eddig letöltött dalok mentve.');
          break;
        }
        const sp = spotifyTracks[i];
        job.current = i + 1;
        job.currentArtist = `${sp.artist} – ${sp.title}`;

        const primaryArtist = sp.artist.split(',')[0].trim();
        const query = `${primaryArtist} ${sp.title}`;
        const approxKey = `${primaryArtist.toLowerCase()}__${sp.title.toLowerCase()}`;
        if (seenKeys.has(approxKey)) {
          skipped++;
          pushLog(job, `[${i + 1}/${spotifyTracks.length}] Kihagyva (már benne van): ${sp.artist} – ${sp.title}`);
          continue;
        }

        let res = await searchItunes(query, 8, false);
        let items = res.results;
        if (res.rateLimited || items.length === 0) {
          items = await searchDeezer(query, 6);
        }

        // Legjobb találat kiválasztása
        let chosen = items.find((it) => !isBannedTitle(it.trackName) && isValidArtist(primaryArtist, it.artistName));
        if (!chosen) chosen = items.find((it) => !isBannedTitle(it.trackName)) || items[0];

        if (!chosen || !chosen.previewUrl || !chosen.year) {
          skipped++;
          pushLog(job, `[${i + 1}/${spotifyTracks.length}] Nem található előnézet: ${sp.artist} – ${sp.title}`);
          await sleep(600);
          continue;
        }

        const key = `${chosen.artistName.toLowerCase().trim()}__${chosen.trackName.toLowerCase().trim()}`;
        if (seenKeys.has(key)) {
          skipped++;
          pushLog(job, `[${i + 1}/${spotifyTracks.length}] Már létezik: ${chosen.artistName} – ${chosen.trackName}`);
          continue;
        }

        const idx = tracks.length + 1;
        const fname = `${String(idx).padStart(3, '0')}_${chosen.year}_${safeFilename(chosen.artistName, 22)}_${safeFilename(chosen.trackName, 28)}.${chosen.ext}`;
        const dest = path.join(deckDir, fname);

        if (await downloadAudioFile(chosen.previewUrl, dest)) {
          seenKeys.add(key);
          seenKeys.add(approxKey);
          if (chosen.year < minFoundYear) minFoundYear = chosen.year;
          if (chosen.year > maxFoundYear) maxFoundYear = chosen.year;

          tracks.push({
            id: chosen.trackId || `${deckId}-${idx}-${Date.now()}`,
            title: chosen.trackName,
            artist: chosen.artistName,
            year: chosen.year,
            previewUrl: `music/${deckId}/${fname}`,
            accent: CARD_ACCENTS[(idx - 1) % CARD_ACCENTS.length],
          });
          job.added++;

          // Frissítsük a pakli évszám-tartományát automatikusan
          if (Number.isFinite(minFoundYear) && Number.isFinite(maxFoundYear)) {
            deck.minYear = minFoundYear;
            deck.maxYear = maxFoundYear;
            deck.years = `${minFoundYear}–${maxFoundYear}`;
            deck.targetCount = Math.max(deck.targetCount || 0, tracks.length);
            saveDecks();
          }
          saveCatalog();
          pushLog(job, `[${i + 1}/${spotifyTracks.length}] ✓ ${chosen.year} • ${chosen.artistName} – ${chosen.trackName}`);
        } else {
          skipped++;
          pushLog(job, `[${i + 1}/${spotifyTracks.length}] Letöltési hiba: ${chosen.artistName} – ${chosen.trackName}`);
        }

        await sleep(900 + Math.random() * 600);
      }

      job.status = job.cancel ? 'stopped' : 'done';
      job.currentArtist = '';
      pushLog(job, `Kész! Hozzáadva: ${job.added} dal, kihagyva: ${skipped}. Összesen: ${tracks.length} dal.`);
    } catch (err) {
      job.status = 'error';
      job.currentArtist = '';
      pushLog(job, `Hiba: ${err.message}`);
    }
  }

  ensureDecksFile();

  async function handleRequest(req, res, reqUrl, pathname) {
    if (!pathname.startsWith('/api/editor/')) return false;

    if (pathname === '/api/editor/login' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (String(body.code || '').trim() !== getExpectedGmCode()) {
          sendJsonRes(res, 401, { ok: false, error: 'Hibás játékvezetői kód!' });
          return true;
        }
        const token = crypto.randomBytes(24).toString('hex');
        tokens.set(token, Date.now() + 12 * 60 * 60 * 1000);
        sendJsonRes(res, 200, { ok: true, token });
      } catch (err) {
        sendJsonRes(res, 400, { ok: false, error: err.message });
      }
      return true;
    }

    const token = extractToken(req, reqUrl);
    if (!isValidToken(token)) {
      sendJsonRes(res, 401, { ok: false, error: 'Nincs érvényes játékvezetői munkamenet.' });
      return true;
    }

    if (pathname === '/api/editor/logout' && req.method === 'POST') {
      tokens.delete(token);
      sendJsonRes(res, 200, { ok: true });
      return true;
    }

    // Spotify lejátszási lista előnézet (nyilvános embedből, API kulcs nélkül!)
    if (pathname === '/api/editor/spotify/preview' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const playlistId = extractSpotifyPlaylistId(body.url);
        if (!playlistId) {
          sendJsonRes(res, 400, { ok: false, error: 'Érvénytelen Spotify lejátszási lista link vagy ID!' });
          return true;
        }
        const pl = await fetchSpotifyPlaylist(playlistId);
        sendJsonRes(res, 200, {
          ok: true,
          playlistId: pl.playlistId,
          name: pl.name,
          trackCount: pl.tracks.length,
          partial: !!pl.partial,
          source: pl.source || 'embed',
          tracks: pl.tracks,
        });
      } catch (err) {
        sendJsonRes(res, 400, { ok: false, error: err.message });
      }
      return true;
    }

    // Spotify lejátszási lista -> pakli importálása háttérben
    if (pathname === '/api/editor/spotify/import' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        let playlistName = String(body.name || '').trim();
        let spotifyTracks = [];

        if (Array.isArray(body.tracks) && body.tracks.length > 0) {
          spotifyTracks = body.tracks
            .map((t) => ({ artist: String(t.artist || '').trim(), title: String(t.title || '').trim() }))
            .filter((t) => t.artist && t.title);
        } else if (body.rawText && String(body.rawText).trim()) {
          spotifyTracks = parsePastedTracklist(body.rawText);
        } else if (body.url) {
          const pid = extractSpotifyPlaylistId(body.url);
          if (!pid) {
            sendJsonRes(res, 400, { ok: false, error: 'Érvénytelen Spotify lejátszási lista link!' });
            return true;
          }
          const pl = await fetchSpotifyPlaylist(pid);
          spotifyTracks = pl.tracks;
          if (!playlistName) playlistName = pl.name;
        }

        if (spotifyTracks.length === 0) {
          sendJsonRes(res, 400, { ok: false, error: 'Nem találtunk importálható dalokat!' });
          return true;
        }

        let targetDeck = null;
        if (body.targetDeckId) {
          targetDeck = getDecks().find((d) => d.id === body.targetDeckId);
        }
        if (!targetDeck) {
          let baseId = sanitizeDeckId(body.deckId || playlistName || 'spotify_pakli') || 'spotify_pakli';
          let finalId = baseId;
          let counter = 2;
          while (getDecks().some((d) => d.id === finalId)) {
            finalId = `${baseId}_${counter++}`;
          }
          targetDeck = normalizeDeck({
            id: finalId,
            name: playlistName || 'Spotify Pakli',
            emoji: body.emoji || '🟢',
            color: body.color || '#12D6A0',
            desc: 'Spotify lejátszási listából importálva',
            minYear: 1950,
            maxYear: 2026,
            targetCount: spotifyTracks.length,
            queries: [],
          });
          getDecks().push(targetDeck);
          getCatalog()[targetDeck.id] = [];
          fs.mkdirSync(path.join(musicDir, targetDeck.id), { recursive: true });
          saveDecks();
          saveCatalog();
        }

        const existing = jobs.get(targetDeck.id);
        if (existing && existing.status === 'running') {
          sendJsonRes(res, 409, { ok: false, error: 'Már fut egy letöltés ehhez a paklihoz!' });
          return true;
        }

        const job = {
          status: 'running',
          added: 0,
          current: 0,
          target: spotifyTracks.length,
          currentArtist: '',
          log: [],
          cancel: false,
        };
        jobs.set(targetDeck.id, job);
        runSpotifyImportJob(targetDeck.id, spotifyTracks);

        sendJsonRes(res, 200, {
          ok: true,
          deck: getDeckStats(targetDeck),
          trackCount: spotifyTracks.length,
        });
      } catch (err) {
        sendJsonRes(res, 400, { ok: false, error: err.message });
      }
      return true;
    }

    // Állapot / futó letöltések
    if (pathname === '/api/editor/jobs' && req.method === 'GET') {
      const list = [];
      for (const [deckId, j] of jobs.entries()) {
        list.push({ deckId, status: j.status, added: j.added, current: j.current, target: j.target, currentArtist: j.currentArtist, log: j.log.slice(-30) });
      }
      sendJsonRes(res, 200, { jobs: list });
      return true;
    }

    // Összes pakli
    if (pathname === '/api/editor/decks' && req.method === 'GET') {
      sendJsonRes(res, 200, { decks: getDecks().map(getDeckStats) });
      return true;
    }

    // Új pakli létrehozása
    if (pathname === '/api/editor/decks' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const id = sanitizeDeckId(body.id || body.name);
        if (!id || id.length < 2) {
          sendJsonRes(res, 400, { ok: false, error: 'Adj meg érvényes pakli azonosítót!' });
          return true;
        }
        if (getDecks().some((d) => d.id === id)) {
          sendJsonRes(res, 409, { ok: false, error: `Már létezik "${id}" azonosítójú pakli!` });
          return true;
        }
        const deck = normalizeDeck({ ...body, id });
        getDecks().push(deck);
        getCatalog()[id] = [];
        fs.mkdirSync(path.join(musicDir, id), { recursive: true });
        saveDecks();
        saveCatalog();
        sendJsonRes(res, 201, { ok: true, deck: getDeckStats(deck) });
      } catch (err) {
        sendJsonRes(res, 400, { ok: false, error: err.message });
      }
      return true;
    }

    // Audio előnézet a szerkesztőben
    const audioMatch = pathname.match(/^\/api\/editor\/audio\/([^/]+)\/([^/]+)$/);
    if (audioMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const deckId = decodeURIComponent(audioMatch[1]);
      const trackId = decodeURIComponent(audioMatch[2]);
      const track = (getCatalog()[deckId] || []).find((t) => String(t.id) === trackId);
      if (!track) {
        sendJsonRes(res, 404, { error: 'Dal nem található' });
        return true;
      }
      const lp = resolveLocalAudioPath(track.previewUrl);
      if (!lp) {
        sendJsonRes(res, 404, { error: 'Hangfájl nem található a lemezen' });
        return true;
      }
      const ext = path.extname(lp).toLowerCase();
      sendFileWithRange(req, res, lp, mimeTypes[ext] || 'audio/mpeg');
      return true;
    }

    // Letöltés indítása / leállítása
    const dlMatch = pathname.match(/^\/api\/editor\/decks\/([^/]+)\/download(\/stop)?$/);
    if (dlMatch && req.method === 'POST') {
      const deckId = decodeURIComponent(dlMatch[1]);
      const isStop = !!dlMatch[2];
      const deck = getDecks().find((d) => d.id === deckId);
      if (!deck) {
        sendJsonRes(res, 404, { ok: false, error: 'Pakli nem található' });
        return true;
      }
      if (isStop) {
        const j = jobs.get(deckId);
        if (j && j.status === 'running') j.cancel = true;
        sendJsonRes(res, 200, { ok: true });
        return true;
      }
      const existing = jobs.get(deckId);
      if (existing && existing.status === 'running') {
        sendJsonRes(res, 409, { ok: false, error: 'Már fut egy letöltés ehhez a paklihoz!' });
        return true;
      }
      const job = { status: 'running', added: 0, current: (getCatalog()[deckId] || []).length, target: deck.targetCount, currentArtist: '', log: [], cancel: false };
      jobs.set(deckId, job);
      runDownloadJob(deckId);
      sendJsonRes(res, 200, { ok: true, job: { status: job.status, target: job.target } });
      return true;
    }

    // Keresés iTunes/Deezer API-ban egy adott paklihoz
    const searchMatch = pathname.match(/^\/api\/editor\/decks\/([^/]+)\/tracks\/search$/);
    if (searchMatch && req.method === 'POST') {
      try {
        const deckId = decodeURIComponent(searchMatch[1]);
        const body = await readJsonBody(req);
        const query = String(body.query || '').trim();
        if (!query) {
          sendJsonRes(res, 400, { ok: false, error: 'Üres keresőkifejezés!' });
          return true;
        }
        let resIt = await searchItunes(query, 25, !!body.byArtist);
        let items = resIt.results;
        if (resIt.rateLimited || items.length === 0) {
          items = await searchDeezer(query, 15);
        }
        const existingKeys = new Set(
          (getCatalog()[deckId] || []).map((t) => `${String(t.artist).toLowerCase().trim()}__${String(t.title).toLowerCase().trim()}`)
        );
        const out = items.map((it) => ({
          ...it,
          alreadyInDeck: existingKeys.has(`${it.artistName.toLowerCase().trim()}__${it.trackName.toLowerCase().trim()}`),
        }));
        sendJsonRes(res, 200, { ok: true, results: out });
      } catch (err) {
        sendJsonRes(res, 500, { ok: false, error: err.message });
      }
      return true;
    }

    // Pakli dalok listázása / új dal hozzáadása
    const tracksMatch = pathname.match(/^\/api\/editor\/decks\/([^/]+)\/tracks$/);
    if (tracksMatch) {
      const deckId = decodeURIComponent(tracksMatch[1]);
      const deck = getDecks().find((d) => d.id === deckId);
      if (!deck) {
        sendJsonRes(res, 404, { ok: false, error: 'Pakli nem található' });
        return true;
      }
      if (req.method === 'GET') {
        const tracks = (getCatalog()[deckId] || []).map((t) => {
          const lp = resolveLocalAudioPath(t.previewUrl);
          let size = 0;
          if (lp) {
            try { size = fs.statSync(lp).size; } catch {}
          }
          return { ...t, hasLocalFile: !!lp, fileSize: size };
        });
        sendJsonRes(res, 200, { ok: true, deck: getDeckStats(deck), tracks });
        return true;
      }
      if (req.method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const title = String(body.title || '').trim();
          const artist = String(body.artist || '').trim();
          const year = parseInt(body.year, 10);
          if (!title || !artist || isNaN(year) || year < 1000 || year > 2100) {
            sendJsonRes(res, 400, { ok: false, error: 'Adj meg érvényes címet, előadót és évszámot!' });
            return true;
          }
          const catalog = getCatalog();
          if (!Array.isArray(catalog[deckId])) catalog[deckId] = [];
          const tracks = catalog[deckId];
          const idx = tracks.length + 1;
          let previewUrl = String(body.previewUrl || '').trim();

          // Ha külső preview URL érkezett, töltsük le a music/<deckId>/ mappába!
          if (/^https?:\/\//i.test(previewUrl)) {
            const deckDir = path.join(musicDir, deckId);
            fs.mkdirSync(deckDir, { recursive: true });
            const ext = body.ext === 'mp3' || /\.mp3(\?|$)/i.test(previewUrl) ? 'mp3' : 'm4a';
            const fname = `${String(idx).padStart(3, '0')}_${year}_${safeFilename(artist, 22)}_${safeFilename(title, 28)}.${ext}`;
            const dest = path.join(deckDir, fname);
            const okDl = await downloadAudioFile(previewUrl, dest);
            if (okDl) previewUrl = `music/${deckId}/${fname}`;
          }

          const newTrack = {
            id: String(body.trackId || body.id || `${deckId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
            title,
            artist,
            year,
            previewUrl,
            accent: /^#[0-9a-fA-F]{6}$/.test(body.accent || '') ? body.accent : CARD_ACCENTS[(idx - 1) % CARD_ACCENTS.length],
          };
          tracks.push(newTrack);
          saveCatalog();
          sendJsonRes(res, 201, { ok: true, track: newTrack, deck: getDeckStats(deck) });
        } catch (err) {
          sendJsonRes(res, 400, { ok: false, error: err.message });
        }
        return true;
      }
    }

    // Egyedi dal szerkesztése / törlése
    const singleTrackMatch = pathname.match(/^\/api\/editor\/decks\/([^/]+)\/tracks\/([^/]+)$/);
    if (singleTrackMatch) {
      const deckId = decodeURIComponent(singleTrackMatch[1]);
      const trackId = decodeURIComponent(singleTrackMatch[2]);
      const tracks = getCatalog()[deckId];
      if (!Array.isArray(tracks)) {
        sendJsonRes(res, 404, { ok: false, error: 'Pakli nem található' });
        return true;
      }
      const idx = tracks.findIndex((t) => String(t.id) === trackId);
      if (idx === -1) {
        sendJsonRes(res, 404, { ok: false, error: 'Dal nem található' });
        return true;
      }
      if (req.method === 'PUT') {
        try {
          const body = await readJsonBody(req);
          const t = tracks[idx];
          if (body.title !== undefined) t.title = String(body.title).trim() || t.title;
          if (body.artist !== undefined) t.artist = String(body.artist).trim() || t.artist;
          if (body.year !== undefined) {
            const y = parseInt(body.year, 10);
            if (!isNaN(y) && y >= 1000 && y <= 2100) t.year = y;
          }
          if (body.accent && /^#[0-9a-fA-F]{6}$/.test(body.accent)) t.accent = body.accent;
          saveCatalog();
          sendJsonRes(res, 200, { ok: true, track: t });
        } catch (err) {
          sendJsonRes(res, 400, { ok: false, error: err.message });
        }
        return true;
      }
      if (req.method === 'DELETE') {
        const [removed] = tracks.splice(idx, 1);
        saveCatalog();
        if (removed.previewUrl) {
          // Csak akkor töröljük a fájlt, ha más dal nem hivatkozik rá
          const stillUsed = Object.values(getCatalog()).some((arr) =>
            Array.isArray(arr) && arr.some((x) => x.previewUrl === removed.previewUrl)
          );
          if (!stillUsed) {
            const lp = resolveLocalAudioPath(removed.previewUrl);
            if (lp) {
              try { fs.unlinkSync(lp); } catch {}
            }
          }
        }
        const deck = getDecks().find((d) => d.id === deckId);
        sendJsonRes(res, 200, { ok: true, removedId: trackId, deck: deck ? getDeckStats(deck) : null });
        return true;
      }
    }

    // Pakli frissítése / törlése
    const deckMatch = pathname.match(/^\/api\/editor\/decks\/([^/]+)$/);
    if (deckMatch) {
      const deckId = decodeURIComponent(deckMatch[1]);
      const decks = getDecks();
      const idx = decks.findIndex((d) => d.id === deckId);
      if (idx === -1) {
        sendJsonRes(res, 404, { ok: false, error: 'Pakli nem található' });
        return true;
      }
      if (req.method === 'PUT') {
        try {
          const body = await readJsonBody(req);
          const merged = normalizeDeck({ ...decks[idx], ...body, id: deckId });
          decks[idx] = merged;
          saveDecks();
          sendJsonRes(res, 200, { ok: true, deck: getDeckStats(merged) });
        } catch (err) {
          sendJsonRes(res, 400, { ok: false, error: err.message });
        }
        return true;
      }
      if (req.method === 'DELETE') {
        const j = jobs.get(deckId);
        if (j && j.status === 'running') j.cancel = true;
        decks.splice(idx, 1);
        delete getCatalog()[deckId];
        saveDecks();
        saveCatalog();
        const delFiles = reqUrl.searchParams.get('deleteFiles') === '1';
        if (delFiles) {
          const dir = path.join(musicDir, deckId);
          if (dir.startsWith(musicDir + path.sep) && fs.existsSync(dir)) {
            try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
          }
        }
        sendJsonRes(res, 200, { ok: true });
        return true;
      }
    }

    sendJsonRes(res, 404, { ok: false, error: 'Ismeretlen szerkesztő végpont.' });
    return true;
  }

  return { handleRequest, ensureDecksFile };
}

module.exports = { createEditorModule, DEFAULT_DECKS };
