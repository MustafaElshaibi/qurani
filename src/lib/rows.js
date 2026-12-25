// How what a listener keeps on the device becomes rows in the account, and back again.
// Pure: no browser code. The order matters: a playlist is saved before the tracks in it.
import { joinRanges } from "./study.js";

const byKey = (rows, key) => Object.fromEntries(rows.map((r) => [key(r), r]));
const iso = (at) => new Date(at).toISOString();
const later = (field) => (mine, theirs) => (mine[field] > theirs[field] ? mine : theirs);
const without = ({ savedAt, ...track }) => [track, savedAt];

const SYNCED_SETTINGS = ["lang", "theme", "verseSize", "reading", "layout", "autoplay", "rate", "reciter", "lastRead"];

export const TABLES = [
  {
    table: "favorites",
    key: (r) => r.track_id,
    id: ["track_id"],
    fromRemote: (r) => ({ ...r, added_at: iso(r.added_at) }),
  },
  { table: "playlists", key: (r) => r.id, id: ["id"], fromRemote: (r) => ({ ...r, created_at: iso(r.created_at) }) },
  { table: "playlist_tracks", key: (r) => `${r.playlist_id}|${r.track_id}`, id: ["playlist_id", "track_id"] },
  {
    table: "listening",
    key: (r) => r.track_id,
    id: ["track_id"],
    fromRemote: (r) => ({ ...r, heard_at: iso(r.heard_at) }),
    join: later("heard_at"),
  },
  {
    table: "verse_notes",
    key: (r) => r.verse,
    id: ["verse"],
    fromRemote: (r) => ({ ...r, created_at: iso(r.created_at) }),
    join: (mine, theirs) => (mine.note.length > theirs.note.length ? mine : theirs),
  },
  {
    table: "memorization",
    key: (r) => String(r.surah),
    id: ["surah"],
    join: (mine, theirs) => ({ ...later("due_on")(mine, theirs), verses: joinRanges(mine.verses, theirs.verses) }),
  },
  { table: "khatmas", key: () => "mine", id: [], join: (mine, theirs) => (mine.started_on > theirs.started_on ? mine : theirs) },
  { table: "reading_days", key: (r) => r.day, id: ["day"], join: (mine, theirs) => (mine.pages > theirs.pages ? mine : theirs) },
  { table: "user_settings", key: () => "mine", id: [] },
];

export const rowsOf = ({ libraries, player, study, settings }) => {
  const [favorites, ...playlists] = libraries.libraries;
  const rows = {
    // Favorites saved by earlier versions carry no date; their order stands in for it.
    favorites: favorites.items.map((item, i) => {
      const [track, savedAt] = without(item);
      return { track_id: track.id, track, added_at: savedAt ?? iso(i * 1000) };
    }),
    playlists: playlists.map((l, i) => ({ id: l.id, name: l.name, created_at: iso(l.createdAt ?? i * 1000) })),
    playlist_tracks: playlists.flatMap((l) =>
      l.items.map((item, position) => {
        const [track] = without(item);
        return { playlist_id: l.id, track_id: track.id, track, position };
      }),
    ),
    listening: player.history.map((h) => ({ track_id: h.id, track: without(h.track)[0], seconds: h.seconds, heard_at: h.at })),
    verse_notes: Object.entries(study.notes).map(([verse, n]) => ({ verse, note: n.note, created_at: n.at })),
    memorization: Object.entries(study.memorized).map(([surah, m]) => ({ surah: Number(surah), ...m })),
    khatmas: study.khatma ? [study.khatma] : [],
    reading_days: Object.entries(study.days).map(([day, pages]) => ({ day, pages })),
    user_settings: [{ data: { ...Object.fromEntries(SYNCED_SETTINGS.map((k) => [k, settings[k]])), lang: settings.chosenLang ?? settings.lang } }],
  };
  return Object.fromEntries(TABLES.map(({ table, key }) => [table, byKey(rows[table], key)]));
};

const sorted = (rows, field) => Object.values(rows).sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0));

export const stateOf = (rows) => ({
  libraries: {
    favoritesItems: sorted(rows.favorites, "added_at").map((r) => ({ ...r.track, savedAt: r.added_at })),
    userLibraries: sorted(rows.playlists, "created_at").map((l) => ({
      id: l.id,
      name: l.name,
      createdAt: Date.parse(l.created_at),
      items: sorted(rows.playlist_tracks, "position").filter((t) => t.playlist_id === l.id).map((t) => t.track),
    })),
  },
  history: sorted(rows.listening, "heard_at").reverse().map((r) => ({ id: r.track_id, track: r.track, seconds: r.seconds, at: r.heard_at })),
  study: {
    notes: Object.fromEntries(Object.values(rows.verse_notes).map((r) => [r.verse, { note: r.note, at: r.created_at }])),
    memorized: Object.fromEntries(Object.values(rows.memorization).map(({ surah, ...m }) => [surah, m])),
    khatma: rows.khatmas.mine ?? null,
    days: Object.fromEntries(Object.values(rows.reading_days).map((r) => [r.day, r.pages])),
  },
  settings: rows.user_settings.mine?.data ?? {},
});
