# Qurani

Read the Qur’an and listen to more than 200 reciters, in Arabic and English. Each verse, and where the recording allows each word, is marked as it is recited.

## What it does

- **Read** verse by verse with a translation or tafsir, or in pages cut like the Madinah mushaf.
- **Listen** with a player that keeps going between pages, remembers your place, and works from the lock screen.
- **Follow along**: tap a verse number to hear it from there. Recitations in another riwayah are never matched to the Hafs text.
- **Search** surahs, reciters and the words of any verse, or type `2:255`.
- **Choose** a reciter by riwayah, style (murattal, mujawwad, for teaching), whole Qur’an or name.
- **Memorize**: repeat a verse or a passage with a pause after each, hide the text, mark what you know by heart, and be told when to review it.
- **Plan** a khatma over any number of days and see the days you read.
- **Keep** favorites, libraries, verses with notes and what you heard last. They stay on the device, and in an account after signing in.
- **Listen your way** with playback speed and a sleep timer. If one audio server fails, the player tries the second.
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

It works with no settings. For accounts and reciter photos, copy `.env.example` to `.env` and fill it in.

Keys that start with `VITE_` end up in the browser. Use only the Supabase **publishable** key there, never a secret or `service_role` key.

## Accounts, roles and photos

These run on [Supabase](https://supabase.com). Without the two settings the site hides them and keeps everything on the device.

1. Create a project, then apply `supabase/migrations` and deploy both functions in `supabase/functions` (`supabase link`, `supabase db push`, `supabase functions deploy`).
2. Put the project address and the publishable key in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. In **Authentication → URL Configuration**, set the site’s address and allow it with `/**` after it.
4. Add an SMTP provider in **Authentication → Emails**. Supabase’s own mail reaches only the project’s team, so visitors would get no confirmation or password mail.
5. For Google sign-in, create a web client in Google Cloud with `https://<project>.supabase.co/auth/v1/callback` as its redirect address, then turn on Google in **Authentication → Sign In / Providers**.
6. Sign up, then make yourself the first administrator in the SQL editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@example.com';
```

| Role | Can do |
| --- | --- |
| Visitor | Read, listen, and keep things on the device |
| Member | The same, saved in an account that only they can read |
| Editor | Change reciter photos, feature or hide a reciter |
| Administrator | The same, and give or take away roles |

The database checks every one of these itself with row level security, so nothing depends on what the page hides.

Reciter photos keep their author, source and licence, which the reciter’s page shows. Import only photos whose licence allows it. The import function accepts files from Wikimedia Commons with a free licence and reads the licence from there.

## How it is laid out

- `src/services`: the APIs, the audio element, Supabase (loaded only when needed)
- `src/store`: player, settings, libraries, account sync
- `src/lib`: the rules, without browser code, covered by `tests/`
- `src/i18n/strings.js`: every word of the interface in both languages
- `src/components`, `src/pages`: the interface
- `public/sw.js`: offline reading
- `supabase`: tables, access rules and server functions

Made by [Elshaibi](https://github.com/MustafaElshaibi).
