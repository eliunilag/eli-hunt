# ELiMAS 2026: Interactive Gift Experiences

ELiMAS is the annual Christmas celebration of the **Engineering Ladies Initiative (ELi), University of Lagos**. For the 2026 edition, ELi gave out gifts through two web games, built to make the giveaway fun and to help organisers manage who takes part and a limited stock of gifts.

<p align="center">
  <img src="docs/screenshots/gif-1-knock.gif" width="420" alt="Knocking on Santa Augies' green front door: it swings open with Santa waving beside it">
</p>

This repository holds both games. They share one look, one Supabase project and one organisers' dashboard, **Elf HQ**. The excos' spin the wheel, also used at ELiMAS 2026, is a separate project and isn't in this repository.

| Experience | What it is | Link |
|---|---|---|
| **Santa Augies' scavenger hunt** | An online hunt: find 3 ornaments hidden around Santa Augies' gingerbread village, follow ELi to keep each one, then unwrap a gift. | [Open the hunt](https://eli-hunt.eliunilag.com/) |
| **The ELiMAS mystery box** | At the venue: scan a QR code, open a parcel, then keep the gift or swap it for one spin of a prize wheel. | [Open the mystery box](https://eli-hunt.eliunilag.com/elimas) |
| **Elf HQ** | The organisers' dashboard for times, gifts, winners and hand-over. Excos only. | [Open Elf HQ](https://eli-hunt.eliunilag.com/admin) |

> **Status:** these are the sites used for the December 2026 event. The Supabase project has since paused, as free projects do after about a week without use, so the live pages load but can't reach their data. Restore it from the Supabase dashboard before using them again. You can try everything without a database in [practice mode](#try-it-locally).

## Contents

- [A look around](#a-look-around)
- [How the games work](#how-the-games-work)
- [Elf HQ](#elf-hq)
- [How it's built](#how-its-built)
- [Privacy and security](#privacy-and-security)
- [How it went](#how-it-went)
- [Project structure](#project-structure)
- [Try it locally](#try-it-locally)
- [Full setup](#full-setup)
- [Running it again](#running-it-again)

## A look around

All screenshots are from practice mode, with made-up players.

**Wednesday: the online hunt.** Sign the guestbook, search the village (decoys vanish, real ornaments open the follow step), use a hint if you're stuck, then unwrap a gift and get your card.

<p align="center">
  <img src="docs/screenshots/gif-2-find.gif" width="640" alt="The snowy village: tapping a decoy shows 'Just a plain old bauble', then tapping a real ornament opens 'You found one!'">
</p>
<p align="center">
  <img src="docs/screenshots/02-hunt-guestbook.png" width="190" alt="Santa Augies' guestbook with name, matric number and email, showing a friendly 'name already taken' message">
  <img src="docs/screenshots/05-hunt-hint.png" width="190" alt="A hint from Santa Augies pointing to the sack on the sled, with the ornament glowing">
  <img src="docs/screenshots/06-hunt-follow.png" width="190" alt="'You found one!': follow ELi on Instagram to keep the ornament">
  <img src="docs/screenshots/08-hunt-card.png" width="190" alt="The winner's card: the gift, the vendor's Instagram and a claim code">
</p>

**Thursday: the mystery box at ELiMAS.** Scan the code at the venue, open your parcel, then keep the gift or gamble it on one spin of the wheel.

<p align="center">
  <img src="docs/screenshots/12-box-keep-or-spin.png" width="220" alt="A parcel opened to show a gift, with 'I love it, it's mine' and 'one spin on the wheel' buttons">
  <img src="docs/screenshots/gif-3-wheel.gif" width="220" alt="The prize wheel spinning and landing on a gift">
  <img src="docs/screenshots/14-box-card.png" width="220" alt="The final gift card, stamped 'No take-backs!'">
</p>

**Elf HQ and the venue screen.** Excos manage times, prizes and winners, and turn a laptop into the QR-code screen for the gift table.

<p align="center">
  <img src="docs/screenshots/17-hq-winners.png" width="400" alt="Elf HQ's winners list with claim codes, a search box and Delivered and Undo buttons">
  <img src="docs/screenshots/20-venue-screen.png" width="400" alt="The venue screen: a large QR code and the 5-letter venue code for the gift table">
</p>

More screenshots are in [`docs/screenshots/`](docs/screenshots/).

## How the games work

### Wednesday: Santa Augies' scavenger hunt

Ran online on **Wednesday 16 December 2026 from 2pm** (Lagos time), until the gifts ran out.

- **Sign in** with a name, UNILAG matric number (9 digits) and email. Signing in again with the same details brings you back to your own game or card.
- **The village** is one wide drawing with 18 hiding spots. Each round puts 3 real ornaments in different parts of it, plus decoys, so every player's hunt is different.
- **Hints** appear after 30 seconds, and come on their own after 75 seconds.
- **Follow to keep it:** each ornament asks the player to follow an ELi account. The list comes from Elf HQ, in a different order for each player.
- **Progress is saved on the phone,** so a refresh doesn't lose ornaments already found.
- **The gift** is picked by the server once all 3 are found. The winner's card can be saved as an image or shared.
- **Bonus gifts** (such as stickers) give exactly one more round. They were switched off in 2026.

### Thursday: the ELiMAS mystery box

Ran at the ELiMAS venue on **Thursday 17 December 2026**, with the gift table open 5pm to 7pm.

- **The venue code:** a laptop at the gift table shows a QR code and a 5-character code. Scanning fills the code in; guests can also type it. The code changes every 10 minutes (the one before still works for a short while), so only people in the room can play. This helps restrict access to the event venue, although codes can still be shared. Organisers can invalidate a code if it is shared outside the venue or temporarily enable a backup code when necessary.
- **Sign in** as on Wednesday. Organisers choose who from Wednesday is turned away: everyone who signed in, only Wednesday's winners (used in 2026), or nobody.
- **Open the parcel:** the gift is reserved on the server the moment the parcel opens, so refreshing shows the same gift.
- **Keep it or spin:** keep the gift, or put it back and spin the wheel once. The server picks the result before the wheel animates, and it's final.
- **Bonus gifts** on Thursday give another go every time until the guest gets a real gift. They were switched off in 2026.

### Rules the server enforces

These are checked in the database, not just on the phone, so editing the page can't get round them:

- Each game only works between its opening and closing times, unless an exco closes it early.
- Names, emails and matric numbers are unique, and everyone gets one go (plus any bonus rounds).
- Gifts are picked on the server, weighted by how many of each are left: a gift with 10 left is 10 times as likely as one with 1 left.
- Only one gift is handed out at a time, so the last of something can never go to two people.
- On Thursday, signing in needs a valid venue code: the current one, the previous one, or the backup code when it's switched on.

## Elf HQ

Elf HQ (`/admin`) is where excos run both days. A switch at the top moves between **Wed · online hunt** and **Thu · ELiMAS night**, and the page refreshes itself every 20 seconds.

- **Times:** set when each day opens and closes. **Close now** stops play instantly; **Reopen** follows the times again.
- **Prizes:** name, sticker, number packed, optional vendor Instagram and a bonus switch, with a live meter of left, given and chance. Raise **Packed** to restock mid-event.
- **Follow tasks:** the accounts hunt players must follow.
- **Winners:** search by claim code, name, gift or matric number. Tick **Delivered** at hand-over. **Undo** cancels a claim and puts the gift back. **Download CSV** exports every winner.
- **Thursday extras:** the current venue code, **Open venue screen** (full-screen QR code that keeps the laptop awake), a **backup code** for when the laptop dies, **New codes now** if a code gets shared outside, and the Wednesday-players rule. Guests who opened a parcel but haven't chosen show as **still choosing**.
- **After the event:** **Delete emails & matric numbers** (both days at once) and a **Reset** for each day that never touches the other day.

Actions that can't be undone need two taps.

## How it's built

Both games are static websites: plain HTML, CSS and JavaScript, with no build step and no application server. The browser talks straight to Supabase, and the game rules live in the database as PostgreSQL functions.

```mermaid
flowchart TD
    P[Players and guests] --> H[Hunt page]
    P --> M[Mystery box page]
    A[ELi organisers] --> E[Elf HQ]

    H --> D[js/db.js]
    M --> D
    E --> D

    D --> R[Supabase REST / RPC]
    E --> AU[Supabase Auth]
    R --> F[PostgreSQL functions]
    F --> DB[(PostgreSQL tables)]

    V[Vercel] -. serves the pages .-> H
    V -. serves the pages .-> M
    V -. serves the pages .-> E
```

- **`js/db.js` is the only file that talks to the database.** It calls Supabase's REST API with `fetch`, with no Supabase client library. It also contains practice mode.
- **Each game has its own tables and functions** in the same project: `hunt_*` and related tables for Wednesday, `elimas_*` for Thursday. Resetting one day never touches the other.
- **The venue code** is worked out by the database from a secret and the current 10-minute slot. The venue screen asks the database for the current code, and the database checks codes when guests sign in.
- **Lagos time everywhere,** whatever time zone the phone is set to.

| Technology | Used for |
|---|---|
| HTML, CSS, JavaScript | The pages and game logic in the browser. No framework. |
| SVG and Canvas | The drawings, and the downloadable winner's card. |
| Web Audio, Web Share and Screen Wake Lock APIs | Sound effects made in the browser, sharing cards on phones, keeping the venue screen awake. |
| localStorage | Saving progress on the phone, and all data in practice mode. |
| Supabase (PostgreSQL) | Database, game functions, row-level security, and logins for Elf HQ. |
| qrcode.js | Drawing the venue QR code in the browser (MIT licence, no network calls). |

| Service | Role |
|---|---|
| Vercel | Hosts the site. Every push to `main` redeploys it. |
| Supabase | One free project for both games (Frankfurt). |
| Namecheap | DNS for `eliunilag.com`. |
| GitHub | This repository. |

## Privacy and security

- **Players can't read any table.** The pages can only call specific game functions, which return just what that player needs. Row-level security is on.
- **Emails and matric numbers** are never shown to other players or on cards, and the live ticker shows names only, never prizes.
- **Elf HQ** uses Supabase Auth with public sign-ups switched off. Only emails on the `admins` list get in.
- **The key in `js/config.js`** is Supabase's publishable (anon) key, which is meant to be public; the database rules decide what it can do. **Never** put the service role or secret key in this repository.
- **One player per phone.** For the scavenger hunt, the one-player-per-phone restriction is a soft client-side check stored on the device. Clearing browser storage can bypass it, so student ID verification remains important at physical gift collection.
- **Following is on trust:** the game opens the link but can't check that someone followed.
- **Data retention:** all 2026 emails and matric numbers were deleted on 18 December 2026, after both days.

## How it went

| | Scavenger hunt | Mystery box |
|---|---:|---:|
| Signed in | 83 | 26 |
| Gifts | 50, all won by 2:45pm | 16, all opened within a minute |
| Outcome | 50 winners | 12 confirmed: 7 kept, 5 spun |

That's 109 sign-ins from 104 different students (5 played both days). Every gift was handed out and none was given out twice. The 4 guests who opened a box but never chose still collected their gifts at the table.

## Project structure

```text
eli-hunt/
├── index.html              # The scavenger hunt
├── elimas.html             # The mystery box
├── admin.html              # Elf HQ
├── js/
│   ├── game.js             # Hunt, screen by screen
│   ├── elimas.js           # Mystery box, screen by screen
│   ├── admin.js            # Elf HQ and the venue screen
│   ├── scene.js            # The village, its 18 hiding spots and hints
│   ├── card.js             # Winner's card: draw, save and share
│   ├── common.js           # Shared stickers, sounds, Santa, Lagos time
│   ├── sprite.js           # The drawings
│   ├── db.js               # The only file that talks to Supabase, plus practice mode
│   ├── config.js           # Supabase URL and publishable key (the live values)
│   └── vendor/qrcode.js    # QR code drawing
├── css/                    # base.css (shared), hunt.css, elimas.css, admin.css
├── supabase/setup.sql      # All tables, privacy rules and functions. Safe to run again.
├── docs/screenshots/       # README images
├── vercel.json             # Clean URLs, security headers, hides /admin from search engines
└── .vercelignore           # Keeps supabase/, docs/ and this README off the live site
```

## Try it locally

With no database settings, the site runs in **practice mode**: everything is saved in your browser only, and a yellow "Practice mode" note shows.

1. Clone the repository.
2. In `js/config.js`, empty both values (`supabaseUrl: ''` and `supabaseAnonKey: ''`).
   > **Don't commit that change.** `config.js` holds the live settings, and a push to `main` with them emptied would take the live site off its database. Before editing `js/config.js`, save a copy outside the repository.
After testing, restore the original file and check that no unintended configuration changes are included in your next commit.
Never commit an empty configuration over the live settings.
3. Start any static server in the folder, for example `npx serve .`, and open the address it prints. Opening the HTML file directly (`file://`) won't work.
4. The hunt is at `/`, the mystery box at `/elimas` and Elf HQ at `/admin` (use `/admin.html` if that doesn't load). Practice mode needs no login.

To play the mystery box, get the venue code from Elf HQ first: switch to **Thu · ELiMAS night** and copy **Code right now**. To play outside the 2026 dates, change the opening and closing times in Elf HQ.

## Full setup

For a live event, about 30 minutes. Click to expand.

<details>
<summary><b>1. Supabase (the database)</b></summary>

1. Go to https://supabase.com and **sign in with GitHub** (the ELi account).
2. **New project.** Name it `eli-hunt` and pick a strong database password (save it somewhere safe). For region, pick **West EU (London)** or **Central EU (Frankfurt)**, the closest to Lagos. Free plan. (Or restore the existing paused project.)
3. **SQL Editor → New query.** Paste all of `supabase/setup.sql` and click **Run**. It should say "Success". It's safe to run again and keeps existing players, prizes and times.
4. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up".
5. **Authentication → Users → Add user → Create new user**, once for each exco who needs Elf HQ. Give their email and a password, and tick **Auto Confirm User**.
6. Back in the **SQL Editor**, let those excos into Elf HQ:
   ```sql
   insert into admins (email) values ('first.exco@example.com'), ('second.exco@example.com');
   ```
7. **Project Settings → API** (or **Connect**): copy the **Project URL** and the **publishable / anon** key into `js/config.js`, then commit and push:
   ```js
   window.HUNT_CONFIG = {
     supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
     supabaseAnonKey: 'YOUR-PUBLISHABLE-KEY'
   };
   ```

</details>

<details>
<summary><b>2. Vercel (hosting)</b></summary>

1. Go to https://vercel.com and **continue with GitHub** (the ELi account).
2. **Add New → Project →** import `eli-hunt`.
3. Framework preset: **Other**. No build command, no output folder. Click **Deploy**.
4. Every push to `main` redeploys by itself.

</details>

<details>
<summary><b>3. The web address (Namecheap)</b></summary>

1. In Vercel: **Project → Settings → Domains → Add** `eli-hunt.eliunilag.com`. Vercel shows a CNAME record to add.
2. In Namecheap: **Domain List → eliunilag.com → Manage → Advanced DNS → Add new record**: type **CNAME Record**, host **`eli-hunt`**, value **whatever Vercel showed** (usually `cname.vercel-dns.com.`), TTL Automatic.
3. Wait a few minutes until Vercel shows "Valid Configuration".

If the Namecheap **Nameservers** setting isn't "Namecheap BasicDNS", add the record wherever the DNS actually lives instead. Vercel will tell you.

</details>

<details>
<summary><b>4. Listing it on eliunilag.com (optional)</b></summary>

The Events page on the main website reads ELi's shared Google Calendar. To list the games there, add events to that calendar with a `[Hangout]` tag at the start of the title and a `Register: https://eli-hunt.eliunilag.com` line in the description, which becomes the Register button. The full instructions are in `docs/events-calendar.md` in the [ELI-Unilag repository](https://github.com/eliunilag/ELI-Unilag).

</details>

## Running it again

**Before**

1. **Restore the Supabase project.** The Supabase project is currently paused. Supabase Free Plan projects may be automatically paused after a period of low
database activity over seven days. Restore the project from the Supabase dashboard before using the live applications again.
2. **Run `supabase/setup.sql` again** if the database changed, before pushing site changes that depend on it.
3. **Update the dates, times and venue** in the page text. They're written into the HTML and JavaScript; search for "16 December", "17 December", "BME Year 5" and "4:30". The default times in `js/db.js` and `supabase/setup.sql` still say 5pm to 8pm from the original plan; update those too.
4. **In Elf HQ,** for each day: set the times, put in the gifts and follow tasks, and choose the Wednesday-players rule. Add this year's excos to Supabase Auth and the `admins` table.
5. **Test on real phones** with the opening time set to a few minutes from now. Try a name or email that's taken, coming back to your card, refreshing mid-game, keep and spin, saving the card, **Undo** and **Delivered**, and the venue screen.
6. **Reset each day** after testing, then put the real times back and check the gift numbers.

**On the day**

- Open the site early to wake the database, then watch Elf HQ.
- Raise **Packed** to restock. Use **Close now** if anything goes wrong.
- Don't push code changes while a game is live.
- For the mystery box: charge the laptop, set it to never sleep, and open the venue screen at opening time. Switch the backup code off once it's no longer needed.

**At hand-over and after**

- Search the claim code in Elf HQ, check the name and that the **student ID** shows the matric number next to the claim, hand the gift over and tick **Delivered**. Don't hand over a gift marked **still choosing**.
- **Download CSV** for each day.
- Only once both days are over (Thursday checks Wednesday's list), use **Delete emails & matric numbers**.

---

**Engineering Ladies Initiative (ELi)** · University of Lagos · [@eliunilag](https://www.instagram.com/eliunilag/)
