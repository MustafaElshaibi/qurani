# Qurani

Read the Qur’an and listen to more than 200 reciters, in Arabic and English. Each verse, and where the recording allows each word, is marked as it is recited.

## What it does

- **Read** verse by verse with a translation or tafsir, or in pages cut like the Madinah mushaf.
- **Listen** with a player that keeps going between pages, remembers your place, and works from the lock screen.
- **Follow along**: tap a verse number to hear it from there. Recitations in another riwayah are never matched to the Hafs text.
- **Search** surahs, reciters and the words of any verse, or type `2:255`.
- **Keep** favorites and libraries on the device, and in an account if accounts are set up.
- **Watch** the live streams from Makkah and Madinah.
- Light and dark themes, full right-to-left layout, keyboard and screen reader support, reduced motion, and offline reading of surahs opened before.

## Where the content comes from

| Content | Source |
| --- | --- |
| Recordings, reciters, surah names, live streams | [mp3quran.net API v3](https://mp3quran.net/api) |
| Verse and word timing | mp3quran.net API v4, then v3 |
| Qur’an text, page numbers, translations, tafsir, verse search | [Quranpedia API v2](https://api.quranpedia.net), with mp3quran.net v4 as the spare for the text |

Neither needs a key. The Qur’an text is shown exactly as it arrives.

## Run it

Needs Node 20 or later.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run lint
npm run build    # output in dist/
```

It works with no settings. For accounts, reciter photos and the YouTube list, copy `.env.example` to `.env` and fill it in.

Keys that start with `VITE_` end up in the browser, so limit each one to your site’s address and to the one API it is for, in the Google Cloud console.

## How it is laid out

- `src/services`: the APIs, the audio element, Firebase (loaded only when needed)
- `src/store`: player, settings, libraries, account sync
- `src/lib/quran.js`: the rules, without browser code, covered by `tests/`
- `src/i18n/strings.js`: every word of the interface in both languages
- `src/components`, `src/pages`: the interface
- `public/sw.js`: offline reading

Made by [Elshaibi](https://github.com/MustafaElshaibi).
