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
2. Put the project address and the publishable key in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. In Vercel, tick **Production** for both under **Settings → Environment Variables**, then redeploy, or accounts stay hidden on the live site.
3. In **Authentication → URL Configuration**, set the site’s address (`https://quran.elshaibi.com`) as the Site URL. Under Redirect URLs, allow it with `/**` after it, and do the same for any test address.
4. Set up mail with [Brevo](https://www.brevo.com), as below. Supabase’s own mail reaches only the project’s team, so visitors would get no confirmation or password mail.
5. Sign up, then make yourself the first administrator in the SQL editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@example.com';
```

### Mail with Brevo

1. In Brevo, open **Settings → Senders, Domains, IPs** and add your own domain with the DNS records it shows, then a sender on it such as `no-reply@your-domain`. A Gmail address also works as a sender, but Brevo replaces it with an address of its own, and mail is more likely to land in spam.
2. In **Settings → SMTP & API → SMTP**, generate an SMTP key. An API key does not work here. Leave **Activate for SMTP keys** (the IP limit) off, or allow Supabase’s addresses first.
3. In Supabase, open **Authentication → Emails → SMTP Settings**, turn on **Enable custom SMTP** and fill in:

   | Field | Value |
   | --- | --- |
   | Sender email address | the sender you verified in Brevo |
   | Sender name | Qurani |
   | Host | `smtp-relay.brevo.com` |
   | Port number | `587` |
   | Username | the SMTP login on Brevo’s SMTP page, which may differ from your Brevo sign-in email |
   | Password | the SMTP key |

   The key belongs only in Supabase. Never put it in this repository, in `.env` or in Vercel.
4. In **Authentication → Emails**, paste `supabase/templates/confirmation.html` into the **Confirm sign up** template and `supabase/templates/recovery.html` into **Reset password**. Brevo rewrites links to count clicks, and most plans cannot turn that off. Supabase’s default links may break when rewritten. These templates lead to a page with a button instead, and also show the address as plain text.
5. Supabase then allows 30 mails an hour. Raise that in **Authentication → Rate Limits** if you need more, within your Brevo plan.
6. Sign up with an address of your own and ask for a new password once. If no mail comes, look at **Transactional → Email logs** in Brevo.

Guides: [Brevo with Supabase](https://developers.brevo.com/docs/supabase-smtp-integration), [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Supabase on mail tracking](https://supabase.com/docs/guides/auth/auth-email-templates).

### Roles

| Role | Can do |
| --- | --- |
| Visitor | Read, listen, and keep things on the device |
| Member | The same, saved in an account that only they can read |
| Editor | Change reciter photos, feature or hide a reciter |
| Administrator | The same, show or hide a translation, and give or take away roles |

The database checks every one of these itself with row level security, so nothing depends on what the page hides.

Reciter photos keep their author, source and licence, which the reciter’s page shows. Import only photos whose licence allows it. The import function accepts files from Wikimedia Commons with a free licence and reads the licence from there.

### Translations

An administrator shows or hides each translation under **Manage the site → Translations**. The list there also marks the ones that Quranpedia gives no source for. The site and the app follow the choice, which is kept in the table `translation_settings` (`supabase/migrations/20261225210000_translation_settings.sql`). A translation without a row there is shown.

## The site’s address

The site lives at `https://quran.elshaibi.com`. To move it, change that address in `src/lib/address.js`, `public/robots.txt` and Supabase.

Keep `public/bimi-logo.svg` where it is, and don’t redirect the `vercel.app` address: mail services fetch the logo from there.

## Privacy policy and account deletion

`src/content/policy.js` holds the text of `/privacy` and `/delete-account`, for the site and the Android app, in both languages, with the public contact address. Google Play links to both pages. The build stops while the contact address is empty. When the site or the app starts to use data in another way, change the text and its date, and the Data safety form in Play Console.

## Search engines and speed

`npm run build` also writes the main pages out in full, in both languages: home, every surah, every reciter, the lists, Live and the privacy pages. Visitors see a page before any script has run, and Google reads it without running one.

- **Languages** have addresses of their own: `/surah/18` in English, `/ar/surah/18` in Arabic. Someone who chose Arabic, or whose browser is in Arabic, is taken from the first to the second.
- **Content** is fetched while the site is being built, by `scripts/content.js`. If a service is out of reach, the copy from the last build is used. With no copy either, the build stops and the live site stays as it was.
- **Hidden translations**: if an administrator hides or shows Saheeh International, visitors see it at once, and the ready-made pages follow at the next deployment.
- **New reciters** open as soon as mp3quran.net has them, and get a page for search at the next deployment. The Qur’an text is compared with its source each time a surah is opened, so a correction shows at once.
- **`sitemap.xml`** is written by the build and lists every page made for search.
- **A new page** needs a route in `src/App.jsx` and a line in `scripts/prerender.js`: with the ready-made pages if it belongs in search, otherwise under `SHELLS`. An address with neither answers “not found”.

Google’s ad script loads when the page is at rest or first touched.

## How it is laid out

- `src/services`: the APIs, the audio element, Supabase (loaded only when needed)
- `src/store`: player, settings, libraries, account sync
- `src/lib`: the rules, without browser code, covered by `tests/`
- `src/i18n/strings.js`: every word of the interface in both languages
- `src/components`, `src/pages`: the interface
- `scripts`: writes the ready-made pages after the build
- `public/sw.js`: offline reading
- `supabase`: tables, access rules and server functions

Made by [Elshaibi](https://github.com/MustafaElshaibi).
