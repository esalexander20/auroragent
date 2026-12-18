// Station metadata from the prototype's GENRE_LIBRARIES, minus the synth tracklists.
// `audius` = search query; `jamendo` = tag merged in when JAMENDO_CLIENT_ID is set.

export type Genre = {
  id: string;
  name: string;
  badge: string;
  emoji: string;
  bpmRange: string;
  bpmCenter: number;
  subtitle: string;
  tags: string[];
  gradient: string;
  accent: string;
  audius: string;
  jamendo?: string;
};

export const GENRES: Record<string, Genre> = {
  christmas: {
    id: 'christmas', name: 'Christmas', badge: 'SEASONAL #1', emoji: '🎄', bpmRange: '118–124 BPM', bpmCenter: 122,
    subtitle: 'Holiday House, Festive Chimes & Posada Party Grooves',
    tags: ['christmas', 'navidad', 'holiday', 'festive', 'seasonal', 'bells'],
    gradient: 'from-rose-600 via-red-600 to-emerald-600', accent: '#f43f5e',
    audius: 'christmas house', jamendo: 'christmas',
  },
  cumbias: {
    id: 'cumbias', name: 'Cumbias', badge: 'EL SALVADOR FAVORITE', emoji: '🎺', bpmRange: '96–106 BPM', bpmCenter: 100,
    subtitle: 'Cumbia Salvadoreña, Electro-Cumbia & Ritmo Tropical',
    tags: ['cumbia', 'cumbias', 'el salvador', 'latino', 'tropical', 'salsa', 'fiesta'],
    gradient: 'from-amber-500 via-orange-500 to-rose-600', accent: '#f59e0b',
    audius: 'cumbia', jamendo: 'cumbia',
  },
  techno: {
    id: 'techno', name: 'Techno', badge: 'PEAK ENERGY', emoji: '⚡', bpmRange: '132–138 BPM', bpmCenter: 134,
    subtitle: 'Warehouse Acid, Hypnotic Basslines & Peak-Time Drive',
    tags: ['techno', 'acid', 'rave', 'club', 'dark', 'warehouse'],
    gradient: 'from-violet-600 via-fuchsia-600 to-cyan-500', accent: '#a855f7',
    audius: 'techno',
  },
  dance: {
    id: 'dance', name: 'Dance', badge: 'FESTIVAL HYPE', emoji: '🪩', bpmRange: '126–130 BPM', bpmCenter: 128,
    subtitle: 'Mainstage Anthem Drops, Electro-Pop & Club Energy',
    tags: ['dance', 'edm', 'pop', 'party', 'festival', 'synthwave'],
    gradient: 'from-pink-500 via-purple-500 to-sky-500', accent: '#ec4899',
    audius: 'dance',
  },
  chill: {
    id: 'chill', name: 'Chill', badge: 'RELAX & FOCUS', emoji: '🌙', bpmRange: '94–104 BPM', bpmCenter: 98,
    subtitle: 'Sunset Downtempo, Warm Synth Pads & Lo-Fi Grooves',
    tags: ['chill', 'lofi', 'relax', 'ambient', 'downtempo', 'study', 'sunset'],
    gradient: 'from-teal-500 via-cyan-600 to-indigo-700', accent: '#14b8a6',
    audius: 'chill', jamendo: 'chillout',
  },
  house: {
    id: 'house', name: 'House', badge: 'SMOOTH MIXING', emoji: '🎧', bpmRange: '122–126 BPM', bpmCenter: 124,
    subtitle: 'Melodic House, Deep Club & Seamless Progressive Sets',
    tags: ['house', 'deep house', 'melodic', 'progressive', 'club'],
    gradient: 'from-sky-500 via-indigo-600 to-purple-600', accent: '#38bdf8',
    audius: 'deep house',
  },
};

export const GENRE_ORDER = ['christmas', 'cumbias', 'techno', 'dance', 'chill', 'house'];
