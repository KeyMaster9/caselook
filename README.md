# Caselook

[Open Caselook](https://keymaster9.github.io/caselook/)

**Algorithms, one case at a time.** A minimal dark practice app for a real cube, with a csTimer-inspired scramble display, optional timer and a phone-friendly layout. No accounts, backend, analytics or remote API.

## What it does

- Tap the **puzzle icon at the top left** to open practice setup: **Puzzle → Method → Step**. **3×3** is selected by default. Choose **CFOP → F2L (41 cases) / OLL (57 cases) / PLL (21 cases)** for algorithm practice, or **Beginner’s method** for the separate seven-step learning path. Setup opens in a centred modal on every screen, with space around all four sides, a scrollable body and always-visible close/Done controls.
- Practice uses an open, unboxed canvas: independent mode pills and a compact timer toggle at the top, a large centred scramble with its colour/grip note immediately below, and a bottom dock for cube/algorithm hints and Again/Next (or accuracy results). Revealed hints sit above the dock. The dock stays clear of mobile navigation, including when content needs scrolling.
- Neutral **Light / Dark** interface modes under **Settings → Appearance → App theme**, with **Use device setting** as the default. The saved choice applies before the app loads, including offline; device mode follows OS changes. Cube colours are separate—choosing a blue last layer never makes the interface blue.
- **Settings → Cube colours** lets you choose white, yellow, blue, green, red or orange as the last layer. **Blue is the default**, including when loading older saves without this preference. All reference/practice/editor diagrams update, PLL side colours rotate as a physically valid whole scheme, and the holding instructions follow the selection. Colour preference is saved and included in backups.
- OLL cases sectioned by shape; PLL cases grouped into edges only, corners only, adjacent/diagonal corner swaps and G perms. Top-view diagrams include side stickers, with full side colours for PLL.
- Responsive group packing measures the library's available width and gives each group only the card columns it needs. Small groups fill spare row space alongside other groups; large groups wrap their cards. Phones keep one group per row with compact two-card columns. Filtering and resizing repack automatically without changing selections. The rendered order follows the packed rows, so keyboard navigation matches the visual order.
- Group headings expand/collapse their cases, with **Expand all / Collapse all** shortcuts. Open/closed state is saved separately for OLL and PLL, including in backups. Collapsed summaries pack together rather than sharing tall rows with expanded groups.
- **Mark group as learning** starts every not-yet-started case in that entire shape group, even when search shows only part of it. Already learnt cases, preferred algorithms and practice selection are kept. The separate **Add group to case set** action still controls practice membership; both bulk actions remain usable when the group is closed.
- Separate explicit practice selections, preferred algorithms and welcome flags for each set. Switching sets does not alter your selection in another set; timer/recognition preferences are shared.
- Optional execution timer, **off for new profiles**. Use the **Timer on / off** button beside the practice-mode selector, including on phones. Hold the timer or Space for at least 300 ms until ready, then release to start. Tap/press Space to stop. A short hold does not start a solve; Escape, losing focus or changing setup cancels an unfinished hold. The recent-times strip covers this visit; full per-algorithm execution history, targets and the timer preference are saved locally.
- The mobile timer has a large touch area with text selection, dragging and long-press copy menus disabled only inside the timer. Holding it does not scroll the page. Sliding outside the touch area or cancelling the gesture cancels the hold; secondary touches cannot start/stop another finger’s hold. Scrambles and algorithms remain selectable/copyable normally.
- The timer turning **ready-green** enters **solve focus**: everything except the timer, including the scramble, fades out over 180 ms. The timer stays exactly in its normal position and size; releasing starts the clock without interrupting the fade. No panels collapse and scrollbars are preserved, so nothing jumps. Everything fades back in when you stop or cancel the hold; reduced-motion preferences disable the animation. **Tap anywhere on the page** (or press Space/Enter) to stop a running timer. Fading controls become non-interactive immediately, and the entire stopping gesture is consumed so it cannot also reveal an answer, advance a case or click navigation. The initiating release/click never stops a newly started timer. Escape cancels without saving. Focus restores the previous hint states and cleans up if you leave the page.
- Clear **Add to case set** / **Remove from case set** buttons on every case. Add/remove a group, or all currently shown search/filter results. Library filters show All cases / In practice / Not selected without changing the practice set.
- Every selected case has an equal chance in random practice, regardless of learning status. Draws are independent and can repeat, so even a two-case set is not predictable alternation.
- Separate **Mark as learnt** and **Start learning** controls on every card. Completed cases can stay selected; removing a case never erases its progress or preferred algorithm. Use **Mark as in progress** or **Reset progress** to change learning progress explicitly.
- The library summary has three bars: **Total cases** (always full), **In progress**, and **Complete**, all measured against the entire algorithm set. Selection count is separate; adding/removing cases does not change these progress bars.
- Independent **Show cube / Hide cube** and **Show algorithm / Hide algorithm** controls. Check the cube's actual scramble orientation without revealing the moves, or show the moves without the diagram. Solve focus temporarily hides open hints without changing their state; they return after stopping, and reset for the next case.
- **Random-state scrambles**, generated locally: OLL preserves F2L and varies the PLL permutation; PLL preserves F2L and orientation, keeps the chosen PLL case, and varies its alignment. Revealed PLL solutions include both starting and finishing U adjustments.
- **Quick setups**, using the inverse of your saved algorithm, for instant repetition.
- The case name stays hidden until you show the algorithm by default. Settings can show case names or cube diagrams automatically, independently. Revealed solutions include the AUF correction.
- Use your preferred algorithm. The cube model checks that a replacement actually matches the selected case before saving.
- Progress and preferences saved in localStorage; JSON backup export and validated import.
- Installable PWA, including offline fonts and solver files. Production builds precache the entire app.

The initial OLL practice set selects the seven cross cases (OLL 21–27) and the two T cases (33 and 45). The original learning notes for these cases are retained, but never control selection. F2L and PLL start with no cases selected; add the cases you want to practise.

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

1. Tap the top-left puzzle icon to choose **3×3 → CFOP → F2L, OLL or PLL**. Use **Choose cases** in that modal, or the Cases navigation tab. In **Case library**, **Add to case set** and **Remove from case set** choose exactly the cases you want. Group and “all shown” actions follow the current filters. Track progress independently with **Start learning** and **Mark as learnt**.
2. Open **Practice**. It draws only from your saved selection, including learned cases. Open a case card if you want to change its preferred algorithm or optional learning status.
3. Follow the displayed holding instructions. By default, use **blue on top, white in front, green cross underneath** (standard scheme: red right, orange left). Change the last-layer colour in Settings if you use a different cross. **PLL starts from a fully solved cube.** OLL can start solved, or with F2L solved and the last layer already oriented.
4. Apply the scramble. Recognise the case, then perform your algorithm.
5. Use **Show cube** to check recognition/grip and **Show algorithm** if you forget the moves. These are separate controls. The displayed sequence includes any U-angle adjustment the setup needs.
6. Choose **Again** for another setup of that case, or **Next case** for the next rep. In OLL practice, you can apply the next scramble **without finishing PLL**. In PLL practice, finish the permutation and final U adjustment before the next scramble.

If a physical execution goes wrong, solve/reset the cube before applying another setup. There is no smart-cube connection pretending to verify your physical solve.

Apply the scramble before starting the timer; stop after completing the case. The timer does not automatically advance the case. Next/Again are disabled while timing. The first tap anywhere only stops the timer; controls work normally on the next tap. Escape cancels an unfinished attempt without recording a time. Leaving the practice page cancels unfinished timing and restores the normal interface.

Desktop shortcuts: **Space** = hold/release to start, press to stop (when timing is enabled); **N** = next case, **C** = show/hide cube, **Enter** = show/hide algorithm, **R** = repeat. During solve focus, Space/Enter stop, Escape cancels, and case/hint shortcuts are ignored. With Timer off, **Space** = next case. In the library, **/** focuses search. These do not intercept typing or dialogs.

## FTO · late Bencisco

Choose **Practice setup → Puzzle → FTO**. The path starts after the white centre and first two white triples. **Orange / grey colour-order fix** shows the case where both centres are solid and their yellow edges point the right way, but other edge sides are out of order. **Last two centre shapes** opens an illustrated gallery of 15 worked shapes. Use the labelled front and rear grip diagrams to match either green parked on BR (orange U, grey F) or grey parked on BR (green U, orange F), then tap a case to open its animation. These are worked examples, not a complete catalogue of all centre states.

Switch to **yellow U, white D** for the final white triple, yellow pair formation, the five paired corner cases, and the three final triangle cases (apparent swap and both three-cycle directions). Each case has a separate animation for setup from solved and for its solution. Front and rear are views, not rotations to execute. Lowercase `r` means a two-layer right turn; `R` and `U` turn only one layer.

The centre shape gallery mutes unrelated stickers by default; **Full colours** restores them. Its **Parity** section illustrates the orange/blue ↔ orange/purple exchange with a second swap on grey or green. A single isolated edge-pair exchange cannot be reached by legal turns.

## Pyraminx · L4E

Open **Practice setup → Puzzle → Pyraminx**. **Build the V** shows both insertions, **Five beginner finishes** assumes the whole bottom is solved, and **Full L4E** has all 35 cases. The default V is green; you can switch colours without changing the moves. The case diagrams show the top, with a swatch for the underside of the front-bottom edge. Try to recognise the case, then reveal or step through its solution, or animate its setup from solved. The selected case, base colour, and learnt marks are saved locally and in backups, independently of 3×3 and FTO. Algorithms are based on [Cubology’s L4E sheet](https://cubology.app/pyraminx/l4e/l4e.md) and [SpeedCubeDB](https://speedcubedb.com/a/Pyraminx/L4E); all setups and diagrams are generated locally.

**Scramble practice** generates a fresh FTO scramble locally using [cubing.js](https://js.cubing.net/cubing/scramble/). The lessons, animations and scrambler work offline once cached, and your FTO progress is backed up independently of 3×3. Case references include [wajimaji’s DianSheng-colour Bencisco guide](https://note.com/wajimaji/n/nc06ea912d878), [rumero’s L2C notes](https://note.com/rumero_n/n/n625c6f1fad8f), and [Yutong Liang’s illustrated guide](https://www.lyt0112.com/blog/fto-en). Diagrams and setups are generated locally from the move sequences.

## CFOP F2L

- Practise all **41 standard front-right pair cases**. The cross and other three pairs stay solved at the start. A 3D corner view colours the target pair and visible solved stickers, outlines the active slot, and greys unrelated last-layer stickers. Advanced cases with a piece trapped in another slot are not included.
- Open any F2L case to choose from **ten algorithms**, including the suggested default, or enter your own. All ten solve the same starting pose. The defaults use short, practical sequences and take [SpeedCubeDB](https://www.speedcubedb.com/a/3x3/F2L) community votes into account. See [third-party notices](THIRD_PARTY_NOTICES.md) for details.
- Start the scramble from solved or with the bottom two layers solved. **Quick** inverts your preferred algorithm; **random-state** varies the last layer and generates a setup locally. The answer includes U alignment and any return to the setup grip. Finish the pair and return to that grip before applying the next scramble; you don't need to solve the last layer between attempts.
- F2L choices, selection, accuracy sessions and timings are saved separately from OLL, PLL and the Beginner’s method. The pack and scrambles work offline.

Every OLL and PLL case also has verified alternatives in its case editor. Existing defaults and saved preferences stay unchanged. If you pick an alternative that uses a different starting angle, practice prepares that angle for you.

## Beginner’s method and animated cube lessons

Choose **3×3 → Beginner’s method** in practice setup. This separate layer-by-layer path uses:

1. First-layer cross
2. First-layer corners
3. Middle-layer edges
4. Last-layer cross
5. Position last-layer edges
6. Position last-layer corners
7. Twist last-layer corners

All seven beginner steps have interactive teaching lessons. Use **Next step / Previous step** or the **Learning path / Steps** overview to browse. Browsing saves your place, not completion or mastery.

The chosen beginner step and method are saved locally and included in backups. Existing saves continue opening their current CFOP set. Switching back to CFOP restores the last OLL/PLL set without changing selections, algorithms, accuracy sessions, execution histories or timing preferences. Beginner steps are not fake algorithm packs and do not generate CFOP scrambles or expose a timer.

### Cross: recognise, align, insert, restore

- Learn with **white on top and green in front by default**, without configuring anything. Optional colour, animation-speed and full-colour controls live under **Practice setup → Lesson colours & speed**, not on the lesson page. You can still choose any of the six cross colours and any of its four adjacent front colours. All six faces follow a physically consistent rotation of the cube’s colour scheme. These beginner preferences are separate from CFOP’s last-layer colours and are saved/backed up along with the selected example and animation speed; existing saved choices are preserved. Later beginner step overviews follow the same first-layer colour.
- **Only three reusable techniques are taught**, not a position catalogue: **Matching insertion** (cross sticker down: align with D′, then F2), **Adjacent insertion** (cross sticker sideways: align with D, then R F′ R′), and **Free a stuck edge** (R′ D′ R takes a middle edge down and restores the side; this example then reuses F2). Every demonstration starts with the other three cross edges solved and finishes with all four matched. Older position selections are interpreted as the appropriate technique without erasing preferences, algorithms or CFOP progress. The 18 legal last-edge states remain internal mathematical regression fixtures, not learner-facing cases.
- A local **3D cubie model** animates actual layer turns, with no downloaded assets, external service or WebGL requirement. By default, all four cross edges and their five matching centres are coloured; unrelated pieces are grey. The target edge has an inset outline. Other cross edges stay coloured even when temporarily moved out of their solved slots, making setup and restoration turns visible. The live count shows how many of the three other cross edges are currently matched, and the final state confirms all four edges match their centres. **Show all cube colours** additionally reveals the unrelated pieces.
- Visible stages explain the selected technique: **match centres → insert**, **line up → insert + restore**, or **take out → reuse matching insertion**. Bottom-layer alignment is demonstrated, not assumed. Each stage can contain several face turns; the entire adjacent insertion includes R F′ R′, not just F′. Selecting a stage jumps to its starting state; Play runs the complete solution and restoration turns. The real-cube guide explains how to align other starting positions without turning the solved top layer.
- Use **Play / Pause / Replay**, **Previous / Next move**, the reset icon or move chips to inspect individual moves. Short contextual instructions explain what each turn accomplishes. Slow/normal speeds and reduced-motion preferences are supported. Pausing finishes the current face turn; changing examples cancels the old playback.
- The lesson is arranged as one screen on ordinary phones, desktops and compact landscape screens: stage cards, cube, playback, move chips and concise feedback. It has no method badge, step count, grip/settings rows or inline layer tabs/dropdown. Very short portrait windows may scroll rather than clip the controls. **Lessons** opens a centred visual selector with exactly three choices: Matching insertion, Adjacent insertion and Free a stuck edge. Selection is saved and choosing a technique restarts its demonstration.
- The book icon (**Cube notation**) opens a centred, scrollable teaching modal explaining face letters, clockwise/prime/half-turn notation and sequence order. Dialogs pause lesson playback without resetting your place; closing returns focus to the opener. Colour/speed settings use the existing practice-setup dialog.
- Drag or use arrow keys on the 3D view to look around; the **View** menu contains **Top / front**, **Look underneath** and **Look behind**. Camera changes do not change the solving grip or rewrite the notation.
- **Try on cube** opens the real-cube instructions to read/copy the inverse moves that create the example from a solved cube. **Animate example preparation** demonstrates those moves inside the modal, independently of the main lesson. This preparation is explicitly distinguished from the alignment/setup stage used when solving an edge. These are legal cube states, not impossible isolated edge flips. On an arbitrary scramble the insertion solves the tracked edge, not the entire cube.
- A flipped or misplaced top edge is handled by **taking it down and reusing an insertion**, not learning a fourth algorithm. The freeing guide includes an optional animated flipped-top example: F2 removes it, then the same adjacent alignment and insertion finish it. Correctly matched top edges should be left alone. After freeing a middle edge, choose matching or adjacent according to where its cross-colour sticker faces; regrip between sequences to put its side-colour centre in front when necessary.
- Repeat for the other three cross edges, rotating the whole cube **between** sequences to put the next side centre in front. Keep the same grip **during** each sequence and finish all restoration moves. All four top stickers and their four side-centre matches must be correct before moving on.

### Corners: match the slot, insert, restore

- Continue from the cross into **First-layer corners**, using the same first-layer colour and front-face preferences. Keep the first-layer colour on top. Match a corner’s three colours to its three centres, regrip between sequences so its destination is top-front-right, and use bottom-layer turns to line it up underneath. Never rotate the solved top layer for alignment.
- **Lessons** opens four visual choices: **Right-side insertion** (align with D′, then R′ D′ R), **Front-side insertion** (align with D, then F D F′), **Colour underneath** (R′ D2 R D turns the sticker sideways, then reuse R′ D′ R), and **Free a stuck corner** (R′ D R takes a bad top corner down and restores the side; this example then reuses F D F′). The latter two reuse the first two insertions rather than teaching separate position-specific algorithms.
- Every example begins with the cross and the other three first-layer corners solved. All eight first-layer pieces stay coloured even during temporary movement; only the target corner is outlined. Counts show the restored cross edges and other corners, and completion confirms the whole first layer. Finish every turn in a sequence so the temporarily moved pieces return. On an arbitrary cube, repeat for each unsolved corner; a demonstration does not solve the other corners for you.
- The same compact cube, stage buttons, playback/stepping, camera controls, notation modal and **Try on cube** preparation guide are available. The longer move strip scrolls horizontally and follows the current move rather than expanding the page. Dialogs pause the main lesson without losing its position. The real-cube guide covers all three bottom-sticker orientations and twisted/wrong-slot top corners; correctly solved corners should be left alone. Never twist a corner by hand.
- Corner technique selection is saved separately from the cross technique and CFOP data, and included in backups. Older profiles gain the default right-side lesson without losing any previous choices.

### Middle edges: match the side sticker, choose left or right

- Turn the whole cube over so the solved **first layer is underneath**. The lesson automatically shows that grip (white underneath, yellow on top by default); your saved first-layer colour is not overwritten. Colour settings, notation help and inverse preparation moves use the same grip.
- Find a top-layer edge containing neither the first-layer nor last-layer colour. Turn U/U′/U2 to match its side-facing sticker to its centre, then regrip between sequences so that matched centre is in front. The upward sticker decides the direction: right-centre colour → **Insert to the right** (`U R U′ R′ U′ F′ U F`); left-centre colour → **Insert to the left** (`U′ L′ U L U F U′ F′`). The same two-colour edge can need either insertion depending on its orientation. Both lessons demonstrate alignment before insertion.
- **Free a stuck edge** reuses those insertions: insert a temporary top edge into the bad middle slot to push the stuck edge onto the top layer. Finish restoring the first layer, align the freed edge, and choose left/right normally. The main animation repairs a flipped front-right edge with right insertion → U2 → right insertion. **Try on cube → Animate an edge in the wrong slot** also demonstrates left extraction and right reinsertion. A temporary replacement may contain the last-layer colour; never flip an edge by hand.
- Exactly three visual lesson choices, the same compact playback controls and notation/preparation modals, and a horizontally scrolling move strip keep the main lesson on one screen. All eight first-layer pieces and four middle edges stay coloured during temporary movement; the target is outlined. Counts distinguish first-layer restoration from solving the target. Every main example starts with the first layer and the other three middle edges solved. The wrong-slot example honestly starts with only two other middle edges solved, since a misplaced edge occupies another edge’s slot.
- Selection is saved independently from cross/corners and CFOP data, including in backups. Older saves acquire the right-insertion default without losing any saved work. Repeat for all four middle edges and check that the bottom two rows match their side centres; the last layer need not be solved yet.

The renderer uses integer piece positions and sticker normals; unit tests independently compare every example and intermediate turn with cubing.js. All three lessons work offline, including under a GitHub Pages repository subpath.

This beginner variant positions corners before orienting them. CFOP instead follows **Cross → F2L → OLL → PLL**; the two methods are not interchangeable labels for the same order.

## Accuracy practice

Choose **Accuracy practice** above the practice screen, then set a target from **1–20 successes per case**. The default is **3 consecutive successes**. **Total successes** is also available: mistakes count against accuracy without erasing earlier successes.

- The session copies your selected cases, preferred algorithms and setup-generation options when you start. Editing the library later does not alter that session. Cases are drawn equally from the ones still remaining; repeats are possible.
- After applying the scramble and executing your algorithm, use **Completed OLL / Completed PLL** or **Made a mistake**. This is self-reported execution accuracy, not automatic cube detection.
- Reaching the target removes a case **only from the current session’s mix**. Saved case selection and learning status are never changed by accuracy practice.
- A mistake pauses for recovery. **Solve the cube completely**, then press **Cube solved — continue** before applying another scramble. The displayed original solution is not a repair sequence for an arbitrary misexecuted state.
- Cube and algorithm hints remain independent. Algorithm-hinted attempts are logged separately, but the outcome is still whatever you report. The optional hold timer works here too; it does not decide whether an attempt was correct.
- Switching to **Free practice** pauses the challenge. Reloading or returning restores the exact current scramble, including a pending recovery. Do not apply the same setup twice if your cube is already set up. If the cube has changed, solve it and reapply that setup once.
- Once all cases clear—or you choose **Finish session**—results show overall and per-case accuracy, attempts, successes, mistakes and algorithm-hint use. Accuracy is correct attempts divided by recorded attempts; untouched cases have no score. Sort by most mistakes, lowest accuracy or highest accuracy and compare attempt counts, especially for small samples.
- **Practise mistakes again** prepares a new session containing only cases that had mistakes, without editing your saved selection. Starting a new session archives the old one; the five most recent previous sessions are retained.
- Sessions, results and targets are saved locally per algorithm set and included in backups. Older saves migrate to Free practice with their selections, custom algorithms and learning progress intact. Unreported attempts and setup-generation errors never count as mistakes.

## Execution history and speed goals

Stop the timer after executing an algorithm to save its time. Open **Execution history** next to the timer, or open any case in the library, to see:

- The saved algorithm, personal best, arithmetic mean, mean of the last 5 successful executions, **Ao12**, and number of successful times under the target. Ao12 uses the latest 12 successful timings, removes one fastest and one slowest, then averages the remaining 10. It stays blank until 12 successful times are available and updates when recordings are corrected. Mistakes/excluded times are omitted rather than scored as competition DNFs. Ao12 is also shown beside the timer and in library speed summaries when available; the goal criterion remains the mean of 5.
- A chart of up to the latest 50 successful executions, with a target line and a fitted linear trend once there are at least 5 points. The horizontal axis is attempt order, not elapsed calendar time.
- A target per case, **sub-1 second by default**. A case reaches its execution goal when its latest 5 successful times average strictly below its target; one lucky PB is not enough. The library’s **Execution goals** overview shows progress across the selected cases and the whole set.
- Individual recordings, the exact solution shown (including AUF), and controls to mark a mistake, exclude an accidental time or count a corrected recording as successful. Mistakes/excluded times remain in history but never improve execution means, PBs or goal status. These corrections do not rewrite accuracy-session results.

**Practise current algorithm** starts a single-case execution drill with the timer enabled, even if that case is not in your selected set. **Again** or **Next case** generates another setup for that same case. **Back to selected cases** exits without changing your saved selection or learning status. Apply each fresh setup from the appropriate starting state before timing the moves; stop after the algorithm, not after scrambling. Timings include the U adjustments you choose to execute, so keep the setup/grip consistent when comparing technique.

Free-practice times are assumed successful when stopped; correct/exclude mistakes in the history. In Accuracy practice, a stopped time waits for **Completed OLL / PLL** or **Made a mistake**, and is saved with that outcome. The pending time survives reloads. Reset discards it, and unreported/unfinished attempts never enter the execution statistics. A tap while timing only stops the clock; choose a result after the controls return to record the outcome.

History is scoped to the puzzle/set, case and actual move sequence. Changing algorithms preserves old times but does not mix them with the new sequence. Earlier variants are selectable in the history; whitespace and trigger parentheses do not split the same sequence. Goals, histories and pending times are included in backups, and older saves acquire empty histories without changing their progress. Up to **200 recordings per case** and **2,000 per algorithm set** are kept; the oldest recordings are removed when a limit is reached. Backup imports accept up to 8 MB.

## Put it on GitHub Pages

This folder is a standalone project. Upload **the contents of this folder** as the root of a new GitHub repository, including `.github`, `package.json` and `package-lock.json`. Do not upload `node_modules`, `dist` or the surrounding `charlies` project.

1. Create your repository and push the files to its `main` branch.
2. In the repository's **Settings → Pages**, select **GitHub Actions** as the source.
3. Run **Build and deploy to GitHub Pages** from the Actions tab if the initial run happened before Pages was enabled.
4. Open the URL shown by the deploy job. Subsequent pushes to `main` rebuild and deploy it.

The included workflow runs the unit tests and all 119-case cube checks before publishing `dist`. All asset, manifest and service-worker URLs are relative, so normal `https://your-name.github.io/repository-name/` project URLs are supported without editing a base path. Hash navigation avoids refresh/404 issues.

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

Checks cover every bundled algorithm, distinct cases, diagram consistency, preservation of solved pieces, AUF, preferred-algorithm validation, random-state scrambles and continuous practice. Browser tests exercise mobile layout, worker solving, isolated progress, legacy migration, custom algorithms, backups, timers, recognition mode and fresh offline reloads.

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
