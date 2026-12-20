# Contributing to Desk to Valley

Vinicius Rodrigues (@viniciusrodriguesai) maintains Desk to Valley. Pull requests require his approval to merge. He decides which proposals enter the [roadmap](ROADMAP.md) and when to release.

## Contribution terms

Unless explicitly agreed otherwise, contributions to MIT-licensed project materials are submitted under the same [MIT License](LICENSE). You retain your copyright and must have authority to submit your work. Identify third-party and AI-assisted inputs, permissions and required credits. Document any separate terms before submission. Desk to Valley brand and trademark rights remain reserved. See [license and credits](README.md#license-and-credits).

## Start small

1. Read the [code of conduct](CODE_OF_CONDUCT.md) and [setup instructions](README.md#run-locally). Use a fresh browser profile and fictional character details.
2. Reproduce a problem on the current build. Search GitHub Issues before reporting a bug. Start suggestions in GitHub Discussions. Only open a feature tracking issue once the maintainer accepts the scope. Follow [SECURITY.md](SECURITY.md) for vulnerabilities.
3. Describe the player’s problem and a way to verify a fix. Discuss scope with the maintainer before starting a feature, changing balance, adding dependencies or changing saves.
4. Once the topic is accepted, make a focused branch from the current default branch in your fork. Keep unrelated formatting and generated files out of the diff.

Good first tasks include checking the setup instructions on another operating system, reproducing keyboard focus problems, checking lesson text on small screens, or adding a regression test with a synthetic save. These are suggestions. Confirm the issue is open for work first.

## Find the right file

| Area | Responsibility |
| --- | --- |
| `src/simulation/` | Turns, events, careers, practice and serializable state |
| `src/main.ts` | Connects the game, renderer and local save slot |
| `src/input/controls.ts` | Keyboard, pointer and menu input gates |
| `src/ui/` and `index.html` | DOM menus, tutorial, status bar and actions |
| `src/render/` and `src/assets/manifest.ts` | Three.js scene, stable object keys and interactions |
| `tests/` | Unit tests, synthetic fixtures, browser and bundle checks |

Keep progression in the simulation. Rendering should reflect that state. Preserve the version 3 reader, older saves and the `valleybound.v1` key. Discuss migrations first. Keep practice isolated from real saves.

## Verify and request review

- For a behavior change, write a test that exposes the problem. Observe the expected failure, make the smallest fix, and rerun the test before refactoring.
- Run `npm test` and `npm run build`. Follow [Verify](README.md#verify) for package and browser checks. For visible changes, check keyboard, pointer, touch, resizing, menu focus and WebGL fallback. Distinguish emulation from a physical device.
- Open one pull request per change. Link the issue, explain the player impact, list checks and gaps, and include sanitized screenshots for visual changes. Describe save compatibility and any new third-party material.
- Supply only work you have authority to contribute under the approved terms. Disclose copied or AI-assisted material, origin, terms, modifications and required credits. Never include private prompts, keys, logs, personal saves, form responses or build output.
- Reviewers reproduce the change and check tests, input handling, save compatibility, accessibility and rights. Address feedback and rerun affected checks. The maintainer makes the final decision. An approved pull request does not authorize a release or deployment.
