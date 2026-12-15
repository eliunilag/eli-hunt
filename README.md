# ELiMAS Scavenger Hunt

Santa Augies has hidden ELi ornaments all over her gingerbread house. Players find 3 ornaments, follow ELi (and friends) to keep each one, then unlock her sack and win a gift with a claim code.

- **Live:** https://eli-hunt.eliunilag.com
- **Elf HQ (excos only):** https://eli-hunt.eliunilag.com/admin
- **When:** Wednesday 16 December 2026, 5pm to 8pm (Lagos time)

It is a plain HTML/CSS/JS site with no build step. The data lives in Supabase (free tier).

## How it works

| Piece | What it does |
|---|---|
| `index.html` + `js/game.js` | The game: front door, sign-in (name + email), village hunt, the sack, the winner's card |
| `admin.html` + `js/admin.js` | Elf HQ: hunt times, prizes and stock, follow tasks, winners, clean-up |
| `js/scene.js` | The village drawing and where ornaments can hide |
| `js/card.js` | The downloadable / shareable winner card |
| `js/db.js` | The only file that talks to the database |
| `js/config.js` | Supabase URL + public key (empty = practice mode) |
| `supabase/setup.sql` | Creates the tables, privacy rules and game functions |

**Rules the server enforces:** the online hunt is for UNILAG students. Names, emails and matric numbers (9 digits) are all unique, and everyone gets one round. A bonus prize (stickers) gives exactly one more round, and whatever comes next is final. Prizes are picked on the server, weighted by how many of each are left, so two people can never get the last of something.

**Privacy:** players can't read any table. They only call four functions (`hunt_status`, `hunt_join`, `hunt_me`, `hunt_claim`). Emails and matric numbers are never shown to other players or on the card, and the "just joined / just claimed" ticker shows first names only, never prizes. Only signed-in excos see emails and matric numbers in Elf HQ, and **Delete emails & matric numbers** removes them after the gifts are out.

**One player per phone (soft):** once someone on a phone has unwrapped a gift, that phone only lets the same person back in. It's remembered on the phone only, so clearing the browser gets round it. The real check is the student ID at pick-up.

### Practice mode

If `js/config.js` is empty, the site runs in **practice mode**. Everything is saved in that browser only, so you can try the game and Elf HQ (open `/admin`) with no database. A yellow "Practice mode" note shows when it's on.

## Setup (about 30 minutes)

### 1. GitHub
1. On the ELi GitHub account, create a repository called `eli-hunt`.
2. **Settings → Collaborators → Add people** and add your personal GitHub.
3. Push this folder:
   ```
   git remote add origin https://github.com/<eli-account>/eli-hunt.git
   git push -u origin main
   ```

### 2. Supabase (the database)
1. Go to https://supabase.com and **sign in with GitHub** (the ELi account).
2. **New project.** Name it `eli-hunt` and pick a strong database password (save it somewhere safe). For region, pick **West EU (London)** or **Central EU (Frankfurt)**, the closest to Lagos. Free plan.
3. When it's ready: **SQL Editor → New query**. Paste all of `supabase/setup.sql` and click **Run**. It should say "Success". It's safe to run again.
4. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up". Only excos you add can sign in.
5. **Authentication → Users → Add user → Create new user**, once for each exco who needs Elf HQ. Give their email and a password, and tick **Auto Confirm User**.
6. Back in **SQL Editor**, allow those excos into Elf HQ:
   ```sql
   insert into admins (email) values ('first.exco@gmail.com'), ('second.exco@gmail.com');
   ```
7. **Project Settings → API** (or **Connect**): copy the **Project URL** and the **anon / publishable** key into `js/config.js`:
   ```js
   window.HUNT_CONFIG = {
     supabaseUrl: 'https://abcdefgh.supabase.co',
     supabaseAnonKey: 'eyJhbGciOi...'
   };
   ```
   Commit and push. The anon key is **meant to be public**: it's the same key every Supabase website puts in its pages, and the privacy rules in `setup.sql` decide what it can do. **Never** put the `service_role` / secret key in this repo.

> Free-tier projects pause after a week with no visits. Open the site or Supabase dashboard a day before the hunt to wake it up.

### 3. Vercel (hosting)
1. Go to https://vercel.com and **continue with GitHub** (the ELi account).
2. **Add New → Project →** import `eli-hunt`.
3. Framework preset: **Other**. No build command, no output folder. Click **Deploy**.
4. Every push to `main` re-deploys by itself.

### 4. The web address (Namecheap)
1. In Vercel: **Project → Settings → Domains → Add** `eli-hunt.eliunilag.com`. Vercel shows a CNAME record to add.
2. In Namecheap: **Domain List → eliunilag.com → Manage → Advanced DNS → Add new record**:
   - Type **CNAME Record**, Host **`eli-hunt`**, Value **whatever Vercel showed** (usually `cname.vercel-dns.com.`, but newer projects may show a project-specific value), TTL Automatic.
3. Wait a few minutes until Vercel shows "Valid Configuration".

If the Namecheap **Nameservers** setting is not "Namecheap BasicDNS" (for example if the main site moved its DNS to Vercel), add the record wherever the DNS actually lives instead. Vercel will tell you.

### 5. Google Calendar (the website's Events page)
The Events page on eliunilag.com reads ELi's shared Google Calendar. Add two events:

1. **Online hunt**
   - Title: `[Hangout] ELiMAS Scavenger Hunt`
   - Wed 16 Dec 2026, 5:00pm to 8:00pm
   - Location: `Online`
   - Description (the last line becomes the pink button):
     ```
     Santa Augies has hidden ELi ornaments all over her gingerbread house. Find 3, unlock her sack and win a gift!
     Register: https://eli-hunt.eliunilag.com
     ```
2. **ELiMAS (in person)**
   - Title: `[Hangout] ELiMAS`
   - Thu 17 Dec 2026, from 5:00pm
   - Location: `Engineering Quadrangle` (update when the venue is final)

If the Events page still shows sample events like "Workshop night", its calendar link isn't connected yet. `EVENTS_ICS_URL` in the website's Vercel settings needs the calendar's **secret address in iCal format**.

## Running the hunt

### Tuesday: exco test
1. Sign in to `/admin`. Under **Hunt times**, set **Opens** to a few minutes from now and save.
2. Everyone plays on their phones. Try a name or email that's already taken, a sticker → bonus round, saving and sharing the card, and **Undo** and **Delivered** in Elf HQ.
3. Afterwards: **Reset everything** (clears players and claims, refills the sack). Then put **Opens/Closes** back to Wed 16 Dec, 5pm to 8pm. Check the prize numbers.

### Wednesday: live
- Elf HQ refreshes itself every 20 seconds. **Close the hunt now** stops play instantly if anything goes wrong. **Reopen** follows the times again.
- To add stock mid-hunt, just raise **Packed**. To pull a prize out, tap **In the sack** to turn it off.

### After
- Winners post their card in the community group and message an exco. Search their **claim code** in Elf HQ, check the name matches, then tick **Delivered** when it's handed over.
- **Download CSV** for a record.
- At pick-up, check the winner's **student ID card** shows the matric number listed next to their claim.
- When every gift is out: **Delete emails & matric numbers**.

### Good to know
- Following is on trust: the game opens the follow link but can't check that someone followed.
- Emails and matric numbers aren't verified online, so someone could sign in more than once with made-up details. They can only collect with their own student ID, though. Keep an eye on odd names in **Winners**. **Undo** puts the prize back.
- Changing the database: edit `supabase/setup.sql` and run the whole file again in the SQL Editor. It's safe to re-run and keeps existing players, prizes and hunt times. Run it **before** pushing site changes that depend on it.
- Times shown everywhere are Lagos time.

## Local preview
Any static server works, e.g. `npx serve .` then open http://localhost:3000. Use `/admin.html` locally if `/admin` doesn't resolve. Opening the file directly (`file://`) won't work.
