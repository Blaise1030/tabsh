# Changelog

## v1.22.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.22.0...v1.22.1)

### Fixes

- **board:** The open row has no outline, only its fill ([6c9925da](https://github.com/Blaise1030/tabsh/commit/6c9925da))

## v1.22.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.21.0...v1.22.0)

### Features

- **sound:** Play typing sounds with clackety, 22 switches ([b81d0da1](https://github.com/Blaise1030/tabsh/commit/b81d0da1))

### Fixes

- **web:** Keep tags in the browser when the daemon keeps none, and never drop them unsaved ([62ca824f](https://github.com/Blaise1030/tabsh/commit/62ca824f))
- **sound:** Stay silent until a pack loads, as before ([c1613a83](https://github.com/Blaise1030/tabsh/commit/c1613a83))

## v1.21.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.20.0...v1.21.0)

### Features

- **board:** Keep card tags in the daemon, with routes and a live event ([0c8c1fff](https://github.com/Blaise1030/tabsh/commit/0c8c1fff))
- **cli:** Tabsh new --tag, and tabsh list shows each card's tags ([78e24984](https://github.com/Blaise1030/tabsh/commit/78e24984))
- **cli:** Tabsh tag add ([remove changes a card's tags](https://github.com/Blaise1030/tabsh/commit/remove changes a card's tags))
- **web:** The board reads and writes the daemon's tags, moving the browser's up once ([eb8ad533](https://github.com/Blaise1030/tabsh/commit/eb8ad533))

## v1.20.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.19.0...v1.20.0)

### Features

- **board:** Open a row's hovercard beside the session ([7fcd5f31](https://github.com/Blaise1030/tabsh/commit/7fcd5f31))

## v1.19.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.17.0...v1.19.0)

### Features

- **factory:** A command run with a limit can take a standard input (F3.4) ([fcf2b08d](https://github.com/Blaise1030/tabsh/commit/fcf2b08d))
- **factory:** A gh write can take its JSON body on standard input (F3.4) ([27389adc](https://github.com/Blaise1030/tabsh/commit/27389adc))
- **factory:** Check request images and commit them on their own branch (F2.1, F3.1, F3.2, F3.4) ([b440884f](https://github.com/Blaise1030/tabsh/commit/b440884f))
- **factory:** New request takes images and links them under the description (F2.2-F2.5, F3.1, F3.3, F3.5) ([d6a1a04a](https://github.com/Blaise1030/tabsh/commit/d6a1a04a))
- **factory:** Attach images in New request (F1.1, F1.4, F1.6) ([e765b6b4](https://github.com/Blaise1030/tabsh/commit/e765b6b4))
- **factory:** Request images upload with gh issue create --attach from a staging folder (F2.1-F2.6, F3.4) ([35ba3933](https://github.com/Blaise1030/tabsh/commit/35ba3933))
- **factory:** The sidebar says to check an issue whose images may not all have uploaded (F2.5) ([37da69b7](https://github.com/Blaise1030/tabsh/commit/37da69b7))
- **factory:** Paste and drop images into New request, with type and limit hints ([a35d1ea6](https://github.com/Blaise1030/tabsh/commit/a35d1ea6))

### Fixes

- **factory:** Request images: refuse a device before reading the body, show a sent name on one short line, one image request per repo at a time (review) ([1cea0e01](https://github.com/Blaise1030/tabsh/commit/1cea0e01))
- **factory:** Attach images is disabled while a request is sent (review) ([11aff24a](https://github.com/Blaise1030/tabsh/commit/11aff24a))
- **factory:** Request images: file on a task of its own, clear only the daemon's own staging folders once listening (review) ([5ab0f7ee](https://github.com/Blaise1030/tabsh/commit/5ab0f7ee))
- **board:** Drop the tabsh/<new card> label beside the Worktree toggle ([cad097a9](https://github.com/Blaise1030/tabsh/commit/cad097a9))
- **board:** Tighten test name and cite main SHA for #512 ([#512](https://github.com/Blaise1030/tabsh/issues/512))
- **factory:** Paste images anywhere in New request; text with a picture pastes as text ([a55859f2](https://github.com/Blaise1030/tabsh/commit/a55859f2))
- **build:** Stop rebuilding the crate on every build without the web app ([30afb0a5](https://github.com/Blaise1030/tabsh/commit/30afb0a5))

## v1.18.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.3...v1.18.0)

### Features

- **factory:** A request becomes a spec card and a PR awaiting approval ([1b7f8f7a](https://github.com/Blaise1030/tabsh/commit/1b7f8f7a))
- **factory:** The loop publishes a snapshot and the daemon serves it ([d9fac8cc](https://github.com/Blaise1030/tabsh/commit/d9fac8cc))
- **factory:** The view's pure model: lanes, rail order, stale rule ([d35debc0](https://github.com/Blaise1030/tabsh/commit/d35debc0))
- **factory:** Approving the spec on GitHub starts only the plan ([42145d09](https://github.com/Blaise1030/tabsh/commit/42145d09))
- **factory:** The Factory view, its toggle with a count, and the palette entry ([74bf5dcc](https://github.com/Blaise1030/tabsh/commit/74bf5dcc))
- **factory:** A second or stuck factory is handled ([4d5fa27c](https://github.com/Blaise1030/tabsh/commit/4d5fa27c))
- **factory:** Demo daemon answers the factory routes; docs; embedded app rebuilt ([4b4f4f79](https://github.com/Blaise1030/tabsh/commit/4b4f4f79))
- **panel:** Merge button on an open PR in the Pull request tab ([c9f2a684](https://github.com/Blaise1030/tabsh/commit/c9f2a684))
- **factory:** Cards run on the chosen agent provider ([d2909a3f](https://github.com/Blaise1030/tabsh/commit/d2909a3f))
- **panel:** Icon-only Merge button so a PR row keeps its layout ([1211f110](https://github.com/Blaise1030/tabsh/commit/1211f110))
- **factory:** The Factory view looks like tabsh: board-style cards, no borders, a poll countdown ([869682a7](https://github.com/Blaise1030/tabsh/commit/869682a7))
- **board:** The New card prompt is the chat Composer's frame ([6dad6de5](https://github.com/Blaise1030/tabsh/commit/6dad6de5))
- **factory:** Each stage is a card joined by arrows, and clicking a card opens it ([b9a1b5c4](https://github.com/Blaise1030/tabsh/commit/b9a1b5c4))
- **factory:** The view is one canvas of nodes joined by arrows ([c6b4cb75](https://github.com/Blaise1030/tabsh/commit/c6b4cb75))
- **panel:** Primary Merge button on the title row that asks to confirm first ([d6759ef3](https://github.com/Blaise1030/tabsh/commit/d6759ef3))
- **factory:** Nodes are board-style cards with a minimum size; the rail folds, on its own tone ([6066a20c](https://github.com/Blaise1030/tabsh/commit/6066a20c))
- **factory:** The canvas is white in light mode and black in dark mode ([a8232d41](https://github.com/Blaise1030/tabsh/commit/a8232d41))
- **board:** The composer takes a header and a toolbar; New card's controls live in them ([251f4b9e](https://github.com/Blaise1030/tabsh/commit/251f4b9e))
- **factory:** Read the spec or plan at its gate, in the card's file pane ([51ea4c5f](https://github.com/Blaise1030/tabsh/commit/51ea4c5f))
- **board:** The composer is the card; the agent chip moves into its toolbar ([eb72e715](https://github.com/Blaise1030/tabsh/commit/eb72e715))
- **factory:** Approving the plan starts the track card; ready slices build, up to three at once ([8a9a9caa](https://github.com/Blaise1030/tabsh/commit/8a9a9caa))
- **factory:** A building lane fans its slices out with a count for each state ([80a6cdf2](https://github.com/Blaise1030/tabsh/commit/80a6cdf2))
- **board:** The New card status and tags chips move to the composer's header ([c345875a](https://github.com/Blaise1030/tabsh/commit/c345875a))
- **factory:** POST /api/factory/approve adds the approved label from the view ([d2a4b87a](https://github.com/Blaise1030/tabsh/commit/d2a4b87a))
- **factory:** POST /api/factory/approve adds the approved label from the view ([bf55c684](https://github.com/Blaise1030/tabsh/commit/bf55c684))
- **factory:** A card made from a factory card's terminal stays off the board; done stages lose their worktree ([7f96f8a2](https://github.com/Blaise1030/tabsh/commit/7f96f8a2))
- **factory:** Approve on the gate row, with a confirm and the daemon's own answer ([50329133](https://github.com/Blaise1030/tabsh/commit/50329133))
- **factory:** The Factory view lists a factory card's subtask cards under Other cards ([917fe228](https://github.com/Blaise1030/tabsh/commit/917fe228))
- **factory:** Several repos in one Factory view ([1067b733](https://github.com/Blaise1030/tabsh/commit/1067b733))
- **factory:** Verify merged slices and close the feature on an accepted report ([c06c98ee](https://github.com/Blaise1030/tabsh/commit/c06c98ee))
- **factory:** The verify stop in the Factory view; Read report and Approve report ([8764bc0b](https://github.com/Blaise1030/tabsh/commit/8764bc0b))
- **factory:** POST /api/factory/request files a request issue ([645dc08e](https://github.com/Blaise1030/tabsh/commit/645dc08e))
- **factory:** The Factory view's sidebar, with New request ([1251d477](https://github.com/Blaise1030/tabsh/commit/1251d477))
- **factory:** The daemon serves the Factory page at /app/factory/ (F14.1) ([b6a1657c](https://github.com/Blaise1030/tabsh/commit/b6a1657c))
- **factory:** The Factory is a page of its own, not a mode of the board (F14) ([c685d0e1](https://github.com/Blaise1030/tabsh/commit/c685d0e1))
- **factory:** Tabsh factory --supervised exits when its stdin ends ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Parse the account's pushable repos and a repo's missing labels ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Run_with_timeout hands its process group to the caller ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The supervisor clones an added repo and starts its loop ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** TABSH_FACTORY_CONCURRENCY sets how many build cards run at once ([0b75a019](https://github.com/Blaise1030/tabsh/commit/0b75a019))
- **factory:** Routes to list repos, read their labels and add one ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The page's model of added repos and the Add repo list ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Add repo on the Factory page, and a row per added repo ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** POST /api/factory/repos creates the missing labels when create_labels says so ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** Add repo names the missing labels and asks to create them; signed out, it says to run gh auth login ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** Restart an exited loop, log its output, start loops with the daemon ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** A stopped row says when it retries, and the request note names its state ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** Remove an added repo, and reuse its clone when it is added again ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove under each added repo's row, asking first ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **chat:** Start a GUI card's agent on the model picked at create ([d4d924e6](https://github.com/Blaise1030/tabsh/commit/d4d924e6))
- **board:** New card picks the agent, its model and TUI or GUI in one picker ([c9f82c0e](https://github.com/Blaise1030/tabsh/commit/c9f82c0e))

### Fixes

- **factory:** Review fixes: own-repo PRs, own markers, stricter repo and login names ([5b3a39fb](https://github.com/Blaise1030/tabsh/commit/5b3a39fb))
- **factory:** A head back at an older marked sha gets a fresh marker; odd branch names are an error ([fdc82c41](https://github.com/Blaise1030/tabsh/commit/fdc82c41))
- **factory:** Kill the whole process group when a gh call times out ([096dbec7](https://github.com/Blaise1030/tabsh/commit/096dbec7))
- **factory:** Review fixes: a question outranks blocked, the snapshot always validates, stronger view tests ([c2d88ae0](https://github.com/Blaise1030/tabsh/commit/c2d88ae0))
- **factory:** Unreadable settings block nothing; refuse an empty --provider ([f4b40fce](https://github.com/Blaise1030/tabsh/commit/f4b40fce))
- **panel:** Per-PR merge errors, say when a merge is not yet reported, cap gh output ([b752d2d0](https://github.com/Blaise1030/tabsh/commit/b752d2d0))
- **board:** Keep the New card prompt's type size; build its key listener once ([87204b3c](https://github.com/Blaise1030/tabsh/commit/87204b3c))
- **factory:** Node height fits its content; the minimum is on width only ([4f58ac38](https://github.com/Blaise1030/tabsh/commit/4f58ac38))
- **factory:** Review fixes for the slice loop ([10390b69](https://github.com/Blaise1030/tabsh/commit/10390b69))
- **factory:** A gate document must be a real file inside the worktree ([92e7f994](https://github.com/Blaise1030/tabsh/commit/92e7f994))
- **factory:** Approve sends the version the page showed; a failed gh reopens only its own gate; a device token cannot publish a snapshot ([1cc9b775](https://github.com/Blaise1030/tabsh/commit/1cc9b775))
- **factory:** The loop keeps the worktree of a card that is still running, and says a failed removal once ([98fbe423](https://github.com/Blaise1030/tabsh/commit/98fbe423))
- **factory:** Review fixes: the 256 KB limit is tested by size, the rail breaks ties by repo ([18ae130e](https://github.com/Blaise1030/tabsh/commit/18ae130e))
- **factory:** Fakes for the merged traits, and rebuild the embedded app ([31a6fc77](https://github.com/Blaise1030/tabsh/commit/31a6fc77))
- **factory:** Approve test for two repos with the same issue, unambiguous lane anchors; rebuild bundle ([65adfabd](https://github.com/Blaise1030/tabsh/commit/65adfabd))
- **factory:** Review pass 1 on the verify stage ([6e40838a](https://github.com/Blaise1030/tabsh/commit/6e40838a))
- **factory:** A verify retry marks its round before the card starts ([d08445a0](https://github.com/Blaise1030/tabsh/commit/d08445a0))
- **factory:** Stop a hung gh, refuse a duplicate request and line-breaking titles ([78796243](https://github.com/Blaise1030/tabsh/commit/78796243))
- **factory:** Keep focus across refreshes, clear stale notes, name stopped factories ([bd36bcb2](https://github.com/Blaise1030/tabsh/commit/bd36bcb2))
- **factory:** The Factory page makes no card and opens on its lanes (F14) ([96dffcd6](https://github.com/Blaise1030/tabsh/commit/96dffcd6))
- **factory:** An owner never starts with '.', so it can't be .cloning ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **board:** New card picker opens on its first row; no focus ring round the composer ([5d885852](https://github.com/Blaise1030/tabsh/commit/5d885852))
- **factory:** List the account's repos a page at a time, each under its own limit ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The daemon's shutdown kills a clone under way ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A loop starts only for the repo's current clone, and lets go of its group on exit ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A clone that ends keeps the .cloning folders of one under way ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A repo name in another case is the same repo ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Retry sends once, and a later open of Add repo keeps its own list ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Add repo stays open while an add writes labels, reads them again after a refusal, and offers gh auth login only when gh failed ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** A stopped loop's reason names its signal and skips the backtrace note; its group dies with it ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** Remove deletes nothing through a symlink under .cloning ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove waits for a stopped clone's cleanup, so adding again keeps the new clone ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove finishes on a thread of its own, even if the page goes away ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove sends once while the repo stops ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **daemon:** Drop an unfilled {model}; apply a picked model, then forget it ([a1d0d12a](https://github.com/Blaise1030/tabsh/commit/a1d0d12a))
- **board:** Editing a card keeps its agent and model; one settings write ([0ed50471](https://github.com/Blaise1030/tabsh/commit/0ed50471))
- A {model} inside a flag's value takes the flag; Edit card keeps its model ([c9b23137](https://github.com/Blaise1030/tabsh/commit/c9b23137))

## v1.17.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.3...v1.17.0)

### Features

- **factory:** A request becomes a spec card and a PR awaiting approval ([1b7f8f7a](https://github.com/Blaise1030/tabsh/commit/1b7f8f7a))
- **factory:** The loop publishes a snapshot and the daemon serves it ([d9fac8cc](https://github.com/Blaise1030/tabsh/commit/d9fac8cc))
- **factory:** The view's pure model: lanes, rail order, stale rule ([d35debc0](https://github.com/Blaise1030/tabsh/commit/d35debc0))
- **factory:** Approving the spec on GitHub starts only the plan ([42145d09](https://github.com/Blaise1030/tabsh/commit/42145d09))
- **factory:** The Factory view, its toggle with a count, and the palette entry ([74bf5dcc](https://github.com/Blaise1030/tabsh/commit/74bf5dcc))
- **factory:** A second or stuck factory is handled ([4d5fa27c](https://github.com/Blaise1030/tabsh/commit/4d5fa27c))
- **factory:** Demo daemon answers the factory routes; docs; embedded app rebuilt ([4b4f4f79](https://github.com/Blaise1030/tabsh/commit/4b4f4f79))
- **panel:** Merge button on an open PR in the Pull request tab ([c9f2a684](https://github.com/Blaise1030/tabsh/commit/c9f2a684))
- **factory:** Cards run on the chosen agent provider ([d2909a3f](https://github.com/Blaise1030/tabsh/commit/d2909a3f))
- **panel:** Icon-only Merge button so a PR row keeps its layout ([1211f110](https://github.com/Blaise1030/tabsh/commit/1211f110))
- **factory:** The Factory view looks like tabsh: board-style cards, no borders, a poll countdown ([869682a7](https://github.com/Blaise1030/tabsh/commit/869682a7))
- **board:** The New card prompt is the chat Composer's frame ([6dad6de5](https://github.com/Blaise1030/tabsh/commit/6dad6de5))
- **factory:** Each stage is a card joined by arrows, and clicking a card opens it ([b9a1b5c4](https://github.com/Blaise1030/tabsh/commit/b9a1b5c4))
- **factory:** The view is one canvas of nodes joined by arrows ([c6b4cb75](https://github.com/Blaise1030/tabsh/commit/c6b4cb75))
- **panel:** Primary Merge button on the title row that asks to confirm first ([d6759ef3](https://github.com/Blaise1030/tabsh/commit/d6759ef3))
- **factory:** Nodes are board-style cards with a minimum size; the rail folds, on its own tone ([6066a20c](https://github.com/Blaise1030/tabsh/commit/6066a20c))
- **factory:** The canvas is white in light mode and black in dark mode ([a8232d41](https://github.com/Blaise1030/tabsh/commit/a8232d41))
- **board:** The composer takes a header and a toolbar; New card's controls live in them ([251f4b9e](https://github.com/Blaise1030/tabsh/commit/251f4b9e))
- **factory:** Read the spec or plan at its gate, in the card's file pane ([51ea4c5f](https://github.com/Blaise1030/tabsh/commit/51ea4c5f))
- **board:** The composer is the card; the agent chip moves into its toolbar ([eb72e715](https://github.com/Blaise1030/tabsh/commit/eb72e715))
- **factory:** Approving the plan starts the track card; ready slices build, up to three at once ([8a9a9caa](https://github.com/Blaise1030/tabsh/commit/8a9a9caa))
- **factory:** A building lane fans its slices out with a count for each state ([80a6cdf2](https://github.com/Blaise1030/tabsh/commit/80a6cdf2))
- **board:** The New card status and tags chips move to the composer's header ([c345875a](https://github.com/Blaise1030/tabsh/commit/c345875a))
- **factory:** POST /api/factory/approve adds the approved label from the view ([d2a4b87a](https://github.com/Blaise1030/tabsh/commit/d2a4b87a))
- **factory:** POST /api/factory/approve adds the approved label from the view ([bf55c684](https://github.com/Blaise1030/tabsh/commit/bf55c684))
- **factory:** A card made from a factory card's terminal stays off the board; done stages lose their worktree ([7f96f8a2](https://github.com/Blaise1030/tabsh/commit/7f96f8a2))
- **factory:** Approve on the gate row, with a confirm and the daemon's own answer ([50329133](https://github.com/Blaise1030/tabsh/commit/50329133))
- **factory:** The Factory view lists a factory card's subtask cards under Other cards ([917fe228](https://github.com/Blaise1030/tabsh/commit/917fe228))
- **factory:** Several repos in one Factory view ([1067b733](https://github.com/Blaise1030/tabsh/commit/1067b733))
- **factory:** Verify merged slices and close the feature on an accepted report ([c06c98ee](https://github.com/Blaise1030/tabsh/commit/c06c98ee))
- **factory:** The verify stop in the Factory view; Read report and Approve report ([8764bc0b](https://github.com/Blaise1030/tabsh/commit/8764bc0b))
- **factory:** POST /api/factory/request files a request issue ([645dc08e](https://github.com/Blaise1030/tabsh/commit/645dc08e))
- **factory:** The Factory view's sidebar, with New request ([1251d477](https://github.com/Blaise1030/tabsh/commit/1251d477))
- **factory:** The daemon serves the Factory page at /app/factory/ (F14.1) ([b6a1657c](https://github.com/Blaise1030/tabsh/commit/b6a1657c))
- **factory:** The Factory is a page of its own, not a mode of the board (F14) ([c685d0e1](https://github.com/Blaise1030/tabsh/commit/c685d0e1))
- **factory:** Tabsh factory --supervised exits when its stdin ends ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Parse the account's pushable repos and a repo's missing labels ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Run_with_timeout hands its process group to the caller ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The supervisor clones an added repo and starts its loop ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** TABSH_FACTORY_CONCURRENCY sets how many build cards run at once ([0b75a019](https://github.com/Blaise1030/tabsh/commit/0b75a019))
- **factory:** Routes to list repos, read their labels and add one ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The page's model of added repos and the Add repo list ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Add repo on the Factory page, and a row per added repo ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** POST /api/factory/repos creates the missing labels when create_labels says so ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** Add repo names the missing labels and asks to create them; signed out, it says to run gh auth login ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** Restart an exited loop, log its output, start loops with the daemon ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** A stopped row says when it retries, and the request note names its state ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** Remove an added repo, and reuse its clone when it is added again ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove under each added repo's row, asking first ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **chat:** Start a GUI card's agent on the model picked at create ([d4d924e6](https://github.com/Blaise1030/tabsh/commit/d4d924e6))
- **board:** New card picks the agent, its model and TUI or GUI in one picker ([c9f82c0e](https://github.com/Blaise1030/tabsh/commit/c9f82c0e))

### Fixes

- **factory:** Review fixes: own-repo PRs, own markers, stricter repo and login names ([5b3a39fb](https://github.com/Blaise1030/tabsh/commit/5b3a39fb))
- **factory:** A head back at an older marked sha gets a fresh marker; odd branch names are an error ([fdc82c41](https://github.com/Blaise1030/tabsh/commit/fdc82c41))
- **factory:** Kill the whole process group when a gh call times out ([096dbec7](https://github.com/Blaise1030/tabsh/commit/096dbec7))
- **factory:** Review fixes: a question outranks blocked, the snapshot always validates, stronger view tests ([c2d88ae0](https://github.com/Blaise1030/tabsh/commit/c2d88ae0))
- **factory:** Unreadable settings block nothing; refuse an empty --provider ([f4b40fce](https://github.com/Blaise1030/tabsh/commit/f4b40fce))
- **panel:** Per-PR merge errors, say when a merge is not yet reported, cap gh output ([b752d2d0](https://github.com/Blaise1030/tabsh/commit/b752d2d0))
- **board:** Keep the New card prompt's type size; build its key listener once ([87204b3c](https://github.com/Blaise1030/tabsh/commit/87204b3c))
- **factory:** Node height fits its content; the minimum is on width only ([4f58ac38](https://github.com/Blaise1030/tabsh/commit/4f58ac38))
- **factory:** Review fixes for the slice loop ([10390b69](https://github.com/Blaise1030/tabsh/commit/10390b69))
- **factory:** A gate document must be a real file inside the worktree ([92e7f994](https://github.com/Blaise1030/tabsh/commit/92e7f994))
- **factory:** Approve sends the version the page showed; a failed gh reopens only its own gate; a device token cannot publish a snapshot ([1cc9b775](https://github.com/Blaise1030/tabsh/commit/1cc9b775))
- **factory:** The loop keeps the worktree of a card that is still running, and says a failed removal once ([98fbe423](https://github.com/Blaise1030/tabsh/commit/98fbe423))
- **factory:** Review fixes: the 256 KB limit is tested by size, the rail breaks ties by repo ([18ae130e](https://github.com/Blaise1030/tabsh/commit/18ae130e))
- **factory:** Fakes for the merged traits, and rebuild the embedded app ([31a6fc77](https://github.com/Blaise1030/tabsh/commit/31a6fc77))
- **factory:** Approve test for two repos with the same issue, unambiguous lane anchors; rebuild bundle ([65adfabd](https://github.com/Blaise1030/tabsh/commit/65adfabd))
- **factory:** Review pass 1 on the verify stage ([6e40838a](https://github.com/Blaise1030/tabsh/commit/6e40838a))
- **factory:** A verify retry marks its round before the card starts ([d08445a0](https://github.com/Blaise1030/tabsh/commit/d08445a0))
- **factory:** Stop a hung gh, refuse a duplicate request and line-breaking titles ([78796243](https://github.com/Blaise1030/tabsh/commit/78796243))
- **factory:** Keep focus across refreshes, clear stale notes, name stopped factories ([bd36bcb2](https://github.com/Blaise1030/tabsh/commit/bd36bcb2))
- **factory:** The Factory page makes no card and opens on its lanes (F14) ([96dffcd6](https://github.com/Blaise1030/tabsh/commit/96dffcd6))
- **factory:** An owner never starts with '.', so it can't be .cloning ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **board:** New card picker opens on its first row; no focus ring round the composer ([5d885852](https://github.com/Blaise1030/tabsh/commit/5d885852))
- **factory:** List the account's repos a page at a time, each under its own limit ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** The daemon's shutdown kills a clone under way ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A loop starts only for the repo's current clone, and lets go of its group on exit ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A clone that ends keeps the .cloning folders of one under way ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** A repo name in another case is the same repo ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Retry sends once, and a later open of Add repo keeps its own list ([#482](https://github.com/Blaise1030/tabsh/pull/482))
- **factory:** Add repo stays open while an add writes labels, reads them again after a refusal, and offers gh auth login only when gh failed ([#484](https://github.com/Blaise1030/tabsh/pull/484))
- **factory:** A stopped loop's reason names its signal and skips the backtrace note; its group dies with it ([#483](https://github.com/Blaise1030/tabsh/pull/483))
- **factory:** Remove deletes nothing through a symlink under .cloning ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove waits for a stopped clone's cleanup, so adding again keeps the new clone ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove finishes on a thread of its own, even if the page goes away ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **factory:** Remove sends once while the repo stops ([#485](https://github.com/Blaise1030/tabsh/pull/485))
- **daemon:** Drop an unfilled {model}; apply a picked model, then forget it ([a1d0d12a](https://github.com/Blaise1030/tabsh/commit/a1d0d12a))
- **board:** Editing a card keeps its agent and model; one settings write ([0ed50471](https://github.com/Blaise1030/tabsh/commit/0ed50471))
- A {model} inside a flag's value takes the flag; Edit card keeps its model ([c9b23137](https://github.com/Blaise1030/tabsh/commit/c9b23137))

## v1.16.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.3...v1.16.0)

### Features

- **panel:** Merge button on an open PR in the Pull request tab ([c9f2a684](https://github.com/Blaise1030/tabsh/commit/c9f2a684))
- **panel:** Icon-only Merge button so a PR row keeps its layout ([1211f110](https://github.com/Blaise1030/tabsh/commit/1211f110))
- **board:** The New card prompt is the chat Composer's frame ([6dad6de5](https://github.com/Blaise1030/tabsh/commit/6dad6de5))
- **panel:** Primary Merge button on the title row that asks to confirm first ([d6759ef3](https://github.com/Blaise1030/tabsh/commit/d6759ef3))
- **board:** The composer takes a header and a toolbar; New card's controls live in them ([251f4b9e](https://github.com/Blaise1030/tabsh/commit/251f4b9e))
- **board:** The composer is the card; the agent chip moves into its toolbar ([eb72e715](https://github.com/Blaise1030/tabsh/commit/eb72e715))
- **board:** The New card status and tags chips move to the composer's header ([c345875a](https://github.com/Blaise1030/tabsh/commit/c345875a))

### Fixes

- **panel:** Per-PR merge errors, say when a merge is not yet reported, cap gh output ([b752d2d0](https://github.com/Blaise1030/tabsh/commit/b752d2d0))
- **board:** Keep the New card prompt's type size; build its key listener once ([87204b3c](https://github.com/Blaise1030/tabsh/commit/87204b3c))

## v1.15.3

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.2...v1.15.3)

### Fixes

- **web:** Stop handing the token to loopback requests ([032232e1](https://github.com/Blaise1030/tabsh/commit/032232e1))

## v1.15.2

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.0...v1.15.2)

### Fixes

- **board:** Keep Enter on the first matching project in the picker ([05ee792e](https://github.com/Blaise1030/tabsh/commit/05ee792e))
- **board:** Give the picker's action rows the same height as project rows ([d7078373](https://github.com/Blaise1030/tabsh/commit/d7078373))

## v1.15.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.15.0...v1.15.1)

### Fixes

- **board:** Keep Enter on the first matching project in the picker ([05ee792e](https://github.com/Blaise1030/tabsh/commit/05ee792e))
- **board:** Give the picker's action rows the same height as project rows ([d7078373](https://github.com/Blaise1030/tabsh/commit/d7078373))

## v1.15.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.13.0...v1.15.0)

### Features

- **web:** Dictate into a UI card's message box with a mic button ([839176d5](https://github.com/Blaise1030/tabsh/commit/839176d5))
- **web:** Dictate into a terminal with a mic beside scroll-to-bottom ([4bbe2668](https://github.com/Blaise1030/tabsh/commit/4bbe2668))
- Attach a PR to any card with `tabsh pr add` ([55cc7976](https://github.com/Blaise1030/tabsh/commit/55cc7976))
- **settings:** A Voice input shortcut, ⌥Space on a Mac and Ctrl+Alt+Space elsewhere ([fd7b32ba](https://github.com/Blaise1030/tabsh/commit/fd7b32ba))
- **web:** Hold the voice shortcut to dictate into the focused card ([b649cb47](https://github.com/Blaise1030/tabsh/commit/b649cb47))
- **git:** A side terminal's tabsh pr add attaches to its card ([881c9581](https://github.com/Blaise1030/tabsh/commit/881c9581))
- **board:** A card shows a badge per PR, then +N ([46664f95](https://github.com/Blaise1030/tabsh/commit/46664f95))
- **git:** The merge-state poll keeps every card's open PRs current ([c4992ca2](https://github.com/Blaise1030/tabsh/commit/c4992ca2))
- **board:** PR badges show the PR number ([da4f7391](https://github.com/Blaise1030/tabsh/commit/da4f7391))
- **panel:** Attach a PR in any card's Pull requests tab ([13d1ba1d](https://github.com/Blaise1030/tabsh/commit/13d1ba1d))
- **git:** DELETE /api/sessions/{id}/prs detaches a PR from its card ([d5b0f0e6](https://github.com/Blaise1030/tabsh/commit/d5b0f0e6))
- **cli:** Tabsh pr remove <url> detaches a PR from this terminal's card ([a0db35ad](https://github.com/Blaise1030/tabsh/commit/a0db35ad))
- **panel:** A PR row's × detaches it from the card ([1a980c34](https://github.com/Blaise1030/tabsh/commit/1a980c34))
- **web:** Rename a session from the command palette ([e8a1e3d2](https://github.com/Blaise1030/tabsh/commit/e8a1e3d2))
- **board:** Rename a card from its menu ([ad6b357c](https://github.com/Blaise1030/tabsh/commit/ad6b357c))
- **cli:** Tabsh setup tells agents to attach their PRs ([9712b36f](https://github.com/Blaise1030/tabsh/commit/9712b36f))
- **panel:** Preview an attached PR's changes on a plain card ([d8a18754](https://github.com/Blaise1030/tabsh/commit/d8a18754))
- **panel:** Plain cards show PR changes as one diff or a list; drop the attach field ([7f00dc6b](https://github.com/Blaise1030/tabsh/commit/7f00dc6b))
- **panel:** PR actions as outline buttons: Pull request and trash ([c7c2a75a](https://github.com/Blaise1030/tabsh/commit/c7c2a75a))
- **panel:** Split / Stacked toggle for the Pull requests tab's diffs ([b72fd8f7](https://github.com/Blaise1030/tabsh/commit/b72fd8f7))
- **board:** Rows are two lines, with the details in a hovercard ([4cd275a0](https://github.com/Blaise1030/tabsh/commit/4cd275a0))
- **panel:** PR actions on a second line, Back as a chevron ([2ae3dd49](https://github.com/Blaise1030/tabsh/commit/2ae3dd49))
- **panel:** Icons on the Split ([ Stacked choices](https://github.com/Blaise1030/tabsh/commit/ Stacked choices))
- **panel:** The PR row's link is GitHub's mark ([51cc8a9d](https://github.com/Blaise1030/tabsh/commit/51cc8a9d))
- **git:** Read a held PR's description through gh pr view ([75cca11b](https://github.com/Blaise1030/tabsh/commit/75cca11b))
- **panel:** Description ([ Files changed tabs show a PR's description](https://github.com/Blaise1030/tabsh/commit/ Files changed tabs show a PR's description))
- **panel:** Collapse a changed file's diff and mark it Viewed ([7e6e3d52](https://github.com/Blaise1030/tabsh/commit/7e6e3d52))
- **board:** A PR in a row's hovercard opens its Pull requests tab ([e3494409](https://github.com/Blaise1030/tabsh/commit/e3494409))
- **board:** Open, rename or archive a card from its hovercard ([70bcd61e](https://github.com/Blaise1030/tabsh/commit/70bcd61e))
- **board:** Open a row's hovercard with Space ([bc11dda0](https://github.com/Blaise1030/tabsh/commit/bc11dda0))
- **panel:** A PR row puts its state and number on line 1, the title with GitHub and Detach on line 2 ([17044933](https://github.com/Blaise1030/tabsh/commit/17044933))
- **panel:** Each changed file's header row has a muted background ([2264c485](https://github.com/Blaise1030/tabsh/commit/2264c485))
- **panel:** Files changed start closed, with a gap and an Expand all / Collapse all button ([caae7903](https://github.com/Blaise1030/tabsh/commit/caae7903))

### Fixes

- **voice:** Closing the card being dictated into stops the recording ([e79adc37](https://github.com/Blaise1030/tabsh/commit/e79adc37))
- **voice:** No control character from dictation reaches a terminal ([bbc60cfe](https://github.com/Blaise1030/tabsh/commit/bbc60cfe))
- Attach only to hosts gh is logged in to, and review fixes ([21cedf48](https://github.com/Blaise1030/tabsh/commit/21cedf48))
- **voice:** The shortcut leaves a dialog or the palette alone, and its terminal unit test dictates a line break ([a5ff6f79](https://github.com/Blaise1030/tabsh/commit/a5ff6f79))
- **git:** View an open branch PR by URL when the branch view misses it, and test the poll's log ([89703072](https://github.com/Blaise1030/tabsh/commit/89703072))
- **panel:** Keep Attach disabled and its reason per card, and review fixes ([e800aff3](https://github.com/Blaise1030/tabsh/commit/e800aff3))
- **board:** PR badges read at 4.5:1 in dark themes ([69972871](https://github.com/Blaise1030/tabsh/commit/69972871))
- **git:** List a PR's quoted paths by their real names, and pin capped_output's stderr error ([cc79e8a9](https://github.com/Blaise1030/tabsh/commit/cc79e8a9))
- **panel:** An open file's chevron has no fill; Viewed demo and before/after shots ([c73e318b](https://github.com/Blaise1030/tabsh/commit/c73e318b))
- **panel:** A file named like an object property can't loop the Viewed ticks ([a3db4382](https://github.com/Blaise1030/tabsh/commit/a3db4382))
- **board:** Keep the board below the panel for the hovercard's PR click ([112eb3ba](https://github.com/Blaise1030/tabsh/commit/112eb3ba))
- **board:** Even border on the selected row; icons on the hovercard's actions ([2e020881](https://github.com/Blaise1030/tabsh/commit/2e020881))

## v1.14.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.13.0...v1.14.0)

### Features

- **web:** Dictate into a UI card's message box with a mic button ([839176d5](https://github.com/Blaise1030/tabsh/commit/839176d5))
- **web:** Dictate into a terminal with a mic beside scroll-to-bottom ([4bbe2668](https://github.com/Blaise1030/tabsh/commit/4bbe2668))
- Attach a PR to any card with `tabsh pr add` ([55cc7976](https://github.com/Blaise1030/tabsh/commit/55cc7976))
- **settings:** A Voice input shortcut, ⌥Space on a Mac and Ctrl+Alt+Space elsewhere ([fd7b32ba](https://github.com/Blaise1030/tabsh/commit/fd7b32ba))
- **web:** Hold the voice shortcut to dictate into the focused card ([b649cb47](https://github.com/Blaise1030/tabsh/commit/b649cb47))
- **git:** A side terminal's tabsh pr add attaches to its card ([881c9581](https://github.com/Blaise1030/tabsh/commit/881c9581))
- **board:** A card shows a badge per PR, then +N ([46664f95](https://github.com/Blaise1030/tabsh/commit/46664f95))
- **git:** The merge-state poll keeps every card's open PRs current ([c4992ca2](https://github.com/Blaise1030/tabsh/commit/c4992ca2))
- **board:** PR badges show the PR number ([da4f7391](https://github.com/Blaise1030/tabsh/commit/da4f7391))
- **panel:** Attach a PR in any card's Pull requests tab ([13d1ba1d](https://github.com/Blaise1030/tabsh/commit/13d1ba1d))
- **git:** DELETE /api/sessions/{id}/prs detaches a PR from its card ([d5b0f0e6](https://github.com/Blaise1030/tabsh/commit/d5b0f0e6))
- **cli:** Tabsh pr remove <url> detaches a PR from this terminal's card ([a0db35ad](https://github.com/Blaise1030/tabsh/commit/a0db35ad))
- **panel:** A PR row's × detaches it from the card ([1a980c34](https://github.com/Blaise1030/tabsh/commit/1a980c34))
- **web:** Rename a session from the command palette ([e8a1e3d2](https://github.com/Blaise1030/tabsh/commit/e8a1e3d2))
- **board:** Rename a card from its menu ([ad6b357c](https://github.com/Blaise1030/tabsh/commit/ad6b357c))
- **cli:** Tabsh setup tells agents to attach their PRs ([9712b36f](https://github.com/Blaise1030/tabsh/commit/9712b36f))
- **panel:** Preview an attached PR's changes on a plain card ([d8a18754](https://github.com/Blaise1030/tabsh/commit/d8a18754))
- **panel:** Plain cards show PR changes as one diff or a list; drop the attach field ([7f00dc6b](https://github.com/Blaise1030/tabsh/commit/7f00dc6b))
- **panel:** PR actions as outline buttons: Pull request and trash ([c7c2a75a](https://github.com/Blaise1030/tabsh/commit/c7c2a75a))
- **panel:** Split / Stacked toggle for the Pull requests tab's diffs ([b72fd8f7](https://github.com/Blaise1030/tabsh/commit/b72fd8f7))
- **board:** Rows are two lines, with the details in a hovercard ([4cd275a0](https://github.com/Blaise1030/tabsh/commit/4cd275a0))
- **panel:** PR actions on a second line, Back as a chevron ([2ae3dd49](https://github.com/Blaise1030/tabsh/commit/2ae3dd49))
- **panel:** Icons on the Split ([ Stacked choices](https://github.com/Blaise1030/tabsh/commit/ Stacked choices))
- **panel:** The PR row's link is GitHub's mark ([51cc8a9d](https://github.com/Blaise1030/tabsh/commit/51cc8a9d))
- **git:** Read a held PR's description through gh pr view ([75cca11b](https://github.com/Blaise1030/tabsh/commit/75cca11b))
- **panel:** Description ([ Files changed tabs show a PR's description](https://github.com/Blaise1030/tabsh/commit/ Files changed tabs show a PR's description))
- **panel:** Collapse a changed file's diff and mark it Viewed ([7e6e3d52](https://github.com/Blaise1030/tabsh/commit/7e6e3d52))
- **board:** A PR in a row's hovercard opens its Pull requests tab ([e3494409](https://github.com/Blaise1030/tabsh/commit/e3494409))
- **board:** Open, rename or archive a card from its hovercard ([70bcd61e](https://github.com/Blaise1030/tabsh/commit/70bcd61e))
- **board:** Open a row's hovercard with Space ([bc11dda0](https://github.com/Blaise1030/tabsh/commit/bc11dda0))
- **panel:** A PR row puts its state and number on line 1, the title with GitHub and Detach on line 2 ([17044933](https://github.com/Blaise1030/tabsh/commit/17044933))
- **panel:** Each changed file's header row has a muted background ([2264c485](https://github.com/Blaise1030/tabsh/commit/2264c485))
- **panel:** Files changed start closed, with a gap and an Expand all / Collapse all button ([caae7903](https://github.com/Blaise1030/tabsh/commit/caae7903))

### Fixes

- **voice:** Closing the card being dictated into stops the recording ([e79adc37](https://github.com/Blaise1030/tabsh/commit/e79adc37))
- **voice:** No control character from dictation reaches a terminal ([bbc60cfe](https://github.com/Blaise1030/tabsh/commit/bbc60cfe))
- Attach only to hosts gh is logged in to, and review fixes ([21cedf48](https://github.com/Blaise1030/tabsh/commit/21cedf48))
- **voice:** The shortcut leaves a dialog or the palette alone, and its terminal unit test dictates a line break ([a5ff6f79](https://github.com/Blaise1030/tabsh/commit/a5ff6f79))
- **git:** View an open branch PR by URL when the branch view misses it, and test the poll's log ([89703072](https://github.com/Blaise1030/tabsh/commit/89703072))
- **panel:** Keep Attach disabled and its reason per card, and review fixes ([e800aff3](https://github.com/Blaise1030/tabsh/commit/e800aff3))
- **board:** PR badges read at 4.5:1 in dark themes ([69972871](https://github.com/Blaise1030/tabsh/commit/69972871))
- **git:** List a PR's quoted paths by their real names, and pin capped_output's stderr error ([cc79e8a9](https://github.com/Blaise1030/tabsh/commit/cc79e8a9))
- **panel:** An open file's chevron has no fill; Viewed demo and before/after shots ([c73e318b](https://github.com/Blaise1030/tabsh/commit/c73e318b))
- **panel:** A file named like an object property can't loop the Viewed ticks ([a3db4382](https://github.com/Blaise1030/tabsh/commit/a3db4382))
- **board:** Keep the board below the panel for the hovercard's PR click ([112eb3ba](https://github.com/Blaise1030/tabsh/commit/112eb3ba))
- **board:** Even border on the selected row; icons on the hovercard's actions ([2e020881](https://github.com/Blaise1030/tabsh/commit/2e020881))

## v1.13.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.11.0...v1.13.0)

### Features

- **board:** Add the Focus layout ([63ff0e0](https://github.com/Blaise1030/tabsh/commit/63ff0e0))
- **board:** Order Focus's groups Working, Backlog, Settled ([a3e220a](https://github.com/Blaise1030/tabsh/commit/a3e220a))
- **web:** Terminals in a right-hand panel beside the agent ([cf513a1](https://github.com/Blaise1030/tabsh/commit/cf513a1))
- **chat:** Search field in the model picker ([1756f13](https://github.com/Blaise1030/tabsh/commit/1756f13))
- **chat:** Show each mode's icon in the UI chat's mode picker ([ec55ec3](https://github.com/Blaise1030/tabsh/commit/ec55ec3))
- **chat:** Fold consecutive tool calls into an N operations group ([55b6197](https://github.com/Blaise1030/tabsh/commit/55b6197))
- **chat:** A neutral icon for unknown modes; whole-word, most-permissive matching ([538f676](https://github.com/Blaise1030/tabsh/commit/538f676))
- **web:** Resize the panel and walk its tabs with Back and Forward ([a2dd3ea](https://github.com/Blaise1030/tabsh/commit/a2dd3ea))
- **web:** The panel on a phone ([c80ecfc](https://github.com/Blaise1030/tabsh/commit/c80ecfc))
- **web:** Several files in panel tabs ([39470a2](https://github.com/Blaise1030/tabsh/commit/39470a2))
- **web:** A File tab has the screen on a phone ([b8797e7](https://github.com/Blaise1030/tabsh/commit/b8797e7))
- **web:** The file explorer in a panel tab ([50fc1f9](https://github.com/Blaise1030/tabsh/commit/50fc1f9))
- **board:** Cards slide to their new status when a hook or the card menu moves them ([8ce7fb8](https://github.com/Blaise1030/tabsh/commit/8ce7fb8))
- **web:** The pull request in a panel tab ([108126e](https://github.com/Blaise1030/tabsh/commit/108126e))
- **git:** List the files a worktree branch changed ([c1cb964](https://github.com/Blaise1030/tabsh/commit/c1cb964))
- **web:** List the files a branch changed in the pull request tab ([1c844cc](https://github.com/Blaise1030/tabsh/commit/1c844cc))
- **web:** Reload and links bring back the same panel tabs ([95552c3](https://github.com/Blaise1030/tabsh/commit/95552c3))
- **web:** The Panel button toggles the panel; panel tabs, board cards and chat composer restyled ([b9ff378](https://github.com/Blaise1030/tabsh/commit/b9ff378))
- **git:** /changes sends the patch of the tracked changes ([97e7fb4](https://github.com/Blaise1030/tabsh/commit/97e7fb4))
- **web:** The Pull request tab shows each tracked file's diff ([8a4766c](https://github.com/Blaise1030/tabsh/commit/8a4766c))
- **board:** The card open in the drawer looks selected ([ff50dfd](https://github.com/Blaise1030/tabsh/commit/ff50dfd))
- **git:** The changes patch holds untracked files and names the ones it can't show ([7d50ea9](https://github.com/Blaise1030/tabsh/commit/7d50ea9))
- **web:** The Pull request tab shows every kind of change and says why a file has no lines ([1b1c385](https://github.com/Blaise1030/tabsh/commit/1b1c385))
- **web:** The Pull request tab colours code in nine languages in the app's colours ([1db2bc3](https://github.com/Blaise1030/tabsh/commit/1db2bc3))
- **git:** Binary, huge and over-budget files are named, and the budget is one path-ordered pass ([f0c3f3c](https://github.com/Blaise1030/tabsh/commit/f0c3f3c))
- **web:** The Pull request tab names binary, huge and over-budget files ([ff51895](https://github.com/Blaise1030/tabsh/commit/ff51895))
- **web:** Refresh is an icon button, and the Pull request tab is named for the PR's number ([a4c0bc5](https://github.com/Blaise1030/tabsh/commit/a4c0bc5))
- **web:** Every icon but the agent logos and status circles is a Hugeicons one ([067e171](https://github.com/Blaise1030/tabsh/commit/067e171))
- **chat:** Serve every select option with its role at /chat/config ([501aa20](https://github.com/Blaise1030/tabsh/commit/501aa20))
- **web:** One Model button opens a dialog over the agent's models ([3c4bf23](https://github.com/Blaise1030/tabsh/commit/3c4bf23))
- **chat:** Replay a stand-in for big tool output and serve it on request ([f8e0aed](https://github.com/Blaise1030/tabsh/commit/f8e0aed))
- **web:** Fetch a tool row's elided output when it opens ([2f8ad5a](https://github.com/Blaise1030/tabsh/commit/2f8ad5a))
- **web:** Narrow the model list to one vendor from a rail beside it ([7f273e8](https://github.com/Blaise1030/tabsh/commit/7f273e8))
- **web:** Keep fetched tool output across collapses and refetch an open row a replay swaps ([3f63b90](https://github.com/Blaise1030/tabsh/commit/3f63b90))
- **web:** Pick a reasoning level beside the model list ([4ed3158](https://github.com/Blaise1030/tabsh/commit/4ed3158))
- **web:** Name the vendor rail as a group; pin its marks, keys and absence in the e2e ([c56eb3c](https://github.com/Blaise1030/tabsh/commit/c56eb3c))
- **web:** Say when a tool output fetch fails, and let the user retry it ([1ceef94](https://github.com/Blaise1030/tabsh/commit/1ceef94))
- **web:** Pick Standard or Fast and turn Ultracode on in the model dialog's bottom bar ([2b359e0](https://github.com/Blaise1030/tabsh/commit/2b359e0))
- **web:** Change permissions and Allow all from the model dialog, also during a turn ([f3a29d9](https://github.com/Blaise1030/tabsh/commit/f3a29d9))
- **chat:** Keep the card's options in step with the agent's own config_option_update ([4846500](https://github.com/Blaise1030/tabsh/commit/4846500))
- **board:** New card opens on a project list ([c4773ac](https://github.com/Blaise1030/tabsh/commit/c4773ac))

### Performance

- **chat:** Give each card's chat stream a stable epoch ([5062cf3](https://github.com/Blaise1030/tabsh/commit/5062cf3))
- **chat:** Merge an agent's deltas into 50 ms batches ([3eb8d44](https://github.com/Blaise1030/tabsh/commit/3eb8d44))
- **chat:** Keep the streaming message mounted ([0f80e85](https://github.com/Blaise1030/tabsh/commit/0f80e85))
- **chat:** Resume a chat stream from the client's cursor ([175e85b](https://github.com/Blaise1030/tabsh/commit/175e85b))
- **chat:** The chat panel resumes its stream from the transcript's cursor ([0b11163](https://github.com/Blaise1030/tabsh/commit/0b11163))
- **chat:** Fold turn state as chunks arrive ([f2eb5ff](https://github.com/Blaise1030/tabsh/commit/f2eb5ff))
- **chat:** Parse only the streaming block, and stop restyling the thread ([d9d7b55](https://github.com/Blaise1030/tabsh/commit/d9d7b55))

### Fixes

- Solid UI kit retro: first load, flaky e2e, worktree and upload paths ([#262](https://github.com/Blaise1030/tabsh/pull/262))
- **web:** Panel tabs pick on Enter, key bar follows real focus ([bf9dcd6](https://github.com/Blaise1030/tabsh/commit/bf9dcd6))
- **web:** No shell is started for a hidden panel, or for a card left behind ([cf13a08](https://github.com/Blaise1030/tabsh/commit/cf13a08))
- **chat:** Wake a UI card's agent only when the card is on screen ([0026fb0](https://github.com/Blaise1030/tabsh/commit/0026fb0))
- **web:** Drop the router import main.ts no longer uses ([25ee414](https://github.com/Blaise1030/tabsh/commit/25ee414))
- **chat:** The current model is announced in the picker, and arrows tested on the filtered list ([9c8379b](https://github.com/Blaise1030/tabsh/commit/9c8379b))
- **web:** The agent keeps 20rem beside the file pane and explorer too ([df21946](https://github.com/Blaise1030/tabsh/commit/df21946))
- **web:** The key bar follows the terminal on screen on a phone ([2966bfa](https://github.com/Blaise1030/tabsh/commit/2966bfa))
- **web:** Unique comment ids across a card's views, relative links re-resolve, tab storage merges ([7a91375](https://github.com/Blaise1030/tabsh/commit/7a91375))
- **web:** Address review of the Explorer tab ([663f0d4](https://github.com/Blaise1030/tabsh/commit/663f0d4))
- **web:** Keep remembered tabs when the session list failed to load, and check files that were picked since ([eab64e1](https://github.com/Blaise1030/tabsh/commit/eab64e1))
- **web:** A reload does not drop the file tab whose read it cut off ([ec72697](https://github.com/Blaise1030/tabsh/commit/ec72697))
- **chat:** Answer a permission with the option the user picked ([cc0cce7](https://github.com/Blaise1030/tabsh/commit/cc0cce7))
- **chat:** IME Enter, agent permission options, copy buttons, tool content replace ([937087b](https://github.com/Blaise1030/tabsh/commit/937087b))
- **chat:** Make the first allowing option the primary button ([9a54812](https://github.com/Blaise1030/tabsh/commit/9a54812))
- **chat:** Review fixes for permission primary, Copy and copied text ([adcf8ca](https://github.com/Blaise1030/tabsh/commit/adcf8ca))
- **chat:** Record a pending delta on forget and on daemon shutdown ([eeb8d4b](https://github.com/Blaise1030/tabsh/commit/eeb8d4b))
- **chat:** Write the transcript in the live history's order ([c6a702e](https://github.com/Blaise1030/tabsh/commit/c6a702e))
- **chat:** A replay still paints when a frame can't be read ([d3423eb](https://github.com/Blaise1030/tabsh/commit/d3423eb))
- **chat:** A permission row moved into place stays answerable; run timing specs alone ([f61cd38](https://github.com/Blaise1030/tabsh/commit/f61cd38))
- **chat:** Parse a streaming block in context, and catch nested reference definitions ([84fe204](https://github.com/Blaise1030/tabsh/commit/84fe204))
- **git:** The patch splits only at diff-header lines and ignores prefix settings ([aebe164](https://github.com/Blaise1030/tabsh/commit/aebe164))
- **board:** The open card's ghost keeps its selected look ([b35b88d](https://github.com/Blaise1030/tabsh/commit/b35b88d))
- **git:** An untracked binary file is named binary even when the budget is spent ([2b06fb5](https://github.com/Blaise1030/tabsh/commit/2b06fb5))
- **board:** The open card has its own fill and a solid border ([4fdccc1](https://github.com/Blaise1030/tabsh/commit/4fdccc1))
- **board:** The open card's small text keeps its contrast ([db8465a](https://github.com/Blaise1030/tabsh/commit/db8465a))
- **board:** The open list row is lighter than the status headings ([32b3d33](https://github.com/Blaise1030/tabsh/commit/32b3d33))
- **web:** The file icon is Hugeicons' File02, not its flipped sibling; stale comments ([15b175a](https://github.com/Blaise1030/tabsh/commit/15b175a))
- **chat:** Show why a refused setting was refused ([f69a1e4](https://github.com/Blaise1030/tabsh/commit/f69a1e4))
- **web:** A click on the vendor rail leaves the focus in the search field ([9c729e5](https://github.com/Blaise1030/tabsh/commit/9c729e5))
- **web:** Keep the checked level under the focused one while the agent answers ([5ac7d7b](https://github.com/Blaise1030/tabsh/commit/5ac7d7b))
- **web:** Draw the vendor rail's group as a fieldset ([e3b4b85](https://github.com/Blaise1030/tabsh/commit/e3b4b85))
- **web:** An older daemon changes the mode through its own route ([ba9aefe](https://github.com/Blaise1030/tabsh/commit/ba9aefe))
- **web:** A late read of Allow all no longer undoes a switch the user just flipped ([1655a04](https://github.com/Blaise1030/tabsh/commit/1655a04))
- **web:** Reload the agent's options when a turn ends, however fast it was ([4747e4b](https://github.com/Blaise1030/tabsh/commit/4747e4b))
- **web:** Reload the agent's options when a turn ends, not on every thought ([2f351b8](https://github.com/Blaise1030/tabsh/commit/2f351b8))
- **chat:** Give the Standard ([ Fast segments more horizontal padding](https://github.com/Blaise1030/tabsh/commit/ Fast segments more horizontal padding))
- **web:** Centre the empty panel's entries and space out rows and menus ([246071d](https://github.com/Blaise1030/tabsh/commit/246071d))
- **board:** Show New card picker step and tighten e2e selectors ([b2490f4](https://github.com/Blaise1030/tabsh/commit/b2490f4))
- **board:** Embed New card picker and migrate e2e openCompose ([66df94d](https://github.com/Blaise1030/tabsh/commit/66df94d))
- **web:** Biome format New card picker and sort test imports ([c563a74](https://github.com/Blaise1030/tabsh/commit/c563a74))
- **chat:** Surface ACP errors and tidy UI-mode chat layout ([61b7b93](https://github.com/Blaise1030/tabsh/commit/61b7b93))
- **board:** Give list rows kanban's project badge and status name ([14c437f](https://github.com/Blaise1030/tabsh/commit/14c437f))
- **board:** Tighten New card project picker padding ([5f77d8e](https://github.com/Blaise1030/tabsh/commit/5f77d8e))
- **cli:** Tell subagents not to complete their parent's card ([0c6c5fa](https://github.com/Blaise1030/tabsh/commit/0c6c5fa))
- **board:** Keep New card project Remove inside the dialog ([10ce463](https://github.com/Blaise1030/tabsh/commit/10ce463))
- **board:** Drop New card label; Remove is a trash icon ([9fe546f](https://github.com/Blaise1030/tabsh/commit/9fe546f))
- **remote:** Link the Tailscale download page when it is not installed ([606033c](https://github.com/Blaise1030/tabsh/commit/606033c))
- **chat:** Narrow the message column so a wide panel stays readable ([d931c89](https://github.com/Blaise1030/tabsh/commit/d931c89))
- **chat:** Keep a wide screenshot hugging the user's bubble ([9839550](https://github.com/Blaise1030/tabsh/commit/9839550))
- **chat:** Give a wide screenshot a definite thumbnail width ([1182ac7](https://github.com/Blaise1030/tabsh/commit/1182ac7))
- **mobile:** Stop terminal overscroll and cut the key bar's stacked bottom padding ([58b045f](https://github.com/Blaise1030/tabsh/commit/58b045f))
- **chat:** Make the Model dialog usable on a phone ([3dc6c13](https://github.com/Blaise1030/tabsh/commit/3dc6c13))
- **board:** A folder typed and entered at once is the one used ([2c0e844](https://github.com/Blaise1030/tabsh/commit/2c0e844))

## v1.12.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.11.0...v1.12.0)

### Features

- **board:** Add the Focus layout ([63ff0e0](https://github.com/Blaise1030/tabsh/commit/63ff0e0))
- **board:** Order Focus's groups Working, Backlog, Settled ([a3e220a](https://github.com/Blaise1030/tabsh/commit/a3e220a))
- **web:** Terminals in a right-hand panel beside the agent ([cf513a1](https://github.com/Blaise1030/tabsh/commit/cf513a1))
- **chat:** Search field in the model picker ([1756f13](https://github.com/Blaise1030/tabsh/commit/1756f13))
- **chat:** Show each mode's icon in the UI chat's mode picker ([ec55ec3](https://github.com/Blaise1030/tabsh/commit/ec55ec3))
- **chat:** Fold consecutive tool calls into an N operations group ([55b6197](https://github.com/Blaise1030/tabsh/commit/55b6197))
- **chat:** A neutral icon for unknown modes; whole-word, most-permissive matching ([538f676](https://github.com/Blaise1030/tabsh/commit/538f676))
- **web:** Resize the panel and walk its tabs with Back and Forward ([a2dd3ea](https://github.com/Blaise1030/tabsh/commit/a2dd3ea))
- **web:** The panel on a phone ([c80ecfc](https://github.com/Blaise1030/tabsh/commit/c80ecfc))
- **web:** Several files in panel tabs ([39470a2](https://github.com/Blaise1030/tabsh/commit/39470a2))
- **web:** A File tab has the screen on a phone ([b8797e7](https://github.com/Blaise1030/tabsh/commit/b8797e7))
- **web:** The file explorer in a panel tab ([50fc1f9](https://github.com/Blaise1030/tabsh/commit/50fc1f9))
- **board:** Cards slide to their new status when a hook or the card menu moves them ([8ce7fb8](https://github.com/Blaise1030/tabsh/commit/8ce7fb8))
- **web:** The pull request in a panel tab ([108126e](https://github.com/Blaise1030/tabsh/commit/108126e))
- **git:** List the files a worktree branch changed ([c1cb964](https://github.com/Blaise1030/tabsh/commit/c1cb964))
- **web:** List the files a branch changed in the pull request tab ([1c844cc](https://github.com/Blaise1030/tabsh/commit/1c844cc))
- **web:** Reload and links bring back the same panel tabs ([95552c3](https://github.com/Blaise1030/tabsh/commit/95552c3))
- **web:** The Panel button toggles the panel; panel tabs, board cards and chat composer restyled ([b9ff378](https://github.com/Blaise1030/tabsh/commit/b9ff378))
- **git:** /changes sends the patch of the tracked changes ([97e7fb4](https://github.com/Blaise1030/tabsh/commit/97e7fb4))
- **web:** The Pull request tab shows each tracked file's diff ([8a4766c](https://github.com/Blaise1030/tabsh/commit/8a4766c))
- **board:** The card open in the drawer looks selected ([ff50dfd](https://github.com/Blaise1030/tabsh/commit/ff50dfd))
- **git:** The changes patch holds untracked files and names the ones it can't show ([7d50ea9](https://github.com/Blaise1030/tabsh/commit/7d50ea9))
- **web:** The Pull request tab shows every kind of change and says why a file has no lines ([1b1c385](https://github.com/Blaise1030/tabsh/commit/1b1c385))
- **web:** The Pull request tab colours code in nine languages in the app's colours ([1db2bc3](https://github.com/Blaise1030/tabsh/commit/1db2bc3))
- **git:** Binary, huge and over-budget files are named, and the budget is one path-ordered pass ([f0c3f3c](https://github.com/Blaise1030/tabsh/commit/f0c3f3c))
- **web:** The Pull request tab names binary, huge and over-budget files ([ff51895](https://github.com/Blaise1030/tabsh/commit/ff51895))
- **web:** Refresh is an icon button, and the Pull request tab is named for the PR's number ([a4c0bc5](https://github.com/Blaise1030/tabsh/commit/a4c0bc5))
- **web:** Every icon but the agent logos and status circles is a Hugeicons one ([067e171](https://github.com/Blaise1030/tabsh/commit/067e171))
- **chat:** Serve every select option with its role at /chat/config ([501aa20](https://github.com/Blaise1030/tabsh/commit/501aa20))
- **web:** One Model button opens a dialog over the agent's models ([3c4bf23](https://github.com/Blaise1030/tabsh/commit/3c4bf23))
- **chat:** Replay a stand-in for big tool output and serve it on request ([f8e0aed](https://github.com/Blaise1030/tabsh/commit/f8e0aed))
- **web:** Fetch a tool row's elided output when it opens ([2f8ad5a](https://github.com/Blaise1030/tabsh/commit/2f8ad5a))
- **web:** Narrow the model list to one vendor from a rail beside it ([7f273e8](https://github.com/Blaise1030/tabsh/commit/7f273e8))
- **web:** Keep fetched tool output across collapses and refetch an open row a replay swaps ([3f63b90](https://github.com/Blaise1030/tabsh/commit/3f63b90))
- **web:** Pick a reasoning level beside the model list ([4ed3158](https://github.com/Blaise1030/tabsh/commit/4ed3158))
- **web:** Name the vendor rail as a group; pin its marks, keys and absence in the e2e ([c56eb3c](https://github.com/Blaise1030/tabsh/commit/c56eb3c))
- **web:** Say when a tool output fetch fails, and let the user retry it ([1ceef94](https://github.com/Blaise1030/tabsh/commit/1ceef94))
- **web:** Pick Standard or Fast and turn Ultracode on in the model dialog's bottom bar ([2b359e0](https://github.com/Blaise1030/tabsh/commit/2b359e0))
- **web:** Change permissions and Allow all from the model dialog, also during a turn ([f3a29d9](https://github.com/Blaise1030/tabsh/commit/f3a29d9))
- **chat:** Keep the card's options in step with the agent's own config_option_update ([4846500](https://github.com/Blaise1030/tabsh/commit/4846500))
- **board:** New card opens on a project list ([c4773ac](https://github.com/Blaise1030/tabsh/commit/c4773ac))

### Performance

- **chat:** Give each card's chat stream a stable epoch ([5062cf3](https://github.com/Blaise1030/tabsh/commit/5062cf3))
- **chat:** Merge an agent's deltas into 50 ms batches ([3eb8d44](https://github.com/Blaise1030/tabsh/commit/3eb8d44))
- **chat:** Keep the streaming message mounted ([0f80e85](https://github.com/Blaise1030/tabsh/commit/0f80e85))
- **chat:** Resume a chat stream from the client's cursor ([175e85b](https://github.com/Blaise1030/tabsh/commit/175e85b))
- **chat:** The chat panel resumes its stream from the transcript's cursor ([0b11163](https://github.com/Blaise1030/tabsh/commit/0b11163))
- **chat:** Fold turn state as chunks arrive ([f2eb5ff](https://github.com/Blaise1030/tabsh/commit/f2eb5ff))
- **chat:** Parse only the streaming block, and stop restyling the thread ([d9d7b55](https://github.com/Blaise1030/tabsh/commit/d9d7b55))

### Fixes

- Solid UI kit retro: first load, flaky e2e, worktree and upload paths ([#262](https://github.com/Blaise1030/tabsh/pull/262))
- **web:** Panel tabs pick on Enter, key bar follows real focus ([bf9dcd6](https://github.com/Blaise1030/tabsh/commit/bf9dcd6))
- **web:** No shell is started for a hidden panel, or for a card left behind ([cf13a08](https://github.com/Blaise1030/tabsh/commit/cf13a08))
- **chat:** Wake a UI card's agent only when the card is on screen ([0026fb0](https://github.com/Blaise1030/tabsh/commit/0026fb0))
- **web:** Drop the router import main.ts no longer uses ([25ee414](https://github.com/Blaise1030/tabsh/commit/25ee414))
- **chat:** The current model is announced in the picker, and arrows tested on the filtered list ([9c8379b](https://github.com/Blaise1030/tabsh/commit/9c8379b))
- **web:** The agent keeps 20rem beside the file pane and explorer too ([df21946](https://github.com/Blaise1030/tabsh/commit/df21946))
- **web:** The key bar follows the terminal on screen on a phone ([2966bfa](https://github.com/Blaise1030/tabsh/commit/2966bfa))
- **web:** Unique comment ids across a card's views, relative links re-resolve, tab storage merges ([7a91375](https://github.com/Blaise1030/tabsh/commit/7a91375))
- **web:** Address review of the Explorer tab ([663f0d4](https://github.com/Blaise1030/tabsh/commit/663f0d4))
- **web:** Keep remembered tabs when the session list failed to load, and check files that were picked since ([eab64e1](https://github.com/Blaise1030/tabsh/commit/eab64e1))
- **web:** A reload does not drop the file tab whose read it cut off ([ec72697](https://github.com/Blaise1030/tabsh/commit/ec72697))
- **chat:** Answer a permission with the option the user picked ([cc0cce7](https://github.com/Blaise1030/tabsh/commit/cc0cce7))
- **chat:** IME Enter, agent permission options, copy buttons, tool content replace ([937087b](https://github.com/Blaise1030/tabsh/commit/937087b))
- **chat:** Make the first allowing option the primary button ([9a54812](https://github.com/Blaise1030/tabsh/commit/9a54812))
- **chat:** Review fixes for permission primary, Copy and copied text ([adcf8ca](https://github.com/Blaise1030/tabsh/commit/adcf8ca))
- **chat:** Record a pending delta on forget and on daemon shutdown ([eeb8d4b](https://github.com/Blaise1030/tabsh/commit/eeb8d4b))
- **chat:** Write the transcript in the live history's order ([c6a702e](https://github.com/Blaise1030/tabsh/commit/c6a702e))
- **chat:** A replay still paints when a frame can't be read ([d3423eb](https://github.com/Blaise1030/tabsh/commit/d3423eb))
- **chat:** A permission row moved into place stays answerable; run timing specs alone ([f61cd38](https://github.com/Blaise1030/tabsh/commit/f61cd38))
- **chat:** Parse a streaming block in context, and catch nested reference definitions ([84fe204](https://github.com/Blaise1030/tabsh/commit/84fe204))
- **git:** The patch splits only at diff-header lines and ignores prefix settings ([aebe164](https://github.com/Blaise1030/tabsh/commit/aebe164))
- **board:** The open card's ghost keeps its selected look ([b35b88d](https://github.com/Blaise1030/tabsh/commit/b35b88d))
- **git:** An untracked binary file is named binary even when the budget is spent ([2b06fb5](https://github.com/Blaise1030/tabsh/commit/2b06fb5))
- **board:** The open card has its own fill and a solid border ([4fdccc1](https://github.com/Blaise1030/tabsh/commit/4fdccc1))
- **board:** The open card's small text keeps its contrast ([db8465a](https://github.com/Blaise1030/tabsh/commit/db8465a))
- **board:** The open list row is lighter than the status headings ([32b3d33](https://github.com/Blaise1030/tabsh/commit/32b3d33))
- **web:** The file icon is Hugeicons' File02, not its flipped sibling; stale comments ([15b175a](https://github.com/Blaise1030/tabsh/commit/15b175a))
- **chat:** Show why a refused setting was refused ([f69a1e4](https://github.com/Blaise1030/tabsh/commit/f69a1e4))
- **web:** A click on the vendor rail leaves the focus in the search field ([9c729e5](https://github.com/Blaise1030/tabsh/commit/9c729e5))
- **web:** Keep the checked level under the focused one while the agent answers ([5ac7d7b](https://github.com/Blaise1030/tabsh/commit/5ac7d7b))
- **web:** Draw the vendor rail's group as a fieldset ([e3b4b85](https://github.com/Blaise1030/tabsh/commit/e3b4b85))
- **web:** An older daemon changes the mode through its own route ([ba9aefe](https://github.com/Blaise1030/tabsh/commit/ba9aefe))
- **web:** A late read of Allow all no longer undoes a switch the user just flipped ([1655a04](https://github.com/Blaise1030/tabsh/commit/1655a04))
- **web:** Reload the agent's options when a turn ends, however fast it was ([4747e4b](https://github.com/Blaise1030/tabsh/commit/4747e4b))
- **web:** Reload the agent's options when a turn ends, not on every thought ([2f351b8](https://github.com/Blaise1030/tabsh/commit/2f351b8))
- **chat:** Give the Standard ([ Fast segments more horizontal padding](https://github.com/Blaise1030/tabsh/commit/ Fast segments more horizontal padding))
- **web:** Centre the empty panel's entries and space out rows and menus ([246071d](https://github.com/Blaise1030/tabsh/commit/246071d))
- **board:** Show New card picker step and tighten e2e selectors ([b2490f4](https://github.com/Blaise1030/tabsh/commit/b2490f4))
- **board:** Embed New card picker and migrate e2e openCompose ([66df94d](https://github.com/Blaise1030/tabsh/commit/66df94d))
- **web:** Biome format New card picker and sort test imports ([c563a74](https://github.com/Blaise1030/tabsh/commit/c563a74))
- **chat:** Surface ACP errors and tidy UI-mode chat layout ([61b7b93](https://github.com/Blaise1030/tabsh/commit/61b7b93))
- **board:** Give list rows kanban's project badge and status name ([14c437f](https://github.com/Blaise1030/tabsh/commit/14c437f))
- **board:** Tighten New card project picker padding ([5f77d8e](https://github.com/Blaise1030/tabsh/commit/5f77d8e))
- **cli:** Tell subagents not to complete their parent's card ([0c6c5fa](https://github.com/Blaise1030/tabsh/commit/0c6c5fa))
- **board:** Keep New card project Remove inside the dialog ([10ce463](https://github.com/Blaise1030/tabsh/commit/10ce463))
- **board:** Drop New card label; Remove is a trash icon ([9fe546f](https://github.com/Blaise1030/tabsh/commit/9fe546f))
- **remote:** Link the Tailscale download page when it is not installed ([606033c](https://github.com/Blaise1030/tabsh/commit/606033c))
- **chat:** Narrow the message column so a wide panel stays readable ([d931c89](https://github.com/Blaise1030/tabsh/commit/d931c89))
- **chat:** Keep a wide screenshot hugging the user's bubble ([9839550](https://github.com/Blaise1030/tabsh/commit/9839550))
- **chat:** Give a wide screenshot a definite thumbnail width ([1182ac7](https://github.com/Blaise1030/tabsh/commit/1182ac7))
- **mobile:** Stop terminal overscroll and cut the key bar's stacked bottom padding ([58b045f](https://github.com/Blaise1030/tabsh/commit/58b045f))
- **chat:** Make the Model dialog usable on a phone ([3dc6c13](https://github.com/Blaise1030/tabsh/commit/3dc6c13))

## v1.11.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.10.0...v1.11.0)

### Features

- **board:** Create a worktree card with rollback ([018ad0a](https://github.com/Blaise1030/tabsh/commit/018ad0a))
- **board:** Create a PR from a worktree card ([e53b7bf](https://github.com/Blaise1030/tabsh/commit/e53b7bf))
- **chat:** Render markdown through an in-repo renderer ([8c5e75e](https://github.com/Blaise1030/tabsh/commit/8c5e75e))
- **palette:** The palette is Solid UI's Command in a Solid UI Dialog ([9c2ff32](https://github.com/Blaise1030/tabsh/commit/9c2ff32))
- **git:** Clean up worktrees on delete and archive when safe ([5457a2b](https://github.com/Blaise1030/tabsh/commit/5457a2b))
- **git:** Remove worktree and branch when a card's PR merges ([93532e0](https://github.com/Blaise1030/tabsh/commit/93532e0))
- **web:** Add the kit's Select, Popover and Dropdown Menu ([b6d9e7b](https://github.com/Blaise1030/tabsh/commit/b6d9e7b))
- **web:** New card, Welcome, Paste and the image lightbox as kit dialogs ([29461bc](https://github.com/Blaise1030/tabsh/commit/29461bc))
- **chat:** Build the chat panel from Solid UI's AI Elements ([a10d421](https://github.com/Blaise1030/tabsh/commit/a10d421))
- **web:** Add the kit's Dropdown Menu, Context Menu and Popover ([cca2420](https://github.com/Blaise1030/tabsh/commit/cca2420))
- **board:** Open a card's menu as a Solid UI context menu ([2f1bc28](https://github.com/Blaise1030/tabsh/commit/2f1bc28))
- **board:** The Filter menu and a tab's tag menu are Solid UI popovers ([3d8d109](https://github.com/Blaise1030/tabsh/commit/3d8d109))
- **web:** Use Solid UI controls everywhere and drop Basecoat ([57f8c05](https://github.com/Blaise1030/tabsh/commit/57f8c05))
- **board:** Fold list groups with the kit's Collapsible, rows on Item ([c77885f](https://github.com/Blaise1030/tabsh/commit/c77885f))
- **web:** Style the whole app through Tailwind classes ([48ddf5f](https://github.com/Blaise1030/tabsh/commit/48ddf5f))

### Fixes

- **board:** Harden worktree creation rollback and git argv ([8fda97f](https://github.com/Blaise1030/tabsh/commit/8fda97f))
- **sessions:** Keep the No folder dialog wording ([a69be58](https://github.com/Blaise1030/tabsh/commit/a69be58))
- **board:** Review fixes for Create PR UX and event shape ([b46968f](https://github.com/Blaise1030/tabsh/commit/b46968f))
- **palette:** Drop Basecoat's command script; give focus back once the dialog lets go ([9ec1946](https://github.com/Blaise1030/tabsh/commit/9ec1946))
- **web:** Page shortcuts wait while the palette is open; safer chat links ([49f3ff6](https://github.com/Blaise1030/tabsh/commit/49f3ff6))
- **chat:** SafeHref reads a link as a browser does; footnotes keep their labels ([b3584a0](https://github.com/Blaise1030/tabsh/commit/b3584a0))
- **sessions:** Bind spawn to worktree_path after ensure ([848380f](https://github.com/Blaise1030/tabsh/commit/848380f))
- **board:** Keep archived cards through cleanup and surface ensure notes ([6bb1f50](https://github.com/Blaise1030/tabsh/commit/6bb1f50))
- **sessions:** Stop side shells on archive and harden cleanup races ([52f904c](https://github.com/Blaise1030/tabsh/commit/52f904c))
- **sessions:** Bound stop wait so delete cannot stall for 30s ([3716d6b](https://github.com/Blaise1030/tabsh/commit/3716d6b))
- **sessions:** Address goldfish stop-race, ensure turn, and path identity ([c33493d](https://github.com/Blaise1030/tabsh/commit/c33493d))
- **git:** Serialize merge cleanup and keep locally-ahead tips ([409b8c2](https://github.com/Blaise1030/tabsh/commit/409b8c2))
- Worktree dogfood polish and retro process notes ([c167131](https://github.com/Blaise1030/tabsh/commit/c167131))
- **chat:** Show live thinking, wrap permission prompts, index turns in one pass ([df45544](https://github.com/Blaise1030/tabsh/commit/df45544))
- **board:** Address pass-1 review of the menus ([cce7f66](https://github.com/Blaise1030/tabsh/commit/cce7f66))
- **board:** Keep the Tags panel's keys, and read the card menu once it's settled ([ccae136](https://github.com/Blaise1030/tabsh/commit/ccae136))
- **board:** A card's Tags submenu opened from the keyboard starts at its field ([fac1d23](https://github.com/Blaise1030/tabsh/commit/fac1d23))
- **web:** Let the CSP load only xterm's path from the CDN ([a3ff159](https://github.com/Blaise1030/tabsh/commit/a3ff159))
- **web:** Keep group label tints and ghost hovers in dark themes ([db4a27e](https://github.com/Blaise1030/tabsh/commit/db4a27e))
- **chat:** Paint a streaming reply before it ends ([36e758d](https://github.com/Blaise1030/tabsh/commit/36e758d))
- **board:** Show the list heading's focus outline ([4ee9180](https://github.com/Blaise1030/tabsh/commit/4ee9180))
- **git:** Merge cleanup reads the card's own PR before deleting its branch ([2e0ac7d](https://github.com/Blaise1030/tabsh/commit/2e0ac7d))

## v1.10.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.9.0...v1.10.0)

### Features

- **board:** & and ([ in queries; tick helpers for the filter editor](https://github.com/Blaise1030/tabsh/commit/ in queries; tick helpers for the filter editor))
- **board:** Redesign the filter menu; tags and views apart ([ad320da](https://github.com/Blaise1030/tabsh/commit/ad320da))

## v1.9.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.8.3...v1.9.0)

### Features

- **board:** A query language for filtering cards ([eebbef1](https://github.com/Blaise1030/tabsh/commit/eebbef1))
- **board:** Edit, complete and migrate filter queries ([6bf36db](https://github.com/Blaise1030/tabsh/commit/6bf36db))
- **board:** Saved views and the current filter ([00603fe](https://github.com/Blaise1030/tabsh/commit/00603fe))
- **board:** Filter by query and save views ([393a713](https://github.com/Blaise1030/tabsh/commit/393a713))
- **palette:** Pick a board view from the palette ([3a2e059](https://github.com/Blaise1030/tabsh/commit/3a2e059))

### Fixes

- **board:** Enter applies the typed query; view ids without randomUUID ([7842282](https://github.com/Blaise1030/tabsh/commit/7842282))

## v1.8.3

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.8.2...v1.8.3)

### Fixes

- **deps:** Update `undici` to 8.12.3 to resolve Dependabot security alerts
- **deps:** Update `tokio` to 1.53.3 for RUSTSEC-2026-0386

## v1.8.2

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.8.1...v1.8.2)

### Fixes

- **files:** List any absolute path for the explorer, and keep `/` shallow so huge roots stay usable

## v1.8.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.8.0...v1.8.1)

### Fixes

- **board:** Dock the folded Archived strip at the board's right edge ([6aad1b3](https://github.com/Blaise1030/tabsh/commit/6aad1b3))

## v1.8.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.7.0...v1.8.0)

### Features

- **board:** Search tags where they're listed; Archived starts folded ([cb66c22](https://github.com/Blaise1030/tabsh/commit/cb66c22))

## v1.7.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.6.1...v1.7.0)

### Features

- **palette:** Search sessions by title, > for sessions only ([e7956b3](https://github.com/Blaise1030/tabsh/commit/e7956b3))

## v1.6.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.6.0...v1.6.1)

### Fixes

- **sessions:** Resume a started card parked back in Backlog after a restart ([d054598](https://github.com/Blaise1030/tabsh/commit/d054598))
- **cli:** Keep the card In progress while Claude Code waits on its subagents ([26b6d7a](https://github.com/Blaise1030/tabsh/commit/26b6d7a))


## v1.6.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.5.1...v1.6.0)

### Features

- **cli:** Tabsh new and tabsh list for agents creating cards ([405c4ae](https://github.com/Blaise1030/tabsh/commit/405c4ae))

### Fixes

- **board:** Announce a new card instead of resyncing every page ([58b6931](https://github.com/Blaise1030/tabsh/commit/58b6931))

## v1.5.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.5.0...v1.5.1)

### Fixes

- **security:** Require token for origin-less API access ([9ccd678](https://github.com/Blaise1030/tabsh/commit/9ccd678))
- **security:** Validate token file on its descriptor, document threat model ([580f288](https://github.com/Blaise1030/tabsh/commit/580f288))

## v1.5.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.3.0...v1.5.0)

### Features

- **chat:** Add agent mode and approvals controls ([c1f5d51](https://github.com/Blaise1030/tabsh/commit/c1f5d51))

### Fixes

- **web:** Rebuild embedded app assets from a clean checkout ([952685d](https://github.com/Blaise1030/tabsh/commit/952685d))

## v1.4.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.3.0...v1.4.0)

### Features

- **chat:** Add agent mode and approvals controls ([c1f5d51](https://github.com/Blaise1030/tabsh/commit/c1f5d51))

## v1.3.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.1.0...v1.3.0)

### Features

- **web:** Add Product Hunt badge to the landing page ([a8f4bc6](https://github.com/Blaise1030/tabsh/commit/a8f4bc6))
- **web:** Show the Product Hunt badge under the description ([707e05c](https://github.com/Blaise1030/tabsh/commit/707e05c))

### Fixes

- **web:** Put the hero badge after the install command ([10b993c](https://github.com/Blaise1030/tabsh/commit/10b993c))
- **web:** Use the dark Product Hunt badge in both themes ([a2ce111](https://github.com/Blaise1030/tabsh/commit/a2ce111))

## v1.2.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.1.0...v1.2.0)

### Features

- **web:** Add Product Hunt badge to the landing page ([a8f4bc6](https://github.com/Blaise1030/tabsh/commit/a8f4bc6))
- **web:** Show the Product Hunt badge under the description ([707e05c](https://github.com/Blaise1030/tabsh/commit/707e05c))

### Fixes

- **web:** Put the hero badge after the install command ([10b993c](https://github.com/Blaise1030/tabsh/commit/10b993c))
- **web:** Use the dark Product Hunt badge in both themes ([a2ce111](https://github.com/Blaise1030/tabsh/commit/a2ce111))

## v1.1.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v1.0.0...v1.1.0)

### Features

- **web:** Make the board home and land onboarding in split ([ca576a0](https://github.com/Blaise1030/tabsh/commit/ca576a0))

## v1.0.0

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.40...v1.0.0)

Your shells and coding agents, one calm scroll. The first stable release puts
the terminal and your agents in a browser tab, with one board across every
project. Shells survive reloads, restarts and closed laptops; cards move when
you move them, or when the agent reports what it is doing.

### Highlights

- **One board, every project.** Backlog, In progress, Needs input, Completed and Archived, as columns or as one list. Drag a card or open its terminal.
- **Agents move their own cards.** `tabsh setup` adds hooks so a prompt, a permission request or a finished turn updates the card. Outside tabsh the hooks do nothing.
- **TUI or UI per card.** A real terminal, or an ACP chat with models, tool calls, permission prompts, image attachments and path links. Claude Code, Codex, Cursor CLI and OpenCode are tested; any CLI that takes a prompt can be a provider.
- **Local by default.** A Rust daemon on 127.0.0.1, a token in the URL fragment, no account, no relay, no telemetry. Tailscale is optional for another device.
- **Installs that stay installed.** Checksum-verified macOS and Linux binaries, a Homebrew tap, and `brew services` to keep the daemon running from login.

### Features

- **web:** Add the press kit and refresh the social card ([2bd0ba1](https://github.com/Blaise1030/tabsh/commit/2bd0ba1))

## v0.1.40

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.39...v0.1.40)

### Fixes

- **chat:** Stabilize streaming rows and pin scroll ([199387c](https://github.com/Blaise1030/tabsh/commit/199387c))
- **chat:** Incremental transcript, per-card panels, durable queue ([588651b](https://github.com/Blaise1030/tabsh/commit/588651b))
- **chat:** Move UI cards back to In progress on follow-up ([cd29179](https://github.com/Blaise1030/tabsh/commit/cd29179))

## v0.1.39

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.37...v0.1.39)

### Features

- **chat:** Badges, path links, image drop, and folded tool ops ([011dee6](https://github.com/Blaise1030/tabsh/commit/011dee6))
- **chat:** Path badges, composer polish, and window-drop images ([c5bcc78](https://github.com/Blaise1030/tabsh/commit/c5bcc78))
- **chat:** Restyle permission rows as responsive icon cards ([68091d1](https://github.com/Blaise1030/tabsh/commit/68091d1))
- **chat:** Persist answered permissions and add image lightbox ([78028d2](https://github.com/Blaise1030/tabsh/commit/78028d2))

### Fixes

- **chat:** Render GFM tables and soften composer fade ([4ca309f](https://github.com/Blaise1030/tabsh/commit/4ca309f))
- **web:** Prebundle remark stack for Astro/Vite dev ([ebffcbf](https://github.com/Blaise1030/tabsh/commit/ebffcbf))
- **chat:** Satisfy biome a11y/format on image lightbox ([8686b90](https://github.com/Blaise1030/tabsh/commit/8686b90))

## v0.1.38

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.37...v0.1.38)

### Features

- **chat:** Badges, path links, image drop, and folded tool ops ([011dee6](https://github.com/Blaise1030/tabsh/commit/011dee6))
- **chat:** Path badges, composer polish, and window-drop images ([c5bcc78](https://github.com/Blaise1030/tabsh/commit/c5bcc78))
- **chat:** Restyle permission rows as responsive icon cards ([68091d1](https://github.com/Blaise1030/tabsh/commit/68091d1))
- **chat:** Persist answered permissions and add image lightbox ([78028d2](https://github.com/Blaise1030/tabsh/commit/78028d2))

### Fixes

- **chat:** Render GFM tables and soften composer fade ([4ca309f](https://github.com/Blaise1030/tabsh/commit/4ca309f))
- **web:** Prebundle remark stack for Astro/Vite dev ([ebffcbf](https://github.com/Blaise1030/tabsh/commit/ebffcbf))
- **chat:** Satisfy biome a11y/format on image lightbox ([8686b90](https://github.com/Blaise1030/tabsh/commit/8686b90))

## v0.1.37

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.36...v0.1.37)

### Fixes

- **settings:** Let providers set ACP command for UI mode ([9748dce](https://github.com/Blaise1030/tabsh/commit/9748dce))

## v0.1.36

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.35...v0.1.36)

### Features

- **sessions:** Persist tui ([ui mode on cards](https://github.com/Blaise1030/tabsh/commit/ui mode on cards))
- **settings:** Optional ACP command per agent provider ([a21a8f2](https://github.com/Blaise1030/tabsh/commit/a21a8f2))
- **chat:** ACP stdio client with fake agent tests ([60d1f0f](https://github.com/Blaise1030/tabsh/commit/60d1f0f))
- **chat:** ACP session manager, SSE routes, UI launch without PTY ([0b11c54](https://github.com/Blaise1030/tabsh/commit/0b11c54))
- **board:** TUI ([UI mode beside New card agent provider](https://github.com/Blaise1030/tabsh/commit/UI mode beside New card agent provider))
- **web:** ACP chat panel for UI-mode cards ([da16847](https://github.com/Blaise1030/tabsh/commit/da16847))
- **chat:** Stop, permission approve, status mapping hooks ([1a27521](https://github.com/Blaise1030/tabsh/commit/1a27521))
- **chat:** Render UI transcript markdown as Solid elements ([8d37e4d](https://github.com/Blaise1030/tabsh/commit/8d37e4d))
- **chat:** Use a small send icon button in the composer ([027ada1](https://github.com/Blaise1030/tabsh/commit/027ada1))
- **chat:** Full-width message rows with a left agent icon ([a9acb76](https://github.com/Blaise1030/tabsh/commit/a9acb76))
- **chat:** Show the user avatar beside the composer ([f9b9c91](https://github.com/Blaise1030/tabsh/commit/f9b9c91))
- **chat:** Collapse tool calls and fold streamed updates ([d92b8ac](https://github.com/Blaise1030/tabsh/commit/d92b8ac))
- **new-card:** Put TUI/UI mode inside the agent selector ([a44c23f](https://github.com/Blaise1030/tabsh/commit/a44c23f))
- **new-card:** Use a Mode switch instead of TUI/UI menu rows ([54af83c](https://github.com/Blaise1030/tabsh/commit/54af83c))
- **chat:** Show the user message optimistically on send ([ec31d71](https://github.com/Blaise1030/tabsh/commit/ec31d71))
- **chat:** Queue follow-ups while busy; Steer stops and sends next ([89e7b63](https://github.com/Blaise1030/tabsh/commit/89e7b63))
- **chat:** Drop the send button; Enter submits ([71b8610](https://github.com/Blaise1030/tabsh/commit/71b8610))
- **chat:** Shimmer beside the agent avatar while the turn is open ([fddeedd](https://github.com/Blaise1030/tabsh/commit/fddeedd))
- **chat:** Mark queued messages with a squiggly Queued divider ([1529b3d](https://github.com/Blaise1030/tabsh/commit/1529b3d))
- **chat:** Model picker from ACP configOptions ([c31fc72](https://github.com/Blaise1030/tabsh/commit/c31fc72))
- **chat:** Attach images beside the model picker ([9fa3620](https://github.com/Blaise1030/tabsh/commit/9fa3620))

### Performance

- **chat:** Render markdown with solid-markdown reconcile ([960b56e](https://github.com/Blaise1030/tabsh/commit/960b56e))

### Fixes

- **chat:** Concurrent cancel via &self AcpClient, drop auto-allow fallback ([1ee707e](https://github.com/Blaise1030/tabsh/commit/1ee707e))
- **chat:** Gap-free SSE replay, pre-live subscribers, single start reservation ([c2e3603](https://github.com/Blaise1030/tabsh/commit/c2e3603))
- **chat:** Single atomic claim for PTY-vs-chat exclusion ([e611538](https://github.com/Blaise1030/tabsh/commit/e611538))
- **chat:** Show spawn failures and keep UI input in the composer ([643eb96](https://github.com/Blaise1030/tabsh/commit/643eb96))
- **chat:** Cancel every prompt and prefer allow_once ([3ebdf36](https://github.com/Blaise1030/tabsh/commit/3ebdf36))
- **chat:** Keep launch prompt cancelled if a message waits on handshake ([abe1681](https://github.com/Blaise1030/tabsh/commit/abe1681))
- **chat:** Mark the client cancelled after the live insert ([53c6712](https://github.com/Blaise1030/tabsh/commit/53c6712))
- **chat:** Wire permission, stop, restart, and the launch prompt ([52ecf2d](https://github.com/Blaise1030/tabsh/commit/52ecf2d))
- **chat:** Fade the transcript at the top as well as the bottom ([280adc3](https://github.com/Blaise1030/tabsh/commit/280adc3))
- **chat:** Cap the chat column at max-w-5xl ([4b46673](https://github.com/Blaise1030/tabsh/commit/4b46673))
- **chat:** Keep the composer in the list, sticky at the bottom ([9f0d944](https://github.com/Blaise1030/tabsh/commit/9f0d944))
- **chat:** Scroll the full chat pane, not the max-w column ([44bdee9](https://github.com/Blaise1030/tabsh/commit/44bdee9))
- **chat:** Scroll to the bottom when a message is sent ([1ac7d51](https://github.com/Blaise1030/tabsh/commit/1ac7d51))
- **chat:** Keep the composer under the latest message when short ([fc3ec79](https://github.com/Blaise1030/tabsh/commit/fc3ec79))
- **chat:** Use circular avatars in the transcript ([808e3cd](https://github.com/Blaise1030/tabsh/commit/808e3cd))
- **chat:** Auto-grow the composer textarea with its content ([2f826a1](https://github.com/Blaise1030/tabsh/commit/2f826a1))
- **chat:** Collapse thinking traces behind a Thought disclosure ([e88f37a](https://github.com/Blaise1030/tabsh/commit/e88f37a))
- **chat:** Add more top padding above the composer ([4791eb3](https://github.com/Blaise1030/tabsh/commit/4791eb3))
- **chat:** Omit thinking from the transcript; keep tool titles short ([9f7a308](https://github.com/Blaise1030/tabsh/commit/9f7a308))
- **chat:** Vertically align the first line with the avatar mid ([56f8857](https://github.com/Blaise1030/tabsh/commit/56f8857))
- **chat:** Remove the fade gradient above the composer ([4fb275b](https://github.com/Blaise1030/tabsh/commit/4fb275b))
- **chat:** Show shimmering Loading… only while waiting for a reply ([190cd90](https://github.com/Blaise1030/tabsh/commit/190cd90))
- **chat:** Cap the Queued divider at max-w-3xl ([6390767](https://github.com/Blaise1030/tabsh/commit/6390767))
- **ui:** Use thinner scrollbars across the app ([4654df4](https://github.com/Blaise1030/tabsh/commit/4654df4))
- **chat:** Enlarge Loading… and add top padding ([ec7300f](https://github.com/Blaise1030/tabsh/commit/ec7300f))
- **chat:** Tone down Loading… size and padding ([2f08a7d](https://github.com/Blaise1030/tabsh/commit/2f08a7d))
- **chat:** Set composer padding-top to 1rem ([77ef59e](https://github.com/Blaise1030/tabsh/commit/77ef59e))
- **chat:** Remove Stop button from composer ([6ad92a7](https://github.com/Blaise1030/tabsh/commit/6ad92a7))
- **chat:** Remove Steer button from composer ([a2f977e](https://github.com/Blaise1030/tabsh/commit/a2f977e))
- **chat:** Reduce composer padding-top ([ddd9cc3](https://github.com/Blaise1030/tabsh/commit/ddd9cc3))
- **chat:** Ignore queued lines in turnWaiting ([78c86ef](https://github.com/Blaise1030/tabsh/commit/78c86ef))
- **chat:** Seal orphan open turns and restore Stop ([14f7e6f](https://github.com/Blaise1030/tabsh/commit/14f7e6f))
- **chat:** Clear stuck ACP prompts after restart ([c897962](https://github.com/Blaise1030/tabsh/commit/c897962))
- **chat:** Show agent icon on ACP error rows ([f2a4d08](https://github.com/Blaise1030/tabsh/commit/f2a4d08))
- **chat:** Put model picker under composer with search ([2aa7651](https://github.com/Blaise1030/tabsh/commit/2aa7651))
- **chat:** Keep model popover inside the viewport ([5b011c0](https://github.com/Blaise1030/tabsh/commit/5b011c0))
- **chat:** Retry model list until the agent is live ([cf56f1d](https://github.com/Blaise1030/tabsh/commit/cf56f1d))
- **chat:** Start ACP on open so the model chip can appear ([2f18320](https://github.com/Blaise1030/tabsh/commit/2f18320))
- **chat:** Match model picker chrome to the Tags chip ([35e61b6](https://github.com/Blaise1030/tabsh/commit/35e61b6))
- **chat:** Align attach and model chip heights ([28bdb25](https://github.com/Blaise1030/tabsh/commit/28bdb25))
- **chat:** Taller model picker list rows ([8cc54ae](https://github.com/Blaise1030/tabsh/commit/8cc54ae))
- **chat:** Stop as small icon button ([3ed227c](https://github.com/Blaise1030/tabsh/commit/3ed227c))
- **chat:** Bottom-to-top gradient on composer dock ([c675629](https://github.com/Blaise1030/tabsh/commit/c675629))
- **ci:** Clear biome and clippy failures for ACP UI ([438f01d](https://github.com/Blaise1030/tabsh/commit/438f01d))
- **e2e:** OpenCode in providers list; relax UI card column assert ([71d81e5](https://github.com/Blaise1030/tabsh/commit/71d81e5))

## v0.1.35

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.34...v0.1.35)

### Features

- Open card menus from the board ([c4760b5](https://github.com/Blaise1030/tabsh/commit/c4760b5))
- **web:** Add the temporary VanJS bridge and presence lists ([54417f6](https://github.com/Blaise1030/tabsh/commit/54417f6))
- **web:** Extract shadcn tokens with a Tailwind theme bridge ([2949e77](https://github.com/Blaise1030/tabsh/commit/2949e77))

### Performance

- **daemon:** Signal bells and coalesce socket output ([2c3b100](https://github.com/Blaise1030/tabsh/commit/2c3b100))
- **web:** Xterm 6 with WebGL on the Solid UI base ([bd110d1](https://github.com/Blaise1030/tabsh/commit/bd110d1))

### Fixes

- **web:** Presence rows follow their list on first render ([652bdb2](https://github.com/Blaise1030/tabsh/commit/652bdb2))
- **web:** Tick a tag from its label in the Tags picker ([fdc4dbf](https://github.com/Blaise1030/tabsh/commit/fdc4dbf))

## v0.1.34

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.33...v0.1.34)

### Fixes

- **web:** Remove extra spacing before card timestamps ([cc1fd19](https://github.com/Blaise1030/tabsh/commit/cc1fd19))

## v0.1.33

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.32...v0.1.33)

### Fixes

- **web:** List row note follows the title, and wraps under it ([0cf3631](https://github.com/Blaise1030/tabsh/commit/0cf3631))

## v0.1.32

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.31...v0.1.32)

### Fixes

- **web:** List rows center one line and keep the status icon with the title ([f609e64](https://github.com/Blaise1030/tabsh/commit/f609e64))

## v0.1.31

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.29...v0.1.31)

### Features

- Side terminals — more shells inside a card ([637e4ba](https://github.com/Blaise1030/tabsh/commit/637e4ba))

### Fixes

- **web:** Rebuild the embedded app with a clean npm ci ([6d8bd39](https://github.com/Blaise1030/tabsh/commit/6d8bd39))

## v0.1.30

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.29...v0.1.30)

### Features

- Side terminals — more shells inside a card ([637e4ba](https://github.com/Blaise1030/tabsh/commit/637e4ba))

## v0.1.29

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.28...v0.1.29)

### Features

- **web:** Make the app installable as a PWA ([f437718](https://github.com/Blaise1030/tabsh/commit/f437718))

## v0.1.28

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.27...v0.1.28)

### Features

- **web:** Mobile terminal polish ([0d2c0f0](https://github.com/Blaise1030/tabsh/commit/0d2c0f0))

### Fixes

- **web:** Stop focus zoom on wide touch screens; one-line palette labels ([01e1026](https://github.com/Blaise1030/tabsh/commit/01e1026))

## v0.1.27

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.26...v0.1.27)

### Features

- **remote:** Device tokens and the sharing flag ([2a855c4](https://github.com/Blaise1030/tabsh/commit/2a855c4))
- **guard:** Remote peers need a token on every route ([73c1350](https://github.com/Blaise1030/tabsh/commit/73c1350))
- **remote:** Listen on the Tailscale address ([c0421ae](https://github.com/Blaise1030/tabsh/commit/c0421ae))
- **remote:** /api/remote to share and pair devices ([c741861](https://github.com/Blaise1030/tabsh/commit/c741861))
- **remote:** Revoking a device closes its sockets ([8f9fe76](https://github.com/Blaise1030/tabsh/commit/8f9fe76))
- **remote:** Open on another device dialog ([88fd284](https://github.com/Blaise1030/tabsh/commit/88fd284))
- **web:** Open on another device is a palette page, not its own dialog ([e815d6a](https://github.com/Blaise1030/tabsh/commit/e815d6a))

### Fixes

- **remote:** Write a device's last_seen off the async workers ([d7c33d2](https://github.com/Blaise1030/tabsh/commit/d7c33d2))
- **remote:** Tighten the Tailscale pick and the listener's start ([d753a34](https://github.com/Blaise1030/tabsh/commit/d753a34))
- **remote:** Localhost is loopback; a fixed HOST doesn't retry the bind ([a50d44f](https://github.com/Blaise1030/tabsh/commit/a50d44f))
- **remote:** Refuse a socket whose device was revoked before it subscribed ([0610285](https://github.com/Blaise1030/tabsh/commit/0610285))
- **remote:** Keep a failed change's message and a new device's link when the QR fails ([0819197](https://github.com/Blaise1030/tabsh/commit/0819197))
- **ci:** A guard change runs the full e2e suite ([adfe196](https://github.com/Blaise1030/tabsh/commit/adfe196))
- **remote:** The state database is readable by its owner only ([163f04c](https://github.com/Blaise1030/tabsh/commit/163f04c))
- **remote:** A fixed HOST still lets other machines in with the token ([82acc58](https://github.com/Blaise1030/tabsh/commit/82acc58))
- **remote:** Turning sharing off closes another machine's main-token sockets ([be0df6c](https://github.com/Blaise1030/tabsh/commit/be0df6c))
- **remote:** One switch of sharing at a time ([5e06c8e](https://github.com/Blaise1030/tabsh/commit/5e06c8e))
- **remote:** A device's link isn't shown again when the dialog reopens ([92e034c](https://github.com/Blaise1030/tabsh/commit/92e034c))
- **web:** Another device keeps the token in its address, for a home-screen app ([1966f64](https://github.com/Blaise1030/tabsh/commit/1966f64))
- **web:** The router keeps the address's fragment, so a home-screen app keeps its token ([a103460](https://github.com/Blaise1030/tabsh/commit/a103460))
- **web:** On a phone, fields are 16px so iOS doesn't zoom into the palette ([1084233](https://github.com/Blaise1030/tabsh/commit/1084233))
- **web:** On a phone, the palette and New card sit above the on-screen keyboard ([fd6891a](https://github.com/Blaise1030/tabsh/commit/fd6891a))

## v0.1.26

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.25...v0.1.26)

### Fixes

- **web:** Squeeze a list row's tags and folder before its title, on mobile too ([a10430a](https://github.com/Blaise1030/tabsh/commit/a10430a))

## v0.1.25

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.24...v0.1.25)

### Features

- **web:** Open the palette and New card as bottom sheets on mobile ([2a4321e](https://github.com/Blaise1030/tabsh/commit/2a4321e))
- **web:** Add scroll-to-bottom button to the terminal ([4ad56ac](https://github.com/Blaise1030/tabsh/commit/4ad56ac))

### Fixes

- **board:** Keep prompt-made card titles up to 200 characters ([cf74020](https://github.com/Blaise1030/tabsh/commit/cf74020))

## v0.1.24

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.23...v0.1.24)

### Fixes

- **web:** Lighten welcome title and copy weights ([af54e08](https://github.com/Blaise1030/tabsh/commit/af54e08))

## v0.1.23

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.22...v0.1.23)

### Features

- **web:** Remember whether the welcome was seen and where the app opens ([d55f73a](https://github.com/Blaise1030/tabsh/commit/d55f73a))
- **web:** Define the welcome screens and the settings they write ([655cc79](https://github.com/Blaise1030/tabsh/commit/655cc79))
- **web:** Open a welcome on first load and let Skip dismiss it ([8e700f5](https://github.com/Blaise1030/tabsh/commit/8e700f5))
- **web:** Let the welcome set the view, theme, font, and typing sound ([8a04623](https://github.com/Blaise1030/tabsh/commit/8a04623))
- **web:** Set up a chosen agent from the welcome ([7982d50](https://github.com/Blaise1030/tabsh/commit/7982d50))
- **web:** Open the welcome again from the command palette ([649e1a3](https://github.com/Blaise1030/tabsh/commit/649e1a3))
- **web:** Match the welcome preview to the real board chrome ([e95c0a2](https://github.com/Blaise1030/tabsh/commit/e95c0a2))
- **web:** Add Open Graph and search metadata to the landing page ([06fed5b](https://github.com/Blaise1030/tabsh/commit/06fed5b))
- **web:** Restyle the welcome and offer Cursor CLI by default ([43aee0a](https://github.com/Blaise1030/tabsh/commit/43aee0a))
- **web:** Show RAM and CPU in the command palette ([30d40d8](https://github.com/Blaise1030/tabsh/commit/30d40d8))
- Polish welcome onboarding copy ([ea42fd4](https://github.com/Blaise1030/tabsh/commit/ea42fd4))

### Fixes

- **web:** Focus Continue first and harden the welcome spec ([3b850ff](https://github.com/Blaise1030/tabsh/commit/3b850ff))
- **web:** Pass Open Graph image size as text ([3a0fb50](https://github.com/Blaise1030/tabsh/commit/3a0fb50))
- **web:** Keep board tests off the welcome preview ([1010384](https://github.com/Blaise1030/tabsh/commit/1010384))

## v0.1.22

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.20...v0.1.22)

### Features

- **web:** Open the landing demo on the board beside a terminal ([a8f866d](https://github.com/Blaise1030/tabsh/commit/a8f866d))

### Fixes

- **web:** Rebuild the landing stylesheet in the embedded app ([a0e93be](https://github.com/Blaise1030/tabsh/commit/a0e93be))

## v0.1.21

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.20...v0.1.21)

### Features

- **web:** Open the landing demo on the board beside a terminal ([a8f866d](https://github.com/Blaise1030/tabsh/commit/a8f866d))

## v0.1.20

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.17...v0.1.20)

### Features

- **web:** Add a docs page for setup and the hooks an agent runs ([aefbc5a](https://github.com/Blaise1030/tabsh/commit/aefbc5a))

### Fixes

- **web:** Load the landing demos without loading="lazy" ([a0a4eb4](https://github.com/Blaise1030/tabsh/commit/a0a4eb4))
- **board:** Rename a parked tab by the title its shell sets ([c0c99d1](https://github.com/Blaise1030/tabsh/commit/c0c99d1))

## v0.1.19

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.17...v0.1.19)

### Fixes

- **web:** Load the landing demos without loading="lazy" ([a0a4eb4](https://github.com/Blaise1030/tabsh/commit/a0a4eb4))
- **board:** Rename a parked tab by the title its shell sets ([c0c99d1](https://github.com/Blaise1030/tabsh/commit/c0c99d1))

## v0.1.18

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.17...v0.1.18)

### Fixes

- **web:** Load the landing demos without loading="lazy" ([a0a4eb4](https://github.com/Blaise1030/tabsh/commit/a0a4eb4))
- **board:** Rename a parked tab by the title its shell sets ([c0c99d1](https://github.com/Blaise1030/tabsh/commit/c0c99d1))

## v0.1.17

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.15...v0.1.17)

### Features

- **web:** Show the board, keys and an FAQ on the landing page ([d7c08ce](https://github.com/Blaise1030/tabsh/commit/d7c08ce))
- **board:** List layout beside the columns, as Linear's list view ([3257820](https://github.com/Blaise1030/tabsh/commit/3257820))
- **board:** Fade the list layout's top and bottom while rows are scrolled out ([560d731](https://github.com/Blaise1030/tabsh/commit/560d731))
- **board:** ⌘B steps through columns and list; no layout button ([b0aa984](https://github.com/Blaise1030/tabsh/commit/b0aa984))
- **board:** The Board button steps through terminals, columns and list ([8e17d81](https://github.com/Blaise1030/tabsh/commit/8e17d81))
- **app:** Comment on a selection and paste it into the terminal ([2c21b55](https://github.com/Blaise1030/tabsh/commit/2c21b55))

### Fixes

- **app:** Keep New card open when a selection is dragged onto the backdrop ([d6228b7](https://github.com/Blaise1030/tabsh/commit/d6228b7))
- **board:** No drawer-edge fade over the list layout ([6e62422](https://github.com/Blaise1030/tabsh/commit/6e62422))
- **web:** Start the landing demo after its fetch replacement ([f02698b](https://github.com/Blaise1030/tabsh/commit/f02698b))

## v0.1.16

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.15...v0.1.16)

### Features

- **web:** Show the board, keys and an FAQ on the landing page ([d7c08ce](https://github.com/Blaise1030/tabsh/commit/d7c08ce))
- **app:** Comment on a selection and paste it into the terminal ([2c21b55](https://github.com/Blaise1030/tabsh/commit/2c21b55))

### Fixes

- **app:** Keep New card open when a selection is dragged onto the backdrop ([d6228b7](https://github.com/Blaise1030/tabsh/commit/d6228b7))
- **web:** Start the landing demo after its fetch replacement ([f02698b](https://github.com/Blaise1030/tabsh/commit/f02698b))

## v0.1.15

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.14...v0.1.15)

### Fixes

- **web:** Refresh the daemon's embedded app after the board filter ([80dfa26](https://github.com/Blaise1030/tabsh/commit/80dfa26))

## v0.1.14

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.13...v0.1.14)

### Features

- **app:** Show About tabsh as a page of the palette ([8c8fc2b](https://github.com/Blaise1030/tabsh/commit/8c8fc2b))
- Install with brew install blaise1030/tap/tabsh ([871fa04](https://github.com/Blaise1030/tabsh/commit/871fa04))
- **app:** Coalesce the active tab's bursty output into one write a frame ([2891c35](https://github.com/Blaise1030/tabsh/commit/2891c35))
- Parked tabs still show unread and ring ([f06c0e4](https://github.com/Blaise1030/tabsh/commit/f06c0e4))
- **web:** Frame the real app on the landing page ([f7e48ed](https://github.com/Blaise1030/tabsh/commit/f7e48ed))

### Performance

- **daemon:** Start shells on the blocking pool, one start per session ([38fe0be](https://github.com/Blaise1030/tabsh/commit/38fe0be))

### Fixes

- **app:** Serialize terminal reconnects after sleep or tab switch ([a6258cc](https://github.com/Blaise1030/tabsh/commit/a6258cc))
- **app:** Attach terminal sockets only while on screen ([f9eaaf9](https://github.com/Blaise1030/tabsh/commit/f9eaaf9))
- **daemon:** Spawn shell on launch when none is attached ([1a1b327](https://github.com/Blaise1030/tabsh/commit/1a1b327))
- **app:** Connect visible terminals immediately; harden explorer e2e wait ([738d27e](https://github.com/Blaise1030/tabsh/commit/738d27e))
- **sessions:** Flush never holds the db while copying scrollback ([8d30985](https://github.com/Blaise1030/tabsh/commit/8d30985))
- **daemon:** Fall back to the account's login shell when $SHELL is unset ([81a2f41](https://github.com/Blaise1030/tabsh/commit/81a2f41))
- **sessions:** Copy replay history by slices, not byte by byte ([717cc4f](https://github.com/Blaise1030/tabsh/commit/717cc4f))
- **app:** Soften the board's horizontal scroll fade ([7fc0ba2](https://github.com/Blaise1030/tabsh/commit/7fc0ba2))
- **sessions:** Close the flush/shutdown and flush/restart scrollback races ([4383f41](https://github.com/Blaise1030/tabsh/commit/4383f41))
- Review of parked-tab activity (bells, throttle, upgrade, flake) ([828d913](https://github.com/Blaise1030/tabsh/commit/828d913))
- **app:** Review fixes for active-tab write coalescing ([6b2003d](https://github.com/Blaise1030/tabsh/commit/6b2003d))
- **daemon:** Close and prompt edits wait off the async workers ([b9b3d4b](https://github.com/Blaise1030/tabsh/commit/b9b3d4b))
- Park idle activity sweepers; send held output on exit ([d5f5e24](https://github.com/Blaise1030/tabsh/commit/d5f5e24))
- **app:** Draw the board's drop marker as a straight line ([8b56da0](https://github.com/Blaise1030/tabsh/commit/8b56da0))
- **web:** Keep the board filter across reloads ([bc467ac](https://github.com/Blaise1030/tabsh/commit/bc467ac))

## v0.1.13

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.12...v0.1.13)

### Features

- **board:** Show Archived as a column like the others ([efda3c3](https://github.com/Blaise1030/tabsh/commit/efda3c3))
- **board:** A hook's move puts the card at the end of its new column ([2111d1b](https://github.com/Blaise1030/tabsh/commit/2111d1b))
- **sound:** Pick the Needs input and Completed chimes ([13bbdc7](https://github.com/Blaise1030/tabsh/commit/13bbdc7))
- **board:** Agent providers, and resuming a card's agent after tabsh restarts ([4062d4f](https://github.com/Blaise1030/tabsh/commit/4062d4f))
- **board:** OpenCode, resumed and kept current by its plugin ([fc44e3a](https://github.com/Blaise1030/tabsh/commit/fc44e3a))
- **board:** New card laid out like Linear, with images ([af24f06](https://github.com/Blaise1030/tabsh/commit/af24f06))
- **board:** Filter cards by tag and folder from the tab bar ([1cb0618](https://github.com/Blaise1030/tabsh/commit/1cb0618))
- **board:** Fade scrolled columns and settle the drawer chrome ([17e0f95](https://github.com/Blaise1030/tabsh/commit/17e0f95))
- **board:** Add a New card shortcut and point the drawer close right ([c5c0d54](https://github.com/Blaise1030/tabsh/commit/c5c0d54))
- **board:** Edit a Backlog card, and show each card's agent ([ac23b3c](https://github.com/Blaise1030/tabsh/commit/ac23b3c))

### Fixes

- **e2e:** Follow the tag field and click the New card backdrop ([627710b](https://github.com/Blaise1030/tabsh/commit/627710b))
- **board:** Keep a card's menu whole over the column fades ([ab3338e](https://github.com/Blaise1030/tabsh/commit/ab3338e))

## v0.1.12

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.11...v0.1.12)

### Features

- **nav:** The place and its query string ([8a34912](https://github.com/Blaise1030/tabsh/commit/8a34912))
- **nav:** Tab switches are navigations, so Back and reload keep your tab ([a126ec7](https://github.com/Blaise1030/tabsh/commit/a126ec7))
- **board:** Opening the board is a navigation ([8b93737](https://github.com/Blaise1030/tabsh/commit/8b93737))
- **files:** The open file and line are part of the place ([2944af0](https://github.com/Blaise1030/tabsh/commit/2944af0))
- **explorer:** Opening the explorer is a navigation ([e5ff1bf](https://github.com/Blaise1030/tabsh/commit/e5ff1bf))
- **palette:** The palette is a place; Back closes it ([8d6c27f](https://github.com/Blaise1030/tabsh/commit/8d6c27f))
- **nav:** Back and Forward keybindings and palette entries; rebuild the embedded app ([23e3f0f](https://github.com/Blaise1030/tabsh/commit/23e3f0f))
- **sound:** Typing sounds everywhere in the app, and in the previewed pack ([8a56f16](https://github.com/Blaise1030/tabsh/commit/8a56f16))
- **ui:** VanJS, icons as tags, and keyed lists ([16ee973](https://github.com/Blaise1030/tabsh/commit/16ee973))
- **ui:** The page shell is components mounted from main ([b2cf913](https://github.com/Blaise1030/tabsh/commit/b2cf913))
- **sessions:** Tabs are components driven by session state ([6354f17](https://github.com/Blaise1030/tabsh/commit/6354f17))
- **sessions:** Tab groups and copies are rendered from state ([c23062f](https://github.com/Blaise1030/tabsh/commit/c23062f))
- **board:** The board is components driven by card state ([649c3bf](https://github.com/Blaise1030/tabsh/commit/649c3bf))
- **palette:** Palette pages are components ([0f46aae](https://github.com/Blaise1030/tabsh/commit/0f46aae))
- **explorer:** The sidebar's chrome is components ([8900696](https://github.com/Blaise1030/tabsh/commit/8900696))
- **files:** The file pane's chrome is components ([6d0ea8a](https://github.com/Blaise1030/tabsh/commit/6d0ea8a))
- **ui:** About and New card are components ([8e8ee2c](https://github.com/Blaise1030/tabsh/commit/8e8ee2c))
- **board:** Long card titles and notes clamp to two lines, with Show more; rebuild the embedded app ([10f00e0](https://github.com/Blaise1030/tabsh/commit/10f00e0))
- **board:** The board replaces the workspace and hides the tabs; card drags don't light the file drop ([6def26d](https://github.com/Blaise1030/tabsh/commit/6def26d))
- **board:** A card opens its terminal in a resizable drawer beside the board ([c3f26a3](https://github.com/Blaise1030/tabsh/commit/c3f26a3))
- **board:** A Move menu on each card and in the drawer's bar ([c546154](https://github.com/Blaise1030/tabsh/commit/c546154))
- **board:** A new card goes on top of its column ([3ead2b6](https://github.com/Blaise1030/tabsh/commit/3ead2b6))
- **board:** The Move menu is Basecoat's dropdown; a narrow shade at the drawer's edge ([52abf72](https://github.com/Blaise1030/tabsh/commit/52abf72))
- **board:** Needs input and Completed have no + button ([6c449e2](https://github.com/Blaise1030/tabsh/commit/6c449e2))
- **board:** Opening the board keeps the open tab in its drawer ([1ffc13e](https://github.com/Blaise1030/tabsh/commit/1ffc13e))
- **board:** A click on the board's empty space closes the drawer ([6fa27f7](https://github.com/Blaise1030/tabsh/commit/6fa27f7))
- **board:** A card's menu offers Archive and Delete session ([aba6968](https://github.com/Blaise1030/tabsh/commit/aba6968))
- **board:** A ⋯ button opens a card's menu; no separate Archive button ([2116e30](https://github.com/Blaise1030/tabsh/commit/2116e30))
- **board:** A Tags submenu in the card's menu ([68ea5ab](https://github.com/Blaise1030/tabsh/commit/68ea5ab))
- **board:** A desktop notification when an agent needs you or is done ([cd859ae](https://github.com/Blaise1030/tabsh/commit/cd859ae))
- **board:** A chime with each status notification ([6265f7d](https://github.com/Blaise1030/tabsh/commit/6265f7d))
- **board:** An archived card's Restore and Delete live in its menu ([0efb4c4](https://github.com/Blaise1030/tabsh/commit/0efb4c4))

### Fixes

- **app:** A reload no longer answers queries in the replayed scrollback ([c2131d2](https://github.com/Blaise1030/tabsh/commit/c2131d2))
- **nav:** Steps a superseded navigation never ran still run on the next one ([c2ba270](https://github.com/Blaise1030/tabsh/commit/c2ba270))
- **nav:** A tab switch overtaken mid-load is still undone ([54df52a](https://github.com/Blaise1030/tabsh/commit/54df52a))
- **nav:** The palette's Go back only skips the palette's own entry; the Back key just closes it ([10b672d](https://github.com/Blaise1030/tabsh/commit/10b672d))
- **nav:** A reload keeps focus in the terminal; a failed startup sync no longer stalls the router ([675612f](https://github.com/Blaise1030/tabsh/commit/675612f))
- **nav:** Back and Forward take the keyboard to where they land ([4bc81bd](https://github.com/Blaise1030/tabsh/commit/4bc81bd))
- **explorer:** Closing the explorer hands the keyboard back to the terminal ([57e27e3](https://github.com/Blaise1030/tabsh/commit/57e27e3))
- **sessions:** A session opened twice is one tab ([65fd0a3](https://github.com/Blaise1030/tabsh/commit/65fd0a3))
- **ui:** Back and forward icons; component state-reading rule ([a56452b](https://github.com/Blaise1030/tabsh/commit/a56452b))
- **ui:** Keyed items drop their derives when removed; the empty state waits for the first tab ([142a41b](https://github.com/Blaise1030/tabsh/commit/142a41b))
- **sessions:** Closing tabs collapse even when their group empties; regrouping doesn't regrow tabs ([46160af](https://github.com/Blaise1030/tabsh/commit/46160af))
- **board:** A drop clears the drag state without waiting for dragend ([4b87abe](https://github.com/Blaise1030/tabsh/commit/4b87abe))
- **sessions:** A session opened twice is one tab and one terminal ([06d57a7](https://github.com/Blaise1030/tabsh/commit/06d57a7))
- **sessions:** Tags from another window show up; pin vanjs-core to 1.6 ([833827c](https://github.com/Blaise1030/tabsh/commit/833827c))

## v0.1.11

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.10...v0.1.11)

### Features

- **board:** Search the new card's folder, and pick its tags as chips ([dbc13d6](https://github.com/Blaise1030/tabsh/commit/dbc13d6))
- **board:** Pick a new card's tags from a list, or create one ([3b68c80](https://github.com/Blaise1030/tabsh/commit/3b68c80))

## v0.1.10

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.9...v0.1.10)

### Features

- **board:** Tag a new card, and title it by its prompt ([fb0b8f2](https://github.com/Blaise1030/tabsh/commit/fb0b8f2))

## v0.1.9

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.8...v0.1.9)

### Features

- **board:** A card made outside Backlog starts its agent at once ([3028063](https://github.com/Blaise1030/tabsh/commit/3028063))

### Fixes

- **app:** Dropping a board card no longer types its id into the terminal ([28e7cdf](https://github.com/Blaise1030/tabsh/commit/28e7cdf))

## v0.1.8

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.7...v0.1.8)

### Features

- **board:** Card status columns on sessions ([be43de2](https://github.com/Blaise1030/tabsh/commit/be43de2))
- **board:** Status endpoint, hook rules and events socket ([cfad89c](https://github.com/Blaise1030/tabsh/commit/cfad89c))
- **board:** Shells know their card; new cards can start their agent ([4f35f58](https://github.com/Blaise1030/tabsh/commit/4f35f58))
- **web:** Board model ([3563556](https://github.com/Blaise1030/tabsh/commit/3563556))
- **web:** Card status glyphs on tabs, live board events ([034a6d4](https://github.com/Blaise1030/tabsh/commit/034a6d4))
- **cli:** Tabsh status sets the terminal's card ([bc7442d](https://github.com/Blaise1030/tabsh/commit/bc7442d))
- **web:** The board view ([b900ddd](https://github.com/Blaise1030/tabsh/commit/b900ddd))
- **web:** New card dialog ([c8d8f0c](https://github.com/Blaise1030/tabsh/commit/c8d8f0c))
- **cli:** Tabsh setup prints the agent setup guide ([f75e64a](https://github.com/Blaise1030/tabsh/commit/f75e64a))
- Embed the board in the app; e2e and docs ([acae46b](https://github.com/Blaise1030/tabsh/commit/acae46b))
- **settings:** Add Monokai theme ([3d2a8e8](https://github.com/Blaise1030/tabsh/commit/3d2a8e8))
- **board:** A card's agent starts when it's dragged to In progress ([a100733](https://github.com/Blaise1030/tabsh/commit/a100733))
- **board:** A setup screen until the board is onboarded ([9981e3f](https://github.com/Blaise1030/tabsh/commit/9981e3f))

### Fixes

- **board:** Quote prompts for fish, drop control characters, clear pending input first ([0c3b4cd](https://github.com/Blaise1030/tabsh/commit/0c3b4cd))
- **web:** Board keyboard target, drag-safe render, archive selector ([f2e6f09](https://github.com/Blaise1030/tabsh/commit/f2e6f09))
- **cli:** Refine setup guide for clarity and shell safety ([fa7c175](https://github.com/Blaise1030/tabsh/commit/fa7c175))
- Board review findings (long prompts, archive, pinned names, hook edge cases) ([4a81766](https://github.com/Blaise1030/tabsh/commit/4a81766))

## v0.1.7

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.6...v0.1.7)

### Features

- **app:** Keep the tab filter across reloads and inside new tabs and tab keys ([06e3c9d](https://github.com/Blaise1030/tabsh/commit/06e3c9d))
- **app:** Switch the tab filter from the palette ([ac0f22f](https://github.com/Blaise1030/tabsh/commit/ac0f22f))
- **app:** Group tabs by repo or tag instead of filtering them ([4d01ee1](https://github.com/Blaise1030/tabsh/commit/4d01ee1))
- **app:** Group labels as Basecoat badges, underlined like Chrome's groups ([c48c064](https://github.com/Blaise1030/tabsh/commit/c48c064))
- **app:** Drag tabs between tag groups ([10529d5](https://github.com/Blaise1030/tabsh/commit/10529d5))

### Fixes

- **app:** Keep a tab opened while a sync is on its way ([8674208](https://github.com/Blaise1030/tabsh/commit/8674208))

## v0.1.6

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.5...v0.1.6)

### Features

- **daemon:** Tab order, a tab's project root, and folders-only listings ([4af6fe9](https://github.com/Blaise1030/tabsh/commit/4af6fe9))
- **app:** Tab labels, filtering and reordering; full-width tab bar ([bae0ca9](https://github.com/Blaise1030/tabsh/commit/bae0ca9))

## v0.1.5

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.4...v0.1.5)

### Features

- **daemon:** GET /api/files/tree lists the tab's project for the explorer ([e913cb2](https://github.com/Blaise1030/tabsh/commit/e913cb2))
- **app:** A file explorer sidebar for the active tab's project ([357ec95](https://github.com/Blaise1030/tabsh/commit/357ec95))
- **daemon:** GET /api/files/watch tells the explorer what changed on disk ([3cdfe76](https://github.com/Blaise1030/tabsh/commit/3cdfe76))
- **app:** A row menu in the explorer: insert path, cd here, open in new tab ([247c51a](https://github.com/Blaise1030/tabsh/commit/247c51a))
- **app:** Reach a row menu's items from the keyboard ([1e9b4a7](https://github.com/Blaise1030/tabsh/commit/1e9b4a7))
- **app:** Live updates as tree operations ([d426ce2](https://github.com/Blaise1030/tabsh/commit/d426ce2))
- **app:** The explorer follows the disk while the sidebar is open ([423cabe](https://github.com/Blaise1030/tabsh/commit/423cabe))
- **daemon:** The watch socket follows its tab's project root ([b657567](https://github.com/Blaise1030/tabsh/commit/b657567))
- **app:** The explorer re-roots when the shell moves to another project ([583761b](https://github.com/Blaise1030/tabsh/commit/583761b))
- **app:** Search the file explorer by name ([77f7ad2](https://github.com/Blaise1030/tabsh/commit/77f7ad2))
- **app:** A keybinding that focuses the explorer's search field ([4ee9917](https://github.com/Blaise1030/tabsh/commit/4ee9917))

### Fixes

- **app:** Keep a key's focus move from being undone by the menu's first focus ([59ffb43](https://github.com/Blaise1030/tabsh/commit/59ffb43))
- **app:** The explorer's search field matches dark themes ([88914ef](https://github.com/Blaise1030/tabsh/commit/88914ef))

## v0.1.4

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.3...v0.1.4)

### Fixes

- **app:** Typing sound comes back on time after the Mac sleeps ([8174c59](https://github.com/Blaise1030/tabsh/commit/8174c59))

## v0.1.3

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.2...v0.1.3)

### Features

- **app:** Fade the file out under the pane header once scrolled ([73d5cfa](https://github.com/Blaise1030/tabsh/commit/73d5cfa))
- **daemon:** HEAD /api/files reports the file's version ([9a2bccb](https://github.com/Blaise1030/tabsh/commit/9a2bccb))
- **app:** Record custom keybindings from the palette ([2bf5015](https://github.com/Blaise1030/tabsh/commit/2bf5015))
- **app:** Click the pane divider to split equally ([a908b86](https://github.com/Blaise1030/tabsh/commit/a908b86))
- **app:** Reopen each tab's file after a reload, in the terminal's font ([c480420](https://github.com/Blaise1030/tabsh/commit/c480420))

### Fixes

- **app:** Drop 'unsafe-inline' from the app's script policy ([547298c](https://github.com/Blaise1030/tabsh/commit/547298c))
- **app:** Fade Markdown previews out under the pane header ([a8702c9](https://github.com/Blaise1030/tabsh/commit/a8702c9))

## v0.1.2

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.1...v0.1.2)

### Features

- Serve the app page from the daemon for Safari, plus keybindings ([b04ba39](https://github.com/Blaise1030/tabsh/commit/b04ba39))
- **app:** Configurable keybindings for settings and tab switching ([06d74b5](https://github.com/Blaise1030/tabsh/commit/06d74b5))
- **daemon:** Resolve and classify files for the file pane ([637dc5d](https://github.com/Blaise1030/tabsh/commit/637dc5d))
- **daemon:** Read files for the file pane ([cf5b699](https://github.com/Blaise1030/tabsh/commit/cf5b699))
- **daemon:** Save files from the file pane, refusing stale versions ([a4bef31](https://github.com/Blaise1030/tabsh/commit/a4bef31))
- **daemon:** Open a new tab in a given directory Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> ([3c9215f](https://github.com/Blaise1030/tabsh/commit/3c9215f))
- **app:** Find URLs and paths in terminal output ([d8fd250](https://github.com/Blaise1030/tabsh/commit/d8fd250))
- **app:** Client for the daemon's file API ([66e558a](https://github.com/Blaise1030/tabsh/commit/66e558a))
- **app:** Open clicked paths in a read-only file pane ([6700d8e](https://github.com/Blaise1030/tabsh/commit/6700d8e))
- **app:** Edit and save files in the pane, with conflict detection ([039bf3b](https://github.com/Blaise1030/tabsh/commit/039bf3b))
- **app:** Resizable file pane and a choice of external editor ([f5d85e2](https://github.com/Blaise1030/tabsh/commit/f5d85e2))
- **daemon:** Serve the app's bundled scripts for its own copy of the page ([208d8d6](https://github.com/Blaise1030/tabsh/commit/208d8d6))
- **app:** Icon buttons and a full-height file pane ([b3502c3](https://github.com/Blaise1030/tabsh/commit/b3502c3))

### Fixes

- **app:** Sandbox SVG previews and load the file pane once ([04c1c35](https://github.com/Blaise1030/tabsh/commit/04c1c35))
- **app:** Focus the file pane on open and tighten save state ([1343f99](https://github.com/Blaise1030/tabsh/commit/1343f99))
- **daemon:** Require the token on the file API and harden file reads and saves ([1f85815](https://github.com/Blaise1030/tabsh/commit/1f85815))
- **app:** Trim link closers in linear time ([8fe145f](https://github.com/Blaise1030/tabsh/commit/8fe145f))

## v0.1.1

[compare changes](https://github.com/Blaise1030/tabsh/compare/v0.1.0...v0.1.1)

### Features

- Open the app in Safari via the daemon's own copy ([c1d6dc2](https://github.com/Blaise1030/tabsh/commit/c1d6dc2))

## v0.1.0


### Features

- **site:** Add a changelog page and automated release PRs ([8ec15b1](https://github.com/Blaise1030/tabsh/commit/8ec15b1))

