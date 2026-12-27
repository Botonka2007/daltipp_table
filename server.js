const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { URL } = require('url');
const WebSocket = require('ws');
const QRCode = require('qrcode');
const { createEditorModule, DEFAULT_DECKS } = require('./editor');

const PORT = parseInt(process.env.PORT || '80', 10);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_REMOTE_URL = process.env.PUBLIC_REMOTE_URL || 'http://botonka.duckdns.org/daltipp/daltipp_remote';
const ROOT_DIR = __dirname;
const MUSIC_DIR = path.join(ROOT_DIR, 'music');
const CATALOG_PATH = path.join(MUSIC_DIR, 'catalog.json');
const THREE_DIR = path.join(ROOT_DIR, 'node_modules', 'three');

const TEAM_COLORS = ['#FF4F7B', '#2EC4FF', '#12D6A0', '#FFD43B', '#9B5DE5', '#FF7F2A'];
const CARD_ACCENTS = ['#FF4F7B', '#2EC4FF', '#12D6A0', '#FFD43B', '#9B5DE5', '#FF7F2A'];

let DECKS = DEFAULT_DECKS.map((d) => ({ ...d, years: `${d.minYear}–${d.maxYear}` }));

const DECADES = [
  { id: 1950, label: '1950-es', range: '1950–1959', min: 1950, max: 1959, color: '#FF7F2A' },
  { id: 1960, label: '1960-as', range: '1960–1969', min: 1960, max: 1969, color: '#FFD43B' },
  { id: 1970, label: '1970-es', range: '1970–1979', min: 1970, max: 1979, color: '#12D6A0' },
  { id: 1980, label: '1980-as', range: '1980–1989', min: 1980, max: 1989, color: '#FF4F7B' },
  { id: 1990, label: '1990-es', range: '1990–1999', min: 1990, max: 1999, color: '#2EC4FF' },
  { id: 2000, label: '2000-es', range: '2000–2009', min: 2000, max: 2009, color: '#9B5DE5' },
  { id: 2010, label: '2010-es', range: '2010–2019', min: 2010, max: 2019, color: '#FF4F7B' },
  { id: 2020, label: '2020-as', range: '2020–2026', min: 2020, max: 2026, color: '#12D6A0' },
];

const FALLBACK_TRACKS = [
  { id: 'fb-1', title: 'Bohemian Rhapsody', artist: 'Queen', year: 1975, previewUrl: '' },
  { id: 'fb-2', title: 'Billie Jean', artist: 'Michael Jackson', year: 1982, previewUrl: '' },
  { id: 'fb-3', title: 'Dancing Queen', artist: 'ABBA', year: 1976, previewUrl: '' },
  { id: 'fb-4', title: 'Take On Me', artist: 'a-ha', year: 1984, previewUrl: '' },
  { id: 'fb-5', title: 'Smells Like Teen Spirit', artist: 'Nirvana', year: 1991, previewUrl: '' },
  { id: 'fb-6', title: 'One More Time', artist: 'Daft Punk', year: 2000, previewUrl: '' },
  { id: 'fb-7', title: 'Gyöngyhajú lány', artist: 'Omega', year: 1969, previewUrl: '' },
  { id: 'fb-8', title: 'Rolling in the Deep', artist: 'Adele', year: 2010, previewUrl: '' },
  { id: 'fb-9', title: 'Blinding Lights', artist: 'The Weeknd', year: 2019, previewUrl: '' },
  { id: 'fb-10', title: 'Espresso', artist: 'Sabrina Carpenter', year: 2024, previewUrl: '' },
  { id: 'fb-11', title: 'Johnny B. Goode', artist: 'Chuck Berry', year: 1958, previewUrl: '' },
  { id: 'fb-12', title: 'Hey Jude', artist: 'The Beatles', year: 1968, previewUrl: '' },
  { id: 'fb-13', title: 'Hotel California', artist: 'Eagles', year: 1976, previewUrl: '' },
  { id: 'fb-14', title: 'Uptown Funk', artist: 'Mark Ronson & Bruno Mars', year: 2014, previewUrl: '' },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

let localCatalog = {};
function loadLocalCatalog() {
  try {
    if (fs.existsSync(CATALOG_PATH)) {
      const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
      localCatalog = JSON.parse(raw);
      const summary = Object.entries(localCatalog)
        .map(([k, v]) => `${k}:${Array.isArray(v) ? v.length : 0}`)
        .join(', ');
      console.log(`[Catalog] Betöltve (${summary})`);
    } else {
      console.warn('[Catalog] music/catalog.json nem található — tartalék dalok elérhetők.');
    }
  } catch (err) {
    console.error('[Catalog] Hiba a catalog.json betöltésekor:', err.message);
  }
}
loadLocalCatalog();

function saveLocalCatalog() {
  try {
    if (!fs.existsSync(MUSIC_DIR)) fs.mkdirSync(MUSIC_DIR, { recursive: true });
    fs.writeFileSync(CATALOG_PATH, JSON.stringify(localCatalog, null, 2), 'utf8');
  } catch (err) {
    console.error('[Catalog] Hiba a catalog.json mentésekor:', err.message);
  }
}

const editorModule = createEditorModule({
  rootDir: ROOT_DIR,
  musicDir: MUSIC_DIR,
  catalogPath: CATALOG_PATH,
  getExpectedGmCode,
  getDecks: () => DECKS,
  setDecks: (next) => { DECKS = next; },
  getCatalog: () => localCatalog,
  saveCatalog: saveLocalCatalog,
  resolveLocalAudioPath,
  sendFileWithRange,
  mimeTypes: MIME_TYPES,
});

function getDeckCounts() {
  return DECKS.map((d) => ({
    ...d,
    trackCount: Array.isArray(localCatalog[d.id]) ? localCatalog[d.id].length : 0,
  }));
}

function getExpectedGmCode(date = new Date()) {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return (mm + dd).split('').reverse().join('');
}

const DECADE_PALETTE = ['#FF7F2A', '#FFD43B', '#12D6A0', '#FF4F7B', '#2EC4FF', '#9B5DE5'];

function getDecadeForYear(year) {
  return Math.floor(Number(year) / 10) * 10;
}

function getDecadeInfo(decadeId, deck) {
  const minY = deck ? Number(deck.minYear) : decadeId;
  const maxY = deck ? Number(deck.maxYear) : decadeId + 9;
  const colorIdx = Math.abs(Math.floor(decadeId / 10)) % DECADE_PALETTE.length;
  return {
    id: decadeId,
    label: `${decadeId}-es`,
    range: `${Math.max(decadeId, minY)}–${Math.min(decadeId + 9, maxY)}`,
    min: Math.max(decadeId, minY),
    max: Math.min(decadeId + 9, maxY),
    color: DECADE_PALETTE[colorIdx],
  };
}

function getDeckYearRange(deck) {
  const minY = Number(deck?.minYear) || 1950;
  const maxY = Math.max(minY, Number(deck?.maxYear) || 2026);
  const tracks = Array.isArray(localCatalog[deck?.id]) ? localCatalog[deck.id] : [];
  if (tracks.length === 0) return { minYear: minY, maxYear: maxY };
  let tMin = minY;
  let tMax = maxY;
  for (const t of tracks) {
    const y = Number(t.year);
    if (!Number.isFinite(y)) continue;
    if (y < tMin) tMin = y;
    if (y > tMax) tMax = y;
  }
  return { minYear: tMin, maxYear: tMax };
}

function getDecadesForDeck(deck) {
  const { minYear, maxYear } = getDeckYearRange(deck);
  const startDec = Math.floor(minYear / 10) * 10;
  const endDec = Math.floor(maxYear / 10) * 10;
  const tracks = Array.isArray(localCatalog[deck?.id]) ? localCatalog[deck.id] : [];
  const presentSet = new Set(tracks.map((t) => Math.floor(Number(t.year) / 10) * 10));
  const hasLocal = tracks.length > 0;

  const list = [];
  for (let d = startDec; d <= endDec; d += 10) {
    const colorIdx = Math.abs(Math.floor(d / 10)) % DECADE_PALETTE.length;
    const enabled = hasLocal ? presentSet.has(d) : true;
    list.push({
      id: d,
      label: `${d}-es`,
      range: `${Math.max(d, minYear)}–${Math.min(d + 9, maxYear)}`,
      min: Math.max(d, minYear),
      max: Math.min(d + 9, maxYear),
      color: DECADE_PALETTE[colorIdx],
      enabled,
    });
  }
  return { minYear, maxYear, decades: list };
}

function randomToken(bytes = 16) {
  return crypto.randomBytes(bytes).toString('hex');
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let attempt = 0; attempt < 50; attempt++) {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return randomToken(2).toUpperCase();
}

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function sanitizeName(str, fallback = 'Játékos') {
  const cleaned = String(str || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || fallback;
}

function sanitizeColor(color, fallbackIdx = 0) {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color)) return color.toUpperCase();
  return TEAM_COLORS[fallbackIdx % TEAM_COLORS.length];
}

function formatScore(num) {
  return Number.isInteger(num) ? `${num}` : num.toFixed(2).replace(/\.?0+$/, '');
}

function teamCardCount(player) {
  return (player.timeline || []).reduce((sum, c) => sum + 1 + (c.stacked ? c.stacked.length : 0), 0);
}

function resolveLocalAudioPath(previewUrl) {
  if (!previewUrl || /^https?:\/\//i.test(previewUrl)) return null;
  const rel = String(previewUrl).replace(/^\/+/, '').replace(/\//g, path.sep);
  const normalized = path.resolve(ROOT_DIR, rel);
  const musicRoot = path.resolve(MUSIC_DIR);
  const normCmp = process.platform === 'win32' ? normalized.toLowerCase() : normalized;
  const rootCmp = process.platform === 'win32' ? musicRoot.toLowerCase() : musicRoot;
  if (!normCmp.startsWith(rootCmp + path.sep)) return null;
  return fs.existsSync(normalized) ? normalized : null;
}

/*************************************************************************
 * SZOBÁK ÉS JÁTÉKMOTOR
 *************************************************************************/
const rooms = new Map();

const BOARD_SIZE = 20;

function buildBoardTiles(mode, _roundsPerTeam, specialTilesEnabled = true, deckWheelEnabled = true) {
  const tiles = new Array(BOARD_SIZE);
  tiles[0] = { index: 0, kind: 'start', label: 'START', color: '#12D6A0' };

  const specialMap = {};
  if (mode === 'board' && specialTilesEnabled) {
    specialMap[3] = { kind: 'mystery', label: 'SZERENCSE', color: '#00C2A8' };
    specialMap[6] = deckWheelEnabled
      ? { kind: 'wheel', label: 'PAKLIVÁLTÓ', color: '#FFD43B' }
      : { kind: 'mystery', label: 'SZERENCSE', color: '#00C2A8' };
    specialMap[8] = { kind: 'turbo', label: 'TURBÓ +1', color: '#FF9F1C' };
    specialMap[10] = { kind: 'duel', label: 'PÁRBAJ!', color: '#FF7F2A' };
    specialMap[13] = { kind: 'mystery', label: 'SZERENCSE', color: '#00C2A8' };
    specialMap[16] = { kind: 'double', label: '2× PONT', color: '#FF4F7B' };
    specialMap[17] = { kind: 'duel', label: 'PÁRBAJ!', color: '#FF7F2A' };
  }

  const regularIndices = [];
  for (let i = 1; i < BOARD_SIZE; i++) {
    if (specialMap[i]) {
      tiles[i] = { index: i, ...specialMap[i] };
    } else {
      regularIndices.push(i);
    }
  }

  let kinds = [];
  if (mode === 'timeline') {
    kinds = Array(regularIndices.length).fill('timeline');
  } else if (mode === 'target') {
    kinds = Array(regularIndices.length).fill('target');
  } else {
    const base = ['timeline', 'target', 'decade'];
    for (let i = 0; i < regularIndices.length; i++) {
      kinds.push(base[i % base.length]);
    }
    kinds = shuffle(kinds);
  }

  regularIndices.forEach((tileIdx, i) => {
    const kind = kinds[i];
    const meta =
      kind === 'timeline'
        ? { label: 'IDŐVONAL', color: '#2EC4FF' }
        : kind === 'target'
        ? { label: 'CÉLTÁBLA', color: '#FF4F7B' }
        : { label: 'ÉVTIZED', color: '#9B5DE5' };
    tiles[tileIdx] = { index: tileIdx, kind, label: meta.label, color: meta.color };
  });

  return { tiles, stepMultiplier: 1, finishIndex: BOARD_SIZE - 1 };
}

function buildRoundModeQueue(mode, roundsPerTeam) {
  if (mode === 'timeline') return Array(roundsPerTeam).fill('timeline');
  if (mode === 'target') return Array(roundsPerTeam).fill('target');
  const base = ['timeline', 'target', 'decade'];
  const list = [];
  for (let i = 0; i < roundsPerTeam; i++) list.push(base[i % 3]);
  return shuffle(list);
}

function createRoom(preferredCode = null, roomType = 'local') {
  let code = preferredCode ? String(preferredCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : '';
  if (!code || code.length < 3 || rooms.has(code)) {
    code = generateRoomCode();
  }
  const config = {
    mode: 'board', // board | timeline | target
    deckId: 'all',
    roundsPerTeam: 10,
    specialTilesEnabled: true,
    deckWheelEnabled: true,
  };
  const { tiles, stepMultiplier, finishIndex } = buildBoardTiles(
    config.mode,
    config.roundsPerTeam,
    config.specialTilesEnabled,
    config.deckWheelEnabled
  );
  const room = {
    code,
    roomType: roomType === 'online' ? 'online' : 'local',
    hostToken: randomToken(16),
    hostWs: null,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    emptySince: null,
    status: 'lobby', // lobby | playing | results
    phase: 'guessing', // guessing | revealed
    config,
    boardTiles: tiles,
    stepMultiplier,
    finishIndex,
    roundModeQueue: [],
    players: [],
    kickedTokens: new Set(),
    deckTracks: [],
    usedTrackIds: new Set(),
    currentTrack: null,
    roundId: null,
    roundIndex: 0,
    turnInRound: 0,
    roundMode: 'decade',
    activePlayerId: null,
    timelineTurnCursor: 0,
    activeBoardTileIndex: 1,
    isDoubleRound: false,
    duelists: [], // [playerId1, playerId2] ha párbaj kör van
    nextRoundSpecial: null, // { kind: 'duel' | 'double', ... }
    lastSpecialEvents: [],
    lastWheelSpin: null,
    isPlaying: false,
    audioVolume: 0.85,
    lastReveal: null,
    lastFloatingPop: null,
    lastSeq: 0,
  };
  rooms.set(code, room);
  console.log(`[Room] Új szoba létrehozva: ${code} (${room.roomType})`);
  return room;
}

function getDeckTracks(deckId) {
  const local = Array.isArray(localCatalog[deckId]) ? localCatalog[deckId] : [];
  const source = local.length > 0 ? local : FALLBACK_TRACKS;
  return shuffle(
    source.map((t, i) => ({
      id: t.id || `track-${deckId}-${i}`,
      title: t.title,
      artist: t.artist,
      year: Number(t.year),
      previewUrl: t.previewUrl || '',
      isLocal: !!resolveLocalAudioPath(t.previewUrl),
      accent: t.accent || CARD_ACCENTS[i % CARD_ACCENTS.length],
    }))
  );
}

function pickNextTrack(room) {
  const avail = room.deckTracks.filter((t) => !room.usedTrackIds.has(t.id));
  if (avail.length === 0) return null;
  const picked = avail[Math.floor(Math.random() * avail.length)];
  room.usedTrackIds.add(picked.id);
  return picked;
}

function getActivePlayer(room) {
  return room.players.find((p) => p.id === room.activePlayerId) || room.players[0] || null;
}

function canPlayerSubmit(room, player) {
  if (!player || room.status !== 'playing' || room.phase !== 'guessing') return false;
  if (player.submission !== null) return false;
  if (room.roundMode === 'timeline') {
    return player.id === room.activePlayerId;
  }
  if (room.roundMode === 'duel') {
    return Array.isArray(room.duelists) && room.duelists.includes(player.id);
  }
  return true;
}

function serializePlayerPublic(room, p, includeFullTimeline = false) {
  const score = room.config.mode === 'timeline' ? teamCardCount(p) : p.score;
  const boardPos = Math.max(0, Math.round(p.boardPos || 0));
  const loopPos = ((boardPos % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  const lap = Math.floor(boardPos / BOARD_SIZE);
  return {
    id: p.id,
    name: p.name,
    color: p.color,
    isGm: !!p.isGm,
    connected: !!p.connected,
    score: Number(score.toFixed(2)),
    rawPoints: Number(p.score.toFixed(2)),
    cardCount: teamCardCount(p),
    boardPos,
    pawnPos: loopPos,
    lap,
    submitted: p.submission !== null,
    isActive: room.roundMode === 'timeline' && p.id === room.activePlayerId,
    isDuelist: room.roundMode === 'duel' && Array.isArray(room.duelists) && room.duelists.includes(p.id),
    timeline: (p.timeline || []).map((c) => ({
      year: c.year,
      title: includeFullTimeline || true ? c.title : '',
      artist: includeFullTimeline || true ? c.artist : '',
      accent: c.accent || '#2EC4FF',
      stacked: (c.stacked || []).map((s) => ({
        year: s.year,
        title: s.title,
        artist: s.artist,
      })),
    })),
  };
}

function stripBasePrefix(p) {
  if (p === '/daltipp') return '/';
  if (p.startsWith('/daltipp/')) return p.slice('/daltipp'.length);
  return p;
}

function getRoundAudioUrl(room, basePrefix = '') {
  if (room.status === 'playing' && room.currentTrack && room.roundId) {
    if (room.currentTrack.isLocal) {
      return `${basePrefix}/api/audio/${encodeURIComponent(room.code)}/${encodeURIComponent(room.roundId)}`;
    }
    if (room.currentTrack.previewUrl) {
      return room.currentTrack.previewUrl;
    }
  }
  return null;
}

// SPOILER-MENTES állapot összeállítása a telefonok / online játékosok számára
function buildStateForPlayer(room, player) {
  const activePlayer = getActivePlayer(room);
  const deck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
  const { minYear: deckMinYear, maxYear: deckMaxYear, decades: deckDecades } = getDecadesForDeck(deck);
  const isRevealed = room.phase === 'revealed' && room.status === 'playing';
  const isOnline = room.roomType === 'online';

  const payload = {
    type: 'STATE',
    seq: room.lastSeq,
    audience: isOnline ? 'online' : 'remote',
    roomType: room.roomType,
    roomCode: room.code,
    status: room.status,
    phase: room.phase,
    config: { ...room.config },
    deckName: deck.name,
    deckYears: `${deckMinYear}–${deckMaxYear}`,
    deckMinYear,
    deckMaxYear,
    decks: getDeckCounts(),
    decades: deckDecades,
    roundId: room.roundId,
    roundIndex: room.roundIndex,
    turnInRound: room.turnInRound || 0,
    totalRounds: room.config.roundsPerTeam,
    fullBoardMode: room.config.roundsPerTeam === 0,
    fullDeckMode: room.config.roundsPerTeam === -1,
    remainingTracks: Math.max(0, room.deckTracks.length - room.usedTrackIds.size),
    roundMode: room.roundMode,
    isDoubleRound: !!room.isDoubleRound,
    duelists: room.roundMode === 'duel' ? room.duelists : [],
    specialEvents: isRevealed ? room.lastSpecialEvents : [],
    activePlayerId: activePlayer ? activePlayer.id : null,
    activePlayerName: activePlayer ? activePlayer.name : null,
    activePlayerTimeline: activePlayer ? (activePlayer.timeline || []) : [],
    isPlaying: room.isPlaying,
    audioVolume: room.audioVolume,
    canSubmit: canPlayerSubmit(room, player),
    hasSubmitted: player ? player.submission !== null : false,
    mySubmission: player ? player.submission : null,
    you: player ? serializePlayerPublic(room, player, true) : null,
    players: room.players.map((p) => serializePlayerPublic(room, p, false)),
    // SZIGORÚAN NULL tippelési fázisban! Soha nem küldjük ki a dal címét, előadóját, évszámát!
    reveal: isRevealed ? room.lastReveal : null,
    floatingPop: isOnline && isRevealed ? room.lastFloatingPop : null,
    results:
      room.status === 'results'
        ? room.players
            .map((p) => ({
              id: p.id,
              name: p.name,
              color: p.color,
              isGm: p.isGm,
              finalScore: room.config.mode === 'timeline' ? teamCardCount(p) : p.score,
              cardCount: teamCardCount(p),
            }))
            .sort((a, b) => b.finalScore - a.finalScore)
        : null,
  };

  // Online módban minden játékos a saját böngészőjében hallja a dalt (spoiler-mentes URL-en!)
  // Local (TV + telefon) módban soha nem kapnak audioUrl-t a telefonok!
  if (isOnline) {
    const audioUrl = getRoundAudioUrl(room);
    payload.audioUrl = audioUrl;
    payload.hasAudio = !!audioUrl;
    payload.boardTiles = room.boardTiles;
    payload.stepMultiplier = room.stepMultiplier;
    payload.finishIndex = room.finishIndex;
    payload.activeBoardTileIndex = room.activeBoardTileIndex;
  }

  return payload;
}

// Állapot az asztali / TV host számára (audio URL spoiler-védett végponton át!)
function buildStateForHost(room) {
  const activePlayer = getActivePlayer(room);
  const deck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
  const { minYear: deckMinYear, maxYear: deckMaxYear, decades: deckDecades } = getDecadesForDeck(deck);
  const isRevealed = room.phase === 'revealed' && room.status === 'playing';
  const audioUrl = getRoundAudioUrl(room);

  return {
    type: 'STATE',
    seq: room.lastSeq,
    audience: 'host',
    roomType: room.roomType,
    roomCode: room.code,
    status: room.status,
    phase: room.phase,
    config: { ...room.config },
    deckName: deck.name,
    deckYears: `${deckMinYear}–${deckMaxYear}`,
    deckMinYear,
    deckMaxYear,
    decks: getDeckCounts(),
    decades: deckDecades,
    boardTiles: room.boardTiles,
    stepMultiplier: room.stepMultiplier,
    finishIndex: room.finishIndex,
    activeBoardTileIndex: room.activeBoardTileIndex,
    roundId: room.roundId,
    roundIndex: room.roundIndex,
    turnInRound: room.turnInRound || 0,
    totalRounds: room.config.roundsPerTeam,
    fullBoardMode: room.config.roundsPerTeam === 0,
    fullDeckMode: room.config.roundsPerTeam === -1,
    remainingTracks: Math.max(0, room.deckTracks.length - room.usedTrackIds.size),
    roundMode: room.roundMode,
    isDoubleRound: !!room.isDoubleRound,
    duelists: room.roundMode === 'duel' ? room.duelists : [],
    specialEvents: isRevealed ? room.lastSpecialEvents : [],
    activePlayerId: activePlayer ? activePlayer.id : null,
    activePlayerName: activePlayer ? activePlayer.name : null,
    activePlayerTimeline: activePlayer ? (activePlayer.timeline || []) : [],
    isPlaying: room.isPlaying,
    audioVolume: room.audioVolume,
    audioUrl,
    hasAudio: !!audioUrl,
    players: room.players.map((p) => serializePlayerPublic(room, p, true)),
    reveal: isRevealed ? room.lastReveal : null,
    floatingPop: isRevealed ? room.lastFloatingPop : null,
    results:
      room.status === 'results'
        ? room.players
            .map((p) => ({
              id: p.id,
              name: p.name,
              color: p.color,
              isGm: p.isGm,
              finalScore: room.config.mode === 'timeline' ? teamCardCount(p) : p.score,
              cardCount: teamCardCount(p),
            }))
            .sort((a, b) => b.finalScore - a.finalScore)
        : null,
  };
}

function sendJson(ws, obj) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

function updateRoomEmptyState(room) {
  const hasAnyConnected = !!room.hostWs || room.players.some((p) => p.connected);
  if (hasAnyConnected) {
    room.emptySince = null;
  } else if (room.emptySince === null) {
    room.emptySince = Date.now();
  }
}

function broadcastRoom(room) {
  room.lastSeq++;
  room.lastActivity = Date.now();
  updateRoomEmptyState(room);
  if (room.hostWs && room.hostWs.readyState === WebSocket.OPEN) {
    sendJson(room.hostWs, buildStateForHost(room));
  }
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      sendJson(p.ws, buildStateForPlayer(room, p));
    }
  }
}

function notifyHost(room, eventObj) {
  if (room.hostWs && room.hostWs.readyState === WebSocket.OPEN) {
    sendJson(room.hostWs, eventObj);
  }
}

function broadcastEvent(room, eventObj) {
  notifyHost(room, eventObj);
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      sendJson(p.ws, eventObj);
    }
  }
}

function rebuildRoomBoard(room) {
  const { tiles, stepMultiplier, finishIndex } = buildBoardTiles(
    room.config.mode,
    room.config.roundsPerTeam,
    room.config.specialTilesEnabled !== false,
    room.config.deckWheelEnabled !== false
  );
  room.boardTiles = tiles;
  room.stepMultiplier = stepMultiplier;
  room.finishIndex = finishIndex;
}

function getEligibleDecks(room) {
  if (room.config.deckWheelEnabled) {
    return DECKS.filter((d) => d.id !== 'modern2000');
  }
  return DECKS;
}

function triggerDeckWheel(room, triggeredByName = 'Szerencsekerék') {
  if (!room.config.deckWheelEnabled) return null;
  const eligible = getEligibleDecks(room);
  const candidates = eligible.filter((d) => d.id !== room.config.deckId);
  const pool = candidates.length > 0 ? candidates : eligible;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const targetIndex = eligible.findIndex((d) => d.id === chosen.id);
  room.config.deckId = chosen.id;
  room.deckTracks = getDeckTracks(chosen.id);
  const event = {
    type: 'WHEEL_SPIN',
    decks: eligible.map((d) => ({ id: d.id, name: d.name, emoji: d.emoji, color: d.color })),
    targetDeckId: chosen.id,
    targetIndex,
    targetName: chosen.name,
    targetEmoji: chosen.emoji,
    triggeredByName,
  };
  room.lastWheelSpin = event;
  broadcastEvent(room, event);
  return chosen;
}

function startNewGame(room) {
  if (room.players.length === 0) {
    return { ok: false, error: 'Legalább 1 játékos csatlakozása szükséges!' };
  }
  if (room.config.deckWheelEnabled && room.config.deckId === 'modern2000') {
    room.config.deckId = 'all';
  }
  room.deckTracks = getDeckTracks(room.config.deckId);
  room.usedTrackIds = new Set();
  rebuildRoomBoard(room);
  room.roundModeQueue = buildRoundModeQueue(room.config.mode, Math.max(10, room.config.roundsPerTeam || 10));
  room.status = 'playing';
  room.phase = 'guessing';
  room.roundIndex = 0;
  room.turnInRound = 0;
  room.timelineTurnCursor = 0;
  room.lastReveal = null;
  room.lastFloatingPop = null;
  room.isDoubleRound = false;
  room.duelists = [];
  room.nextRoundSpecial = null;
  room.lastSpecialEvents = [];

  for (const p of room.players) {
    p.score = 0;
    p.boardPos = 0;
    p.timeline = [];
    p.submission = null;
    if (room.config.mode === 'timeline' || room.config.mode === 'board') {
      const starter = pickNextTrack(room);
      if (starter) {
        p.timeline.push({
          year: starter.year,
          title: starter.title,
          artist: starter.artist,
          accent: starter.accent,
          stacked: [],
        });
      }
    }
  }

  startNextRound(room, true);
  return { ok: true };
}

function isGameFinished(room) {
  if (room.players.length === 0) return true;
  if (room.config.roundsPerTeam === 0) {
    // "Teljes tábla": addig tart, amíg a legjobb játékos vissza nem ér / át nem lépi a START mezőt
    return room.players.some((p) => (p.boardPos || 0) >= BOARD_SIZE);
  }
  if (room.config.roundsPerTeam === -1) {
    // "Teljes pakli": addig tart, amíg az összes kártya ki nem lett húzva a pakliból
    return room.deckTracks.filter((t) => !room.usedTrackIds.has(t.id)).length === 0;
  }
  return room.roundIndex >= room.config.roundsPerTeam;
}

function startNextRound(room, isFirst = false) {
  if (!isFirst) {
    if (room.config.mode === 'target') {
      // Céltábla módban 1 feladat = 1 kör!
      room.turnInRound = 0;
      room.roundIndex++;
    } else {
      // Társasjáték / Idővonal módban 1 kör = minden játékosnak volt egy feladata
      room.turnInRound = (room.turnInRound || 0) + 1;
      if (room.turnInRound >= room.players.length) {
        room.turnInRound = 0;
        room.roundIndex++;
      }
    }
  }

  if (isGameFinished(room)) {
    room.status = 'results';
    room.phase = 'revealed';
    room.isPlaying = false;
    room.currentTrack = null;
    room.roundId = null;
    broadcastRoom(room);
    notifyHost(room, { type: 'AUDIO_COMMAND', command: 'pause' });
    return;
  }

  const nextTrack = pickNextTrack(room);
  if (!nextTrack) {
    room.status = 'results';
    room.phase = 'revealed';
    room.isPlaying = false;
    broadcastRoom(room);
    notifyHost(room, { type: 'AUDIO_COMMAND', command: 'pause' });
    return;
  }

  room.currentTrack = nextTrack;
  room.roundId = randomToken(6);
  room.phase = 'guessing';
  room.lastReveal = null;
  room.lastFloatingPop = null;
  room.lastSpecialEvents = [];
  room.isDoubleRound = false;
  room.duelists = [];

  for (const p of room.players) {
    p.submission = null;
  }

  // Mindig a soron következő játékos bábujának pozíciója határozza meg a mezőt / játékmódot!
  const turnIdx = room.turnInRound % room.players.length;
  const turnPlayer = room.players[turnIdx];
  room.activePlayerId = turnPlayer.id;

  const landedPos = ((Math.max(0, Math.round(turnPlayer.boardPos || 0)) % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  const landedTile = room.boardTiles[landedPos] || room.boardTiles[0];
  room.activeBoardTileIndex = landedTile ? landedTile.index : 0;

  if (room.config.mode === 'timeline') {
    room.roundMode = 'timeline';
  } else if (room.config.mode === 'target') {
    room.roundMode = 'target';
  } else {
    // Társasjáték mód: a soron lévő játékos bábuja dönti el!
    if (room.nextRoundSpecial) {
      const sp = room.nextRoundSpecial;
      room.nextRoundSpecial = null;
      if (sp.kind === 'duel' && room.players.length >= 2) {
        const p1 = room.players.find((p) => p.id === sp.challengerId) || turnPlayer;
        const p2 = room.players.find((p) => p.id === sp.opponentId && p.id !== p1.id) || room.players.find((p) => p.id !== p1.id);
        if (p1 && p2) {
          room.roundMode = 'duel';
          room.duelists = [p1.id, p2.id];
        } else {
          room.roundMode = 'decade';
        }
      } else if (sp.kind === 'double') {
        room.isDoubleRound = true;
        room.roundMode = ['decade', 'target', 'timeline'][Math.floor(Math.random() * 3)];
      } else {
        room.roundMode = 'decade';
      }
    } else if (landedTile && landedTile.kind === 'timeline') {
      room.roundMode = 'timeline';
    } else if (landedTile && landedTile.kind === 'target') {
      room.roundMode = 'target';
    } else if (landedTile && landedTile.kind === 'decade') {
      room.roundMode = 'decade';
    } else if (landedTile && landedTile.kind === 'duel' && room.players.length >= 2) {
      const rivalPool = room.players.filter((p) => p.id !== turnPlayer.id);
      const rival = rivalPool[Math.floor(Math.random() * rivalPool.length)];
      room.roundMode = 'duel';
      room.duelists = [turnPlayer.id, rival.id];
    } else if (landedTile && landedTile.kind === 'double') {
      room.isDoubleRound = true;
      room.roundMode = 'target';
    } else if (landedTile && landedTile.kind === 'wheel' && room.config.deckWheelEnabled) {
      triggerDeckWheel(room, turnPlayer.name);
      // Az új pakliból vegyünk egy friss dalt ehhez a körhöz!
      const fresh = pickNextTrack(room);
      if (fresh) room.currentTrack = fresh;
      room.roundMode = 'decade';
    } else {
      // START / TURBÓ / SZERENCSE mező -> változatos alap mód
      room.roundMode = room.roundModeQueue[(room.roundIndex + turnIdx) % room.roundModeQueue.length] || 'decade';
    }
  }

  room.isPlaying = true;
  broadcastRoom(room);
  notifyHost(room, { type: 'ROUND_STARTED', roundId: room.roundId, roundMode: room.roundMode, autoPlay: true });
}

function checkAutoReveal(room) {
  if (room.status !== 'playing' || room.phase !== 'guessing') return;
  if (room.roundMode === 'timeline') {
    const active = getActivePlayer(room);
    if (active && active.submission !== null) {
      revealCurrentRound(room);
    }
    return;
  }
  if (room.roundMode === 'duel') {
    const duelPlayers = room.players.filter((p) => room.duelists.includes(p.id));
    if (duelPlayers.length > 0 && duelPlayers.every((p) => p.submission !== null)) {
      revealCurrentRound(room);
    }
    return;
  }

  // Közös tippelésnél: ha minden csatlakozott játékos beküldte
  const connected = room.players.filter((p) => p.connected);
  const targetPool = connected.length > 0 ? connected : room.players;
  if (targetPool.length > 0 && targetPool.every((p) => p.submission !== null)) {
    revealCurrentRound(room);
  }
}

function movePlayerSteps(room, player, steps, events, allowTileEffect = true) {
  if (!player || steps === 0) return;
  const oldPos = Math.max(0, Math.round(player.boardPos || 0));
  const newPos = Math.max(0, oldPos + Math.round(steps));
  player.boardPos = newPos;

  // Körbeértünk a START mezőn! (+1 bónusz pont)
  if (steps > 0 && Math.floor(newPos / BOARD_SIZE) > Math.floor(oldPos / BOARD_SIZE)) {
    player.score += 1;
    events.push({
      kind: 'start_pass',
      icon: '🏁',
      title: 'Körbeértél a START-on!',
      text: `${player.name} átlépte a START mezőt (+1 bónusz pont!)`,
      color: '#12D6A0',
    });
  }

  if (!allowTileEffect || room.config.mode !== 'board' || !room.config.specialTilesEnabled) return;
  const landed = room.boardTiles[newPos % BOARD_SIZE];
  if (!landed) return;

  if (landed.kind === 'wheel' && room.config.deckWheelEnabled) {
    const chosen = triggerDeckWheel(room, player.name);
    if (chosen) {
      events.push({
        kind: 'wheel',
        icon: '🎡',
        title: 'PAKLIVÁLTÓ SZERENCSEKERÉK!',
        text: `${player.name} új paklit pörgetett: ${chosen.emoji} ${chosen.name}!`,
        color: '#FFD43B',
      });
    }
  } else if (landed.kind === 'duel' && room.players.length >= 2) {
    const others = room.players.filter((o) => o.id !== player.id);
    const rival = others[Math.floor(Math.random() * others.length)];
    room.nextRoundSpecial = { kind: 'duel', challengerId: player.id, opponentId: rival.id };
    events.push({
      kind: 'duel',
      icon: '⚔️',
      title: 'KÖVETKEZŐ KÖR: PÁRBAJ!',
      text: `${player.name} ⚔️ ${rival.name}! Nyertes: +2 lépés, vesztes: -1 lépés!`,
      color: '#FF7F2A',
    });
  } else if (landed.kind === 'double') {
    room.nextRoundSpecial = { kind: 'double' };
    events.push({
      kind: 'double',
      icon: '⚡',
      title: 'DUPLA KÖR JÖN!',
      text: `${player.name} elindította a 2× PONT & 2× LÉPÉS kört!`,
      color: '#FF4F7B',
    });
  } else if (landed.kind === 'turbo') {
    player.boardPos += 1;
    events.push({
      kind: 'turbo',
      icon: '🚀',
      title: 'TURBÓ MEZŐ!',
      text: `${player.name} extra lendületet kapott (+1 lépés előre)!`,
      color: '#FF9F1C',
    });
  } else if (landed.kind === 'mystery') {
    const cards = [
      { id: 'tail', title: 'Hátszél!', fn: () => { player.boardPos += 2; return `${player.name} +2 extra lépést kap előre!`; } },
      { id: 'time', title: 'Időgép bónusz!', fn: () => { player.score += 1; return `${player.name} +1 bónusz pontot kapott!`; } },
      { id: 'dj', title: 'DJ Bónusz!', fn: () => { room.players.forEach((p) => { p.boardPos = (p.boardPos || 0) + 1; }); return 'Minden játékos +1 lépést lépett előre!'; } },
      { id: 'slip', title: 'Csúszós bakelit!', fn: () => { player.boardPos = Math.max(0, (player.boardPos || 0) - 1); return `${player.name} 1 mezőt visszacsúszott!`; } },
    ];
    if (room.config.deckWheelEnabled) {
      cards.push({
        id: 'wheel',
        title: 'Bakelit-csere!',
        fn: () => {
          const ch = triggerDeckWheel(room, player.name);
          return ch ? `Új pakli kipörgetve: ${ch.emoji} ${ch.name}!` : 'Pakli változatlan maradt.';
        },
      });
    }
    const picked = cards[Math.floor(Math.random() * cards.length)];
    events.push({
      kind: 'mystery',
      icon: '🎲',
      title: `SZERENCSE: ${picked.title}`,
      text: picked.fn(),
      color: '#00C2A8',
    });
  }
}

function revealCurrentRound(room) {
  if (room.status !== 'playing' || room.phase !== 'revealed' || !room.currentTrack) {
    if (!room.currentTrack || room.status !== 'playing') return;
  } else {
    return;
  }

  room.phase = 'revealed';
  const track = room.currentTrack;
  const actualYear = track.year;
  const mult = room.isDoubleRound ? 2 : 1;
  const specialEvents = [];

  if (room.roundMode === 'duel') {
    const duelPlayers = room.players.filter((p) => room.duelists.includes(p.id));
    const entries = duelPlayers.map((p) => {
      const guess = p.submission && typeof p.submission.year === 'number' ? p.submission.year : null;
      const diff = guess === null ? Infinity : Math.abs(guess - actualYear);
      return { player: p, guess, diff };
    });
    const finiteDiffs = entries.filter((e) => Number.isFinite(e.diff)).map((e) => e.diff);
    const minDiff = finiteDiffs.length > 0 ? Math.min(...finiteDiffs) : Infinity;
    const winners = Number.isFinite(minDiff) ? entries.filter((e) => e.diff === minDiff).map((e) => e.player) : [];
    const losers = entries.filter((e) => e.diff > minDiff).map((e) => e.player);

    if (winners.length === 1 && losers.length === 1) {
      winners[0].score += 2;
      movePlayerSteps(room, winners[0], 2, specialEvents, true);
      losers[0].score = Math.max(0, losers[0].score - 0);
      movePlayerSteps(room, losers[0], -1, specialEvents, false);
    } else if (winners.length >= 2) {
      winners.forEach((w) => {
        w.score += 1;
        movePlayerSteps(room, w, 1, specialEvents, false);
      });
    }

    const wNames = winners.map((w) => w.name).join(', ');
    room.lastReveal = {
      roundMode: 'duel',
      actualYear,
      title: track.title,
      artist: track.artist,
      verdictText: winners.length === 1 ? `PÁRBAJ GYŐZTES: ${wNames}!` : 'PÁRBAJ DÖNTETLEN!',
      stripeColor: '#FF7F2A',
      detailsText:
        winners.length === 1 && losers.length === 1
          ? `${winners[0].name} (+2 lépés) vs. ${losers[0].name} (-1 lépés)`
          : `Döntetlen! (+1 lépés)`,
      winners: winners.map((w) => ({ id: w.id, name: w.name, color: w.color, share: winners.length === 1 ? 2 : 1 })),
      entries: entries.map((e) => ({
        id: e.player.id,
        name: e.player.name,
        color: e.player.color,
        guess: e.guess,
        diff: Number.isFinite(e.diff) ? e.diff : null,
        correct: e.diff === minDiff && Number.isFinite(minDiff),
      })),
    };
    room.lastFloatingPop = {
      text: winners.length === 1 ? `⚔️ ${winners[0].name} +2!` : '⚔️ DÖNTETLEN!',
      color: winners[0] ? winners[0].color : '#FF7F2A',
      sound: 'correct',
      confetti: winners.length > 0,
    };
  } else if (room.roundMode === 'timeline') {
    const player = getActivePlayer(room);
    let isCorrect = false;
    let choiceText = 'Nincs tipp';

    const curDeck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
    const { minYear: dMinY, maxYear: dMaxY } = getDeckYearRange(curDeck);
    if (player && player.submission) {
      const sub = player.submission;
      if (sub.choiceType === 'same') {
        const target = player.timeline[sub.index];
        choiceText = target ? `= ${target.year}` : 'Azonos év';
        if (target && target.year === actualYear) {
          isCorrect = true;
          target.stacked = target.stacked || [];
          target.stacked.push({
            year: actualYear,
            title: track.title,
            artist: track.artist,
          });
        }
      } else if (sub.choiceType === 'gap') {
        const idx = Math.max(0, Math.min(player.timeline.length, Number(sub.index) || 0));
        const left = idx > 0 ? player.timeline[idx - 1].year : -Infinity;
        const right = idx < player.timeline.length ? player.timeline[idx].year : Infinity;
        const leftLabel = Number.isFinite(left) ? left : String(dMinY);
        const rightLabel = Number.isFinite(right) ? right : String(dMaxY);
        choiceText = `${leftLabel}–${rightLabel} közé`;
        if (actualYear >= left && actualYear <= right) {
          isCorrect = true;
          player.timeline.splice(idx, 0, {
            year: actualYear,
            title: track.title,
            artist: track.artist,
            accent: track.accent,
            stacked: [],
          });
        }
      }
    }

    if (isCorrect && player) {
      player.score += 1 * mult;
      movePlayerSteps(room, player, 1 * mult, specialEvents, true);
    }

    room.lastReveal = {
      roundMode: 'timeline',
      actualYear,
      title: track.title,
      artist: track.artist,
      isCorrect,
      verdictText: isCorrect ? `HELYES! ✓${mult > 1 ? ' (2×!)' : ''}` : 'NEM TALÁLT ✕',
      stripeColor: isCorrect ? '#12D6A0' : '#FF4F7B',
      detailsText: player
        ? isCorrect
          ? `${player.name}: +${mult} kártya / lépés!`
          : `${player.name} (${choiceText}) • Nincs pont`
        : `Valós év: ${actualYear}`,
      activePlayerId: player ? player.id : null,
      activePlayerName: player ? player.name : null,
      winners: isCorrect && player ? [{ id: player.id, name: player.name, color: player.color, share: mult }] : [],
      entries: player
        ? [{ id: player.id, name: player.name, color: player.color, choiceText, correct: isCorrect }]
        : [],
    };
    room.lastFloatingPop = isCorrect && player
      ? { text: mult > 1 ? '+2 DUPLA! 🎉' : '+1 KÁRTYA! 🎉', color: player.color, sound: 'correct', confetti: true }
      : { text: 'HOPPÁ! ✕', color: '#FF4F7B', sound: 'wrong', confetti: false };
  } else if (room.roundMode === 'target') {
    const entries = room.players.map((p) => {
      const guess = p.submission && typeof p.submission.year === 'number' ? p.submission.year : null;
      const diff = guess === null ? Infinity : Math.abs(guess - actualYear);
      return { player: p, guess, diff };
    });
    const finiteDiffs = entries.filter((e) => Number.isFinite(e.diff)).map((e) => e.diff);
    const minDiff = finiteDiffs.length > 0 ? Math.min(...finiteDiffs) : Infinity;
    const winners = Number.isFinite(minDiff)
      ? entries.filter((e) => e.diff === minDiff).map((e) => e.player)
      : [];
    const share = winners.length > 0 ? (1 * mult) / winners.length : 0;
    for (let i = 0; i < winners.length; i++) {
      const w = winners[i];
      w.score += share;
      movePlayerSteps(room, w, Math.max(1, Math.round(share)), specialEvents, i === 0);
    }

    const winnerNames = winners.map((w) => w.name).join(', ');
    room.lastReveal = {
      roundMode: 'target',
      actualYear,
      title: track.title,
      artist: track.artist,
      verdictText:
        winners.length === 0
          ? 'NINCS TIPP'
          : room.players.length === 1
          ? minDiff === 0
            ? 'TELITALÁLAT!'
            : `±${minDiff} ÉV`
          : winners.length > 1
          ? 'HOLTVERSENY!'
          : 'KÖRGYŐZTES!',
      stripeColor: '#FFD43B',
      detailsText:
        winners.length === 0
          ? `Valós év: ${actualYear}`
          : `${winnerNames} (+${formatScore(share)} pont)`,
      minDiff: Number.isFinite(minDiff) ? minDiff : null,
      winners: winners.map((w) => ({ id: w.id, name: w.name, color: w.color, share })),
      entries: entries
        .sort((a, b) => a.diff - b.diff)
        .map((e) => ({
          id: e.player.id,
          name: e.player.name,
          color: e.player.color,
          guess: e.guess,
          diff: Number.isFinite(e.diff) ? e.diff : null,
          correct: e.diff === minDiff && Number.isFinite(minDiff),
          share: e.diff === minDiff && Number.isFinite(minDiff) ? share : 0,
        })),
    };
    room.lastFloatingPop =
      winners.length > 0
        ? {
            text:
              room.players.length === 1
                ? minDiff === 0
                  ? 'TELITALÁLAT! 🎯'
                  : `±${minDiff} ÉV`
                : winners.length > 1
                ? `+${formatScore(share)} PONT!`
                : mult > 1
                ? '+2 DUPLA! 🎯'
                : '+1 PONT! 🎯',
            color: winners[0].color,
            sound: 'correct',
            confetti: true,
          }
        : { text: 'NINCS TIPP', color: '#FF4F7B', sound: 'wrong', confetti: false };
  } else {
    // ÉVTIZED TIPPELÉS
    const curDeck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
    const correctDecade = getDecadeForYear(actualYear);
    const decadeInfo = getDecadeInfo(correctDecade, curDeck);
    const winners = [];
    const entries = room.players.map((p) => {
      const guess = p.submission && typeof p.submission.decade === 'number' ? p.submission.decade : null;
      const correct = guess === correctDecade;
      if (correct) {
        p.score += 1 * mult;
        winners.push(p);
      }
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        guess,
        guessLabel: guess !== null ? getDecadeInfo(guess, curDeck).label : '—',
        correct,
        share: correct ? mult : 0,
      };
    });
    winners.forEach((w, i) => movePlayerSteps(room, w, 1 * mult, specialEvents, i === 0));

    room.lastReveal = {
      roundMode: 'decade',
      actualYear,
      correctDecade,
      correctDecadeLabel: decadeInfo.label,
      title: track.title,
      artist: track.artist,
      verdictText: `${decadeInfo.label}!${mult > 1 ? ' (2×!)' : ''}`,
      stripeColor: '#9B5DE5',
      detailsText:
        winners.length > 0
          ? `${winners.map((w) => w.name).join(', ')} (+${mult} pont!)`
          : `Helyes: ${decadeInfo.label} (${actualYear})`,
      winners: winners.map((w) => ({ id: w.id, name: w.name, color: w.color, share: mult })),
      entries,
    };
    room.lastFloatingPop =
      winners.length > 0
        ? { text: mult > 1 ? '+2 DUPLA! 📅' : '+1 PONT! 📅', color: winners[0].color, sound: 'correct', confetti: true }
        : { text: `${decadeInfo.label}!`, color: '#9B5DE5', sound: 'wrong', confetti: false };
  }

  room.lastSpecialEvents = specialEvents;
  broadcastRoom(room);
}

/*************************************************************************
 * HTTP & STATIKUS FÁJL KISZOLGÁLÁS
 *************************************************************************/
function sendFileWithRange(req, res, filePath, contentType) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Nem található');
      return;
    }

    const total = stat.size;
    const isAudio = /^audio\//.test(contentType);
    const range = req.headers.range;
    const baseHeaders = {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': isAudio ? 'bytes' : 'none',
      'Cache-Control': isAudio ? 'no-store' : filePath.includes('node_modules') ? 'public, max-age=86400' : 'no-cache',
    };

    if (range && isAudio) {
      const m = range.match(/bytes=(\d*)-(\d*)/);
      if (m) {
        let start;
        let end;
        if (m[1] === '' && m[2] !== '') {
          // Suffix range: bytes=-500
          const suffix = parseInt(m[2], 10);
          start = Math.max(0, total - suffix);
          end = total - 1;
        } else {
          start = m[1] ? parseInt(m[1], 10) : 0;
          end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
        }
        if (isNaN(start) || isNaN(end) || start >= total || end >= total || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}`, 'Access-Control-Allow-Origin': '*' });
          res.end();
          return;
        }
        res.writeHead(206, {
          ...baseHeaders,
          'Access-Control-Allow-Origin': '*',
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': end - start + 1,
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      ...baseHeaders,
      ...(isAudio ? { 'Access-Control-Allow-Origin': '*' } : {}),
      'Content-Length': total,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

function safeServeStatic(req, res, baseDir, relPath) {
  const cleanRel = decodeURIComponent(relPath.split('?')[0]).replace(/^\/+/, '');
  const fullPath = path.normalize(path.join(baseDir, cleanRel));
  if (!fullPath.startsWith(baseDir + path.sep) && fullPath !== baseDir) {
    res.writeHead(403);
    res.end('Tiltott útvonal');
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  sendFileWithRange(req, res, fullPath, contentType);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = stripBasePrefix(reqUrl.pathname);

  // Egyszerű CORS fejléc API végpontokhoz
  if (pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
  }

  // API: Szerkesztő (GM kód védett!)
  if (pathname.startsWith('/api/editor/')) {
    const handled = await editorModule.handleRequest(req, res, reqUrl, pathname);
    if (handled) return;
  }

  // API: Alapinfo a QR fallbackhez és paklikhoz (dal adatok nélkül!)
  if (pathname === '/api/info') {
    const lanIps = getLanAddresses();
    const portSuffix = PORT === 80 ? '' : `:${PORT}`;
    const localRemoteUrl = lanIps.length > 0
      ? `http://${lanIps[0]}${portSuffix}/daltipp/daltipp_remote`
      : `http://localhost${portSuffix}/daltipp/daltipp_remote`;
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        publicRemoteUrl: PUBLIC_REMOTE_URL,
        localRemoteUrl,
        lanIps,
        port: PORT,
        decks: getDeckCounts(),
        decades: DECADES,
      })
    );
    return;
  }

  // API: QR kód SVG generátor
  if (pathname === '/api/qr') {
    const text = reqUrl.searchParams.get('text') || PUBLIC_REMOTE_URL;
    if (text.length > 500) {
      res.writeHead(400);
      res.end('Túl hosszú URL');
      return;
    }
    try {
      const svg = await QRCode.toString(text, {
        type: 'svg',
        margin: 1,
        width: 280,
        color: { dark: '#171717', light: '#FFFFFF' },
      });
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      });
      res.end(svg);
    } catch (err) {
      res.writeHead(500);
      res.end('QR hiba');
    }
    return;
  }

  // API: Nyitott online multiplayer szobák listája
  if (pathname === '/api/rooms') {
    const list = [];
    for (const room of rooms.values()) {
      if (room.roomType !== 'online') continue;
      if (room.players.length === 0) continue;
      const deck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
      const hostPlayer = room.players.find((p) => p.isGm) || room.players[0];
      list.push({
        code: room.code,
        hostName: hostPlayer ? hostPlayer.name : 'Host',
        playerCount: room.players.filter((p) => p.connected).length,
        totalPlayers: room.players.length,
        status: room.status,
        mode: room.config.mode,
        deckName: deck.name,
      });
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ rooms: list }));
    return;
  }

  // API: Spoiler-mentes audio stream csak az aktuális körhöz
  const audioMatch = pathname.match(/^\/api\/audio\/([A-Z0-9]+)\/([a-f0-9]+)$/i);
  if (audioMatch) {
    const room = rooms.get(audioMatch[1].toUpperCase());
    const roundId = audioMatch[2];
    if (!room || !room.currentTrack || room.roundId !== roundId) {
      res.writeHead(404);
      res.end('Audio nem elérhető');
      return;
    }
    const localPath = resolveLocalAudioPath(room.currentTrack.previewUrl);
    if (!localPath) {
      res.writeHead(404);
      res.end('Helyi fájl nem található');
      return;
    }
    const ext = path.extname(localPath).toLowerCase();
    sendFileWithRange(req, res, localPath, MIME_TYPES[ext] || 'audio/mpeg');
    return;
  }

  // Healthcheck
  if (pathname === '/health' || pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  // Remote telefonos oldal
  if (pathname === '/daltipp_remote' || pathname === '/daltipp_remote/') {
    sendFileWithRange(req, res, path.join(ROOT_DIR, 'daltipp_remote', 'index.html'), 'text/html; charset=utf-8');
    return;
  }
  if (pathname.startsWith('/daltipp_remote/')) {
    safeServeStatic(req, res, path.join(ROOT_DIR, 'daltipp_remote'), pathname.slice('/daltipp_remote/'.length));
    return;
  }

  // Three.js helyi kiszolgálás (offline működéshez!)
  if (pathname.startsWith('/vendor/three/')) {
    safeServeStatic(req, res, THREE_DIR, pathname.slice('/vendor/three/'.length));
    return;
  }

  // Saját JS modulok
  if (pathname.startsWith('/js/')) {
    safeServeStatic(req, res, path.join(ROOT_DIR, 'js'), pathname.slice('/js/'.length));
    return;
  }

  // Reklámfilm / demó animáció render oldal (/daltipp/render és /render)
  if (pathname === '/render' || pathname === '/render/' || pathname === '/render.html') {
    sendFileWithRange(req, res, path.join(ROOT_DIR, 'render.html'), 'text/html; charset=utf-8');
    return;
  }

  // Pakli- és zeneszerkesztő oldal (/daltipp/szerkeszto és /szerkeszto)
  if (pathname === '/szerkeszto' || pathname === '/szerkeszto/' || pathname === '/szerkeszto.html') {
    sendFileWithRange(req, res, path.join(ROOT_DIR, 'szerkeszto.html'), 'text/html; charset=utf-8');
    return;
  }

  // TV / Projektor főoldal
  if (pathname === '/' || pathname === '/index.html') {
    sendFileWithRange(req, res, path.join(ROOT_DIR, 'index.html'), 'text/html; charset=utf-8');
    return;
  }

  // Tiltjuk a catalog.json közvetlen letöltését a spoiler-védelem érdekében
  if (pathname === '/music/catalog.json') {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Hozzáférés letiltva (spoiler-védelem)' }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 — Az oldal nem található');
});

/*************************************************************************
 * WEBSOCKET SZINKRONIZÁCIÓ (/ws és /daltipp_remote/ws)
 *************************************************************************/
const wss = new WebSocket.Server({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const p = stripBasePrefix(reqUrl.pathname);
    if (p === '/ws' || p === '/daltipp_remote/ws' || p === '/daltipp_remote/ws/') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

function isAuthorizedGmOrHost(ws) {
  if (!ws._session) return false;
  if (ws._session.kind === 'host') return true;
  if (ws._session.kind === 'player' && ws._session.player && ws._session.player.isGm) return true;
  return false;
}

wss.on('connection', (ws) => {
  ws._session = null;
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    // 1. HOST: Local TV szoba létrehozása vagy visszavétele
    if (msg.type === 'HOST_CREATE') {
      let room = null;
      if (msg.roomCode && msg.hostToken) {
        const existing = rooms.get(String(msg.roomCode).toUpperCase());
        if (existing && existing.hostToken === msg.hostToken) {
          room = existing;
        }
      }
      if (!room) {
        room = createRoom(msg.preferredCode || null, msg.roomType === 'online' ? 'online' : 'local');
      }
      if (room.hostWs && room.hostWs !== ws) {
        try { room.hostWs.close(); } catch {}
      }
      room.hostWs = ws;
      ws._session = { kind: 'host', room };
      sendJson(ws, {
        type: 'HOST_READY',
        roomCode: room.code,
        roomType: room.roomType,
        hostToken: room.hostToken,
      });
      broadcastRoom(room);
      return;
    }

    // 1b. ONLINE MULTIPLAYER: Új online szoba létrehozása és belépés GM/játékosként
    if (msg.type === 'ONLINE_CREATE') {
      const room = createRoom(msg.preferredCode || null, 'online');
      const creator = {
        id: randomToken(6),
        sessionToken: randomToken(16),
        name: sanitizeName(msg.name, 'Host'),
        color: sanitizeColor(msg.color, 0),
        isGm: true,
        connected: true,
        score: 0,
        timeline: [],
        submission: null,
        ws,
        joinedAt: Date.now(),
      };
      room.players.push(creator);
      ws._session = { kind: 'player', room, player: creator };
      sendJson(ws, {
        type: 'JOIN_OK',
        roomType: 'online',
        roomCode: room.code,
        playerId: creator.id,
        sessionToken: creator.sessionToken,
        isGm: true,
        name: creator.name,
        color: creator.color,
      });
      broadcastRoom(room);
      return;
    }

    // 2. REMOTE: Csatlakozás vagy újracsatlakozás (GM kód szerveroldali ellenőrzésével!)
    if (msg.type === 'PLAYER_JOIN') {
      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'ERROR', code: 'ROOM_NOT_FOUND', message: `A "${code}" szoba nem található!` });
        return;
      }

      const incomingToken = typeof msg.sessionToken === 'string' ? msg.sessionToken : '';
      if (incomingToken && room.kickedTokens.has(incomingToken)) {
        sendJson(ws, { type: 'KICKED', message: 'A játékvezető eltávolított a szobából.' });
        return;
      }

      // Újracsatlakozás meglévő tokennel
      let player = incomingToken ? room.players.find((p) => p.sessionToken === incomingToken) : null;

      if (player) {
        // Ha a név/szín frissült csatlakozáskor
        if (msg.name) player.name = sanitizeName(msg.name, player.name);
        if (msg.color) player.color = sanitizeColor(msg.color);
        if (msg.role === 'gm' && !player.isGm) {
          const expected = getExpectedGmCode();
          if (String(msg.gmCode || '').trim() !== expected) {
            sendJson(ws, {
              type: 'ERROR',
              code: 'BAD_GM_CODE',
              message: 'Hibás játékvezetői kód!',
            });
            return;
          }
          player.isGm = true;
        }
        player.connected = true;
        if (player.ws && player.ws !== ws) {
          try { player.ws.close(); } catch {}
        }
        player.ws = ws;
      } else {
        // Új játékos
        if (room.players.length >= 12) {
          sendJson(ws, { type: 'ERROR', code: 'ROOM_FULL', message: 'A szoba megtelt (max. 12 játékos).' });
          return;
        }
        const wantsGm = room.roomType === 'online' ? false : msg.role === 'gm';
        if (msg.role === 'gm' && room.roomType !== 'online') {
          const expected = getExpectedGmCode();
          if (String(msg.gmCode || '').trim() !== expected) {
            sendJson(ws, {
              type: 'ERROR',
              code: 'BAD_GM_CODE',
              message: 'Hibás játékvezetői kód!',
            });
            return;
          }
        }
        // Online szobában opcionálisan a mai GM kóddal átvehető extra GM jog
        let onlineGmGrant = false;
        if (room.roomType === 'online' && msg.role === 'gm' && msg.gmCode) {
          if (String(msg.gmCode).trim() === getExpectedGmCode()) {
            onlineGmGrant = true;
          }
        }

        const newPlayer = {
          id: randomToken(6),
          sessionToken: randomToken(16),
          name: sanitizeName(msg.name, `${room.players.length + 1}. Játékos`),
          color: sanitizeColor(msg.color, room.players.length),
          isGm: wantsGm || onlineGmGrant,
          connected: true,
          score: 0,
          timeline: [],
          submission: null,
          ws,
          joinedAt: Date.now(),
        };

        // Ha játék közben csatlakozik, kap egy kezdő kártyát idővonalhoz
        if (room.status === 'playing' && (room.config.mode === 'timeline' || room.config.mode === 'board')) {
          const starter = pickNextTrack(room);
          if (starter) {
            newPlayer.timeline.push({
              year: starter.year,
              title: starter.title,
              artist: starter.artist,
              accent: starter.accent,
              stacked: [],
            });
          }
        }

        room.players.push(newPlayer);
        player = newPlayer;
        notifyHost(room, {
          type: 'PLAYER_JOINED',
          player: { id: player.id, name: player.name, color: player.color, isGm: player.isGm },
        });
      }

      ws._session = { kind: 'player', room, player };
      sendJson(ws, {
        type: 'JOIN_OK',
        roomType: room.roomType,
        roomCode: room.code,
        playerId: player.id,
        sessionToken: player.sessionToken,
        isGm: player.isGm,
        name: player.name,
        color: player.color,
      });
      broadcastRoom(room);
      return;
    }

    // Innentől érvényes session szükséges
    if (!ws._session || !ws._session.room) {
      sendJson(ws, { type: 'ERROR', code: 'NOT_JOINED', message: 'Előbb csatlakozz egy szobához!' });
      return;
    }

    const { room } = ws._session;
    const player = ws._session.player || null;

    // 3. JÁTÉKOS: Tipp beküldése
    if (msg.type === 'SUBMIT_GUESS') {
      if (!player) return;
      if (!canPlayerSubmit(room, player)) {
        sendJson(ws, { type: 'ERROR', code: 'CANNOT_SUBMIT', message: 'Most nem tudsz tippet beküldeni.' });
        return;
      }
      if (msg.roundId !== room.roundId) {
        sendJson(ws, { type: 'ERROR', code: 'STALE_ROUND', message: 'Ez a kör már véget ért.' });
        return;
      }

      if (room.roundMode === 'decade') {
        const dec = parseInt(msg.decade, 10);
        const curDeck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
        const { decades: allowedDecades } = getDecadesForDeck(curDeck);
        const match = allowedDecades.find((d) => d.id === dec);
        if (!match) {
          sendJson(ws, { type: 'ERROR', code: 'BAD_DECADE', message: 'Érvénytelen évtized!' });
          return;
        }
        player.submission = { mode: 'decade', decade: dec, at: Date.now() };
      } else if (room.roundMode === 'target' || room.roundMode === 'duel') {
        const curDeck = DECKS.find((d) => d.id === room.config.deckId) || DECKS[0];
        const { minYear, maxYear } = getDeckYearRange(curDeck);
        const mid = Math.round((minYear + maxYear) / 2);
        const rawY = parseInt(msg.year, 10);
        const year = Math.max(minYear, Math.min(maxYear, Number.isFinite(rawY) ? rawY : mid));
        player.submission = { mode: room.roundMode, year, at: Date.now() };
      } else if (room.roundMode === 'timeline') {
        const choiceType = msg.choiceType === 'same' ? 'same' : 'gap';
        const maxIdx = choiceType === 'same' ? Math.max(0, player.timeline.length - 1) : player.timeline.length;
        const idx = Math.max(0, Math.min(maxIdx, parseInt(msg.index, 10) || 0));
        player.submission = { mode: 'timeline', choiceType, index: idx, at: Date.now() };
      }

      sendJson(ws, { type: 'SUBMIT_ACK', roundId: room.roundId, submission: player.submission });
      broadcastEvent(room, { type: 'SFX', sound: 'click' });
      broadcastRoom(room);
      checkAutoReveal(room);
      return;
    }

    // 3b. JÁTÉKOS: Önkéntes kilépés a szobából (visszalépés a belépő képernyőre)
    if (msg.type === 'PLAYER_LEAVE') {
      if (!player) return;
      const idx = room.players.findIndex((p) => p.id === player.id);
      if (idx !== -1) {
        room.players.splice(idx, 1);
      }
      ws._session = null;
      sendJson(ws, { type: 'LEAVE_OK' });
      if (room.activePlayerId === player.id) {
        room.activePlayerId = room.players.length > 0 ? room.players[0].id : null;
      }
      if (room.turnInRound >= room.players.length && room.players.length > 0) {
        room.turnInRound = 0;
      }
      broadcastRoom(room);
      if (room.status === 'playing' && room.phase === 'guessing') {
        checkAutoReveal(room);
      }
      return;
    }

    // 4. HOST AUDIO ÁLLAPOT JELENTÉS
    if (msg.type === 'HOST_AUDIO_STATE') {
      if (ws._session.kind !== 'host') return;
      room.isPlaying = !!msg.isPlaying;
      if (typeof msg.volume === 'number' && Number.isFinite(msg.volume)) {
        room.audioVolume = Math.max(0, Math.min(1, msg.volume));
      }
      broadcastRoom(room);
      return;
    }

    // 5. JÁTÉKVEZETŐI / HOST MŰVELETEK (szigorúan hitelesítve!)
    const gmOnlyTypes = new Set([
      'SET_CONFIG',
      'SELECT_MODE',
      'START_GAME',
      'KICK_PLAYER',
      'AUDIO_CONTROL',
      'REVEAL_ROUND',
      'NEXT_ROUND',
      'RETURN_LOBBY',
      'SPIN_DECK_WHEEL',
    ]);

    if (gmOnlyTypes.has(msg.type)) {
      if (!isAuthorizedGmOrHost(ws)) {
        sendJson(ws, { type: 'ERROR', code: 'FORBIDDEN', message: 'Ehhez játékvezetői jogosultság kell!' });
        return;
      }

      if (msg.type === 'SET_CONFIG' || msg.type === 'SELECT_MODE') {
        if (msg.mode && ['board', 'timeline', 'target'].includes(msg.mode)) {
          room.config.mode = msg.mode;
        }
        if (typeof msg.deckWheelEnabled === 'boolean') {
          room.config.deckWheelEnabled = msg.deckWheelEnabled;
        }
        if (typeof msg.specialTilesEnabled === 'boolean') {
          room.config.specialTilesEnabled = msg.specialTilesEnabled;
        }
        if (msg.deckId && DECKS.some((d) => d.id === msg.deckId)) {
          if (room.config.deckWheelEnabled && msg.deckId === 'modern2000') {
            sendJson(ws, {
              type: 'ERROR',
              code: 'DECK_NOT_ALLOWED',
              message: 'Paklicsere módban a 2000-től napjainkig pakli nem választható!',
            });
          } else {
            room.config.deckId = msg.deckId;
          }
        }
        // Ha bekapcsolták a paklicserét és épp modern2000 volt aktív, váltsunk 'all'-ra
        if (room.config.deckWheelEnabled && room.config.deckId === 'modern2000') {
          room.config.deckId = 'all';
        }
        if (msg.roundsPerTeam !== undefined) {
          const r = parseInt(msg.roundsPerTeam, 10);
          if ([-1, 0, 5, 8, 10, 15].includes(r)) room.config.roundsPerTeam = r;
        }
        rebuildRoomBoard(room);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'SPIN_DECK_WHEEL') {
        if (room.config.deckWheelEnabled) {
          triggerDeckWheel(room, player ? player.name : 'Játékvezető');
          broadcastRoom(room);
        }
        return;
      }

      if (msg.type === 'START_GAME') {
        const resStart = startNewGame(room);
        if (!resStart.ok) {
          sendJson(ws, { type: 'ERROR', code: 'START_FAILED', message: resStart.error });
        }
        return;
      }

      if (msg.type === 'KICK_PLAYER') {
        const targetId = String(msg.targetPlayerId || '');
        const idx = room.players.findIndex((p) => p.id === targetId);
        if (idx === -1) return;
        const [removed] = room.players.splice(idx, 1);
        room.kickedTokens.add(removed.sessionToken);
        if (removed.ws && removed.ws.readyState === WebSocket.OPEN) {
          sendJson(removed.ws, { type: 'KICKED', message: 'A játékvezető eltávolított a szobából.' });
          try { removed.ws.close(); } catch {}
        }
        if (room.activePlayerId === removed.id) {
          room.activePlayerId = room.players.length > 0 ? room.players[0].id : null;
        }
        notifyHost(room, { type: 'PLAYER_KICKED', name: removed.name });
        broadcastRoom(room);
        if (room.status === 'playing' && room.phase === 'guessing') {
          checkAutoReveal(room);
        }
        return;
      }

      if (msg.type === 'AUDIO_CONTROL') {
        const cmd = String(msg.command || '');
        if (['play', 'pause', 'toggle', 'restart'].includes(cmd)) {
          notifyHost(room, { type: 'AUDIO_COMMAND', command: cmd });
        } else if (cmd === 'volume' && typeof msg.value === 'number') {
          const v = Math.max(0, Math.min(1, msg.value));
          room.audioVolume = v;
          notifyHost(room, { type: 'AUDIO_COMMAND', command: 'volume', value: v });
          broadcastRoom(room);
        }
        return;
      }

      if (msg.type === 'REVEAL_ROUND') {
        if (room.status === 'playing' && room.phase === 'guessing') {
          revealCurrentRound(room);
        }
        return;
      }

      if (msg.type === 'NEXT_ROUND') {
        if (room.status === 'playing' && room.phase === 'revealed') {
          startNextRound(room, false);
        }
        return;
      }

      if (msg.type === 'RETURN_LOBBY') {
        room.status = 'lobby';
        room.phase = 'guessing';
        room.currentTrack = null;
        room.roundId = null;
        room.lastReveal = null;
        room.isPlaying = false;
        rebuildRoomBoard(room);
        notifyHost(room, { type: 'AUDIO_COMMAND', command: 'pause' });
        broadcastRoom(room);
        return;
      }
    }
  });

  ws.on('close', () => {
    const sess = ws._session;
    if (!sess || !sess.room) return;
    if (sess.kind === 'host' && sess.room.hostWs === ws) {
      sess.room.hostWs = null;
      updateRoomEmptyState(sess.room);
    } else if (sess.kind === 'player' && sess.player && sess.player.ws === ws) {
      sess.player.connected = false;
      sess.player.ws = null;
      updateRoomEmptyState(sess.room);
      broadcastRoom(sess.room);
    }
  });
});

// Keep-alive ping 25 mp-enként
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) {
      ws.terminate();
      return;
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

// Üres szobák takarítása:
// - ONLINE szobák: 3 perc üresedés után automatikusan törlődnek!
// - LOCAL szobák: 6 óra inaktivitás után törlődnek.
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  const onlineEmptyLimit = 3 * 60 * 1000;
  const localIdleLimit = 6 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    const isEmpty = !room.hostWs && room.players.every((p) => !p.connected);
    if (!isEmpty) {
      room.emptySince = null;
      continue;
    }
    if (room.emptySince === null) room.emptySince = now;
    if (room.roomType === 'online' && now - room.emptySince >= onlineEmptyLimit) {
      rooms.delete(code);
      console.log(`[Room] Online üres szoba automatikusan törölve (3 perc): ${code}`);
    } else if (room.roomType !== 'online' && now - room.lastActivity >= localIdleLimit) {
      rooms.delete(code);
      console.log(`[Room] Inaktív local szoba törölve: ${code}`);
    }
  }
}, 15 * 1000);

wss.on('close', () => {
  clearInterval(heartbeat);
  clearInterval(cleanupInterval);
});

server.listen(PORT, HOST, () => {
  const lans = getLanAddresses();
  const portSuffix = PORT === 80 ? '' : `:${PORT}`;
  console.log('═══════════════════════════════════════════════════════');
  console.log('  DALTIPP TABLE — 3D Társasjáték & WebSocket Szerver');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`  TV / Projektor host:  http://localhost${portSuffix}/daltipp`);
  if (lans.length > 0) {
    console.log(`  Helyi LAN host:       http://${lans[0]}${portSuffix}/daltipp`);
    console.log(`  Telefonos (LAN):      http://${lans[0]}${portSuffix}/daltipp/daltipp_remote`);
  }
  console.log(`  Publikus játék:       http://botonka.duckdns.org/daltipp`);
  console.log(`  Publikus telefonos:   ${PUBLIC_REMOTE_URL}`);
  console.log(`  Mai játékvezető kód:  ${getExpectedGmCode()}`);
  console.log('═══════════════════════════════════════════════════════');
});
