# Mathical Battle Arena — GitHub Pages + Supabase

This is the existing game, converted from ChatGPT Sites to a static website. No Vercel, build command, server, or Supabase login is necessary to play. It uses the same original creature artwork and sound/music synthesis.

## 1. Existing Supabase project

Use your existing **my first game** project (project ref fqhflhtpvoooartintsf). Run **supabase_setup.sql** once in SQL Editor. It creates only public.mathical_battles, with row-level security and read/insert permissions for the public. Other tables are not altered. If the table already exists, stop and inspect it before proceeding.

In Supabase > Data API > Settings, if the new table is not exposed, select public.mathical_battles and save. Leave settings for all other tables unchanged.

The website already has the project's public URL and publishable key in the bundled code. Never use a secret/service-role key on a website.

## 2. GitHub Pages

The repository contains the ready-to-host website files at its root, including the compressed creature artwork. No build command is needed.
Go to Settings > Pages > Build and deployment > Deploy from a branch. Choose main and /(root); Save. Wait for the deployment to finish. Open the URL shown under Pages.

## 3. Test

Use two distinct fictional nicknames. Complete one battle. The winner's screen should say Battle saved. Open Battle history and verify the latest result, then refresh Supabase Table Editor > mathical_battles. A new result should be there. Open the webpage again in a separate browser and verify the history.

If the online save fails, the completed battle stays in the browser's local pending queue. Use Retry online save or Battle history > Refresh after fixing Supabase exposure and permissions. A battle ID is unique, so retries cannot create a duplicate.

## Privacy and limitations

Public leaderboard, no accounts. Use nicknames only, not full names, contact details, or student information. Anyone can read or submit results, and a technically savvy visitor could submit false scores. Public users cannot edit or delete rows. Leaderboard rankings reflect the latest 100 battles, as in the previous version. Play takes place on one shared device. The original ChatGPT Site is unchanged. Its battle table was inspected and contained no records at the time of preparation.

## Editing the source in future

The source folder contains the original game logic and React UI, converted backend adapter, CSS and entry point. It is provided for future development, not deployment. The included game.js is already bundled React/ReactDOM JavaScript, requiring no external libraries when served. To rebuild with a modern Node installation, install react@19.2.6, react-dom@19.2.6 and esbuild in the package folder, then run:

```sh
npx esbuild source/main.tsx --bundle --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"' --outfile=game.js
cp source/globals.css style.css
```

The published game uses the existing original game rules, including Easy 20 / Hard 40 damage (all operands and answers within 100), 150 HP, 5 tokens, 5 slots, shared item pool, music and mirrored artwork. Starlight Wand is a defense item: the defender takes the full incoming damage and the attacker takes the same damage. The game has a 15-second response timer that automatically passes the turn on timeout. Players must select different creatures. Time Reversal is an attack item that removes one random unused item from the opponent’s bag before defense; removed items stay sold out. Rainbow Prism blocks all defense items for the current attack. Frost Crystal is an attack item usable only on an Easy question, tripling its base damage to 60. Purity Pearl still cancels damage modifiers (but cannot undo item removal or bypass Rainbow Prism).

## Unique creature restrictions

Each creature has exactly one unavailable item, shown during selection and in the shop. Other creatures may purchase it unless it has sold out. All 12 pairings are distinct.

| Creature | Cannot buy |
| --- | --- |
| Lunabelle | Rainbow Prism |
| Frostwing | Blazing Orb |
| Flareclaw | Frost Crystal |
| Leafbloom | Power Crystal |
| Voltstrike | Guardian Shield |
| Aquafinn | Thunder Bolt |
| Shadowfang | Starlight Wand |
| Starshine | Void Portal |
| Terrabear | Time Reversal |
| Skyfeather | Magic Mirror |
| Mysticat | Purity Pearl |
| Steelosaur | Life Potion |
