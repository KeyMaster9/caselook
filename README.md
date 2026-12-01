# Caselook

[Open Caselook](https://keymaster9.github.io/caselook/)

**Algorithms, one case at a time.** A minimal dark practice app for a real cube, with a csTimer-inspired scramble display, optional timer and a phone-friendly layout. No accounts, backend, analytics or remote API.

## What it does

- Tap the **puzzle icon at the top left** to open practice setup: **Puzzle → Method → Step / algorithm set**. Currently populated: **3×3 → CFOP → OLL (57 cases) / PLL (21 cases)**. On phones this opens a bottom sheet; configuration no longer occupies the practice screen. No empty future-puzzle placeholders.
- Neutral **Light / Dark** interface modes under **Settings → Appearance → App theme**, with **Use device setting** as the default. The saved choice applies before the app loads, including offline; device mode follows OS changes. Cube colours are separate—choosing a blue last layer never makes the interface blue.
- **Settings → Cube colours** lets you choose white, yellow, blue, green, red or orange as the last layer. **Blue is the default**, including when loading older saves without this preference. All reference/practice/editor diagrams update, PLL side colours rotate as a physically valid whole scheme, and the holding instructions follow the selection. Colour preference is saved and included in backups.
- OLL cases sectioned by shape; PLL cases grouped into edges only, corners only, adjacent/diagonal corner swaps and G perms. Top-view diagrams include side stickers, with full side colours for PLL.
- Responsive group packing measures the library's available width and gives each group only the card columns it needs. Small groups fill spare row space alongside other groups; large groups wrap their cards. Phones keep one group per row with compact two-card columns. Filtering and resizing repack automatically without changing selections. The rendered order follows the packed rows, so keyboard navigation matches the visual order.
- Group headings expand/collapse their cases, with **Expand all / Collapse all** shortcuts. Open/closed state is saved separately for OLL and PLL, including in backups. Collapsed summaries pack together rather than sharing tall rows with expanded groups.
- **Mark group as learning** starts every not-yet-started case in that entire shape group, even when search shows only part of it. Already learnt cases, preferred algorithms and practice selection are kept. The separate **Add group to case set** action still controls practice membership; both bulk actions remain usable when the group is closed.
- Separate explicit practice selections, preferred algorithms and welcome flags for each set. Switching sets does not alter your selection in another set; timer/recognition preferences are shared.
- Optional execution timer, **off for new profiles**. Hold the timer or Space for at least 300 ms until ready, then release to start. Tap/press Space to stop. A short hold does not start a solve; Escape, losing focus or changing setup cancels an unfinished hold. Times last for the current practice visit; case progress and the timer preference are saved locally.
- Clear **Add to case set** / **Remove from case set** buttons on every case. Add/remove a group, or all currently shown search/filter results. Library filters show All cases / In practice / Not selected without changing the practice set.
- Every selected case has an equal chance in random practice, regardless of learning status. Draws are independent and can repeat, so even a two-case set is not predictable alternation.
- Separate **Mark as learnt** and **Start learning** controls on every card. Completed cases can stay selected; removing a case never erases its progress or preferred algorithm. Use **Mark as in progress** or **Reset progress** to change learning progress explicitly.
- The library summary has three bars: **Total cases** (always full), **In progress**, and **Complete**, all measured against the entire algorithm set. Selection count is separate; adding/removing cases does not change these progress bars.
- Independent **Show cube / Hide cube** and **Show algorithm / Hide algorithm** controls. Check the cube's actual scramble orientation without revealing the moves, or show the moves without the diagram. Both hints remain usable during timing and reset for the next case.
- **Random-state scrambles**, generated locally: OLL preserves F2L and varies the PLL permutation; PLL preserves F2L and orientation, keeps the chosen PLL case, and varies its alignment. Revealed PLL solutions include both starting and finishing U adjustments.
- **Quick setups**, using the inverse of your saved algorithm, for instant repetition.
- The case name stays hidden until you show the algorithm by default. Settings can show case names or cube diagrams automatically, independently. Revealed solutions include the AUF correction.
- Use your preferred algorithm. The cube model checks that a replacement actually matches the selected case before saving.
- Progress and preferences saved in localStorage; JSON backup export and validated import.
- Installable PWA, including offline fonts and solver files. Production builds precache the entire app.

The initial OLL practice set selects the seven cross cases (OLL 21–27) and the two T cases (33 and 45). The original learning notes for these cases are retained, but never control selection. PLL starts with no cases selected; add the cases you want to practise.

Existing browser saves and JSON backups preserve statuses, algorithms and the dismissed welcome message. Old saves without explicit selection migrate their former active Learning/Known pool (including the old filters) into selected cases once. After that, only the `selected` flag controls practice; obsolete status filters and learning-priority weighting are no longer used. The original `afterlook.v1` localStorage entry is left intact; current progress stays in `afterlook.v2`. Backups include selections for all populated sets and the selected training path. Importing an old OLL-only backup initialises PLL to its default unselected state.

## Run locally

Use **Node 26** (the project has an `.nvmrc`), or a compatible Node version >=22.18.

```sh
nvm use
npm ci
npm run dev
```

Development: <http://localhost:5180>.

To test the actual installable/offline build:

```sh
npm run build
npm run preview
```

Production preview: <http://localhost:4180>. Stop a server with Ctrl+C.

The development server is intentionally not service-worker cached, so source changes do not get stuck behind old assets.

## Your practice loop

1. Tap the top-left puzzle icon to choose **3×3 → CFOP → OLL or PLL**. Use **Choose cases** in that sheet, or the Cases navigation tab. In **Case library**, **Add to case set** and **Remove from case set** choose exactly the cases you want. Group and “all shown” actions follow the current filters. Track progress independently with **Start learning** and **Mark as learnt**.
2. Open **Practice**. It draws only from your saved selection, including learned cases. Open a case card if you want to change its preferred algorithm or optional learning status.
3. Follow the displayed holding instructions. By default, use **blue on top, white in front, green cross underneath** (standard scheme: red right, orange left). Change the last-layer colour in Settings if you use a different cross. **PLL starts from a fully solved cube.** OLL can start solved, or with F2L solved and the last layer already oriented.
4. Apply the scramble. Recognise the case, then perform your algorithm.
5. Use **Show cube** to check recognition/grip and **Show algorithm** if you forget the moves. These are separate controls. The displayed sequence includes any U-angle adjustment the setup needs.
6. Choose **Again** for another setup of that case, or **Next case** for the next rep. In OLL practice, you can apply the next scramble **without finishing PLL**. In PLL practice, finish the permutation and final U adjustment before the next scramble.

If a physical execution goes wrong, solve/reset the cube before applying another setup. There is no smart-cube connection pretending to verify your physical solve.

Apply the scramble before starting the timer; stop after completing the case. The timer does not automatically advance the case. Next/Again are disabled while timing, and Reset cancels an unfinished attempt without recording a time. Switching sets cancels an unfinished timer and starts a new practice visit.

Desktop shortcuts: **Space** = hold/release to start, press to stop (when timing is enabled); **N** = next case, **C** = show/hide cube, **Enter** = show/hide algorithm, **R** = repeat. With Timer off, **Space** = next case. In the library, **/** focuses search. These do not intercept typing or dialogs.

## Put it on GitHub Pages

This folder is a standalone project. Upload **the contents of this folder** as the root of a new GitHub repository, including `.github`, `package.json` and `package-lock.json`. Do not upload `node_modules`, `dist` or the surrounding `charlies` project.

1. Create your repository and push the files to its `main` branch.
2. In the repository's **Settings → Pages**, select **GitHub Actions** as the source.
3. Run **Build and deploy to GitHub Pages** from the Actions tab if the initial run happened before Pages was enabled.
4. Open the URL shown by the deploy job. Subsequent pushes to `main` rebuild and deploy it.

The included workflow runs the unit tests and all 78-case cube checks before publishing `dist`. All asset, manifest and service-worker URLs are relative, so normal `https://your-name.github.io/repository-name/` project URLs are supported without editing a base path. Hash navigation avoids refresh/404 issues.

Repository: [KeyMaster9/caselook](https://github.com/KeyMaster9/caselook). The `main` branch deploys to [GitHub Pages](https://keymaster9.github.io/caselook/) using the included workflow once Pages is enabled with GitHub Actions as its source.

For any other static host, build and upload `dist`. No server-side runtime, database or environment secrets are required.

## Install on your phone

The hosted app must use **HTTPS**. Plain `http://192.168.x.x:4180` lets you view it on your network, but generally cannot install the PWA or enable its service worker. `localhost` is the development exception.

- **iPhone/iPad:** open the HTTPS site in Safari → Share → Add to Home Screen.
- **Android:** open it in Chrome → menu → Install app / Add to Home screen.
- **Desktop:** use the browser's install icon when available, or the app's install button.

Let the first online visit finish downloading the app. Then it can reload and generate new scrambles offline. Clearing site data removes saved progress; export a backup first. Home-screen apps may use separate storage from another browser, so use backup export/import to transfer your practice set.

Updates are offered rather than interrupting practice. The app checks again when you return to its tab or reconnect, without reloading automatically. The **Update app** action activates the downloaded service worker and reloads; saved progress is retained. If you still see the old “For later” cycle, open the latest preview or deployed build and accept its update—there is no need to clear your saved data.

## Checks

```sh
npm run typecheck
npm run test
npm run check:cubes
npm run build
npm run test:e2e
npm run format:check
```

Browser tests use system Google Chrome at `/usr/bin/google-chrome` when available, or Playwright's Chromium. On another machine, run `npx playwright install chromium` first. `CHROME_PATH` can override the executable path.

Checks cover all 78 algorithms, 57 unique OLL and 21 unique PLL patterns, diagram consistency, F2L preservation, every AUF, preferred-algorithm validation, random-state scrambles and continuous practice. Browser tests exercise mobile layout, worker solving, isolated progress, legacy migration, custom algorithms, backups, timers, recognition mode and fresh offline reloads.

## Implementation

- React + TypeScript + Vite.
- `cubing.js` handles notation, exact cube states and local search.
- Cube mathematics and generated case data use one canonical colour scheme internally. `src/lib/colors.ts` maps that scheme to the selected physical orientation at render time, keeping diagrams and holding instructions consistent without changing algorithms, case identities or saved progress.
- Locally bundled DM Sans and JetBrains Mono.
- A small service worker, generated at build time with a content-hashed precache list. It only handles this deployment's own static assets; no runtime third-party services.
- The cube library is kept separate from the DOM application bundle, and Vite's DOM-only module preloading is disabled so the library's module workers also run correctly offline.

### Source structure

```text
src/
  training/
    types.ts        Shared puzzle, method, set, case, diagram and engine contracts
    catalog.ts      Populated puzzle/method/set hierarchy and set-specific instructions
    engines.ts      Puzzle-specific trainer implementations, registered by ID
    diagrams.ts     Namespaced reference-diagram lookup
  data/
    sets/oll.ts     The OLL pack, with stable case IDs
    sets/pll.ts     The PLL pack, with stable case IDs
    diagrams.json   Generated reference diagrams, keyed by set and case
  lib/
    cube.ts         3×3 last-layer mathematics; not coupled to UI or progress
    state.ts        Versioned multi-set progress, legacy migration and selection logic
  components/       Shared library, editor, practice, timer, settings and path selector
  hooks/            Persistence, practice requests, timers and PWA lifecycle
```

Future sets should supply metadata/cases in the catalog and a trainer engine with `referenceDiagram`, `validateAlgorithm` and `createSetup`. A genuinely new puzzle also needs its own appropriate diagram representation and cube/puzzle mathematics; it should not inherit the 3×3 assumptions. Progress is namespaced by stable set IDs, and case IDs must not be reassigned when display order changes. Adding a new pack does not require copying the whole app or its persistence system. No 2×2, big-cube, Skewb, Pyraminx or FTO data is included yet.

After changing a data pack, regenerate `src/data/diagrams.json` with `npm run generate:diagrams` and run the checks. App icons are generated from `public/icon.svg` with `npm run generate:icons` (requires Chrome).

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the MIT-licensed algorithm data attribution and library licenses. Caselook's own code is MIT licensed.
