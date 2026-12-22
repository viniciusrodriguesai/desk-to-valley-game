# Desk to Valley

**Alpha 0.2.1** · Created and maintained by Vinicius Rodrigues (@viniciusrodriguesai)

*Different beginnings. One destination.*

Start in a bedroom with a few hours to spare each day. Should you work a paid shift, learn English or finish a project before an interview? Desk to Valley is a browser-based career and life simulation. Choose a background, manage your time and money, and build a life in the San Francisco Bay Area.

![The starting bedroom, current resources and four actions on day one](docs/screenshots/bedroom.png)

## Two ways to reach the Bay

Open **Laptop → Career** to see what you qualify for and what to work on next.

- **Employee.** Release two projects, improve your programming, communication and English, then interview for an on-site engineering role at LarkSpline. Local and remote contracts can help pay for the move.
- **Founder.** Pick a customer problem, build a minimum viable product and validate it with a live trial or a paid pilot. Pitch your startup to Copper Skylark Foundry, a fictional accelerator.

Win by earning an on-site offer or accelerator invitation and living in the Bay Area. If you live elsewhere, budget 240 credits for a move within the US or 500 from abroad. A tourist visit is a round trip. If you already live in the Bay Area, the qualifying offer is enough. The game’s employers, programs, costs and relocation rules are fictional.

![The employee route arrival screen with the Bay skyline and suspension bridge](docs/screenshots/bay-area.png)

## Play a day

Drag the bedroom left or right on the main menu or during play. The room camera buttons also rotate the view and **Reset view** returns to the opening angle.

Choose **New Game** to create a character, then **Play now** or **Try essentials**. Try one Study or Code action with Alex in a separate practice session. Your live save stays intact. Projects and Career give guidance when you first open them. The full **Tutorial** remains available from the main and pause menus with all 36 lessons.

| Key | Click or tap | What happens |
| --- | --- | --- |
| 1 | Study, desk or bookshelf | Spend 20 energy to gain 1 programming skill |
| 2 | Code or the computer in the room | Spend 40 energy to gain 3 skill and work on a project |
| 3 | Rest or bed | End the day early and recover energy |
| L | Laptop button | Open activities, plans, projects, career, inbox and journal |
| Esc | Pause during play | Return to the menu |

Your background gives you two or three action blocks a day. Living expenses cost 12 credits each evening. A shortfall costs energy through chores. The last block is marked, and the overnight summary shows recovery, living costs and any support or chores. Freelance for cash, train at university or network to build trust. Preview a one-, three- or seven-day routine under **Plans**. A message, milestone or unmet requirement can interrupt it. Check **Inbox** for decisions.

If you finish 100 days before winning, review the recap and choose **Keep playing** or **Replay**. You can also keep playing after a win.

Open **Career → Your journey** for 14 milestones, route requirements and optional challenges. The Inbox offers contextual invitations with opening dates that vary between new journeys. **Journey history** in the main and pause menus keeps the latest 20 finishes in the browser. Choose **Start a new journey** after winning to get an optional suggestion for a different start.

## Run locally

Use Node.js 22.15.0 with npm (the tested version) and a WebGL 2 browser. From the project root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No service account or environment file is needed. The game uses TypeScript, Three.js, procedural geometry and textures, SVG, and HTML/CSS menus. Vite builds the static site. Tests use the Node test runner and Playwright Core.

## Verify

```sh
npm test
npm run build
node tests/release.mjs
```

The build type-checks the game and writes `dist/`. The release check verifies the default five-file bundle, the full project license and both upstream notices. Run it with the same environment as the build.

For browser checks, install Chrome locally if needed. Start the production preview with

```sh
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort
```

In a second terminal, set `QA_URL` to `http://127.0.0.1:4175/` so all gameplay checks target the preview. In PowerShell, use `$env:QA_URL='http://127.0.0.1:4175/'`. On a POSIX shell, use `export QA_URL=http://127.0.0.1:4175/`. Then run

```sh
npm run playtest
node tests/camera-browser.mjs
node tests/onboarding-browser.mjs
node tests/overnight-browser.mjs
node tests/tutorial-browser.mjs
node --experimental-strip-types tests/career-browser.mjs
node tests/branding.mjs
node tests/feedback-browser.mjs
```

The feedback check starts local servers and intercepts external navigation. Browser checks use fresh profiles and can overwrite generated files in `evidence/` and `test-results/`. Keep both directories private.

## Character and save format

A character’s origin and current residence can differ. Starting resources depend on income.

| Income | Starting credits | Weekly support | Equipment | Daily blocks |
| --- | ---: | ---: | --- | ---: |
| Low | 80 | 25 | Refurbished PC | 2 |
| Middle | 350 | 100 | Laptop | 3 |
| High | 1200 | 300 | Workstation | 3 |

Starting a game and successful moves save automatically to one browser-local slot, `valleybound.v1`. The current format is version 3. Valid older saves are read in memory and upgraded on a successful save. A missing or unreadable slot disables **Continue**. Starting over asks for confirmation if a slot exists.

## Optional feedback

Feedback is disabled without a valid `DESK_FEEDBACK_URL`. For an authorized build, set only an approved public Google Forms responder URL in an untracked `.env.local`, then restart Vite or rebuild. The URL becomes visible to players. Never use an editor link, response sheet, credentials or prefilled data. Opening the form launches an external tab. The game does not attach your save. Keep private information out of responses.

## Status and limitations

- Chrome desktop and touch emulation were used to test this release. The physical-phone retest and checks in other browser engines are pending. Human enjoyment has not been validated.
- Progress stays in one browser profile and origin. Changing host or port changes which save is visible. Clearing site data can erase progress. If storage is unavailable, progress can be limited to the session.
- WebGL 2 is required. If graphics are lost, restore hardware acceleration if needed and reload to resume. Small screens may require scrolling within a decision.
- The default build targets the site root. A project subdirectory needs a matching Vite base path.

## Participate

Report reproducible bugs in **GitHub Issues**. Start suggestions in **GitHub Discussions**. Vinicius Rodrigues reviews pull requests and decides which changes to merge. For vulnerabilities, use [GitHub Private Vulnerability Reporting](SECURITY.md).

Read the [contributor guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [roadmap](ROADMAP.md) and [changelog](CHANGELOG.md).

## License and credits

Copyright (c) 2026 Vinicius Rodrigues. The [MIT License](LICENSE) covers original project materials to the extent Vinicius Rodrigues controls the rights. This includes source code, procedural 3D artwork, textures, the bridge SVG, interface icons, game narrative and dialogue, screenshots, documentation, contribution templates and synthetic test fixtures.

Keep the copyright and permission notices with copies or substantial portions. Static builds include the full license and upstream notices in [NOTICE.txt](public/NOTICE.txt). Desk to Valley brand and trademark rights are reserved separately. MIT grants no trademark license or right to imply endorsement.

Vinicius Rodrigues developed Desk to Valley using Codex and other OpenAI tools. Third-party materials, including any introduced through AI-assisted development, retain their own licenses and attribution requirements. See [third-party notices](THIRD_PARTY_NOTICES.md).

Silicon Valley refers to the geographic region. Copper Skylark Foundry is fictional. Desk to Valley is independent and has no affiliation, partnership, sponsorship or endorsement with Y Combinator, Astra Games or any other organization mentioned.
