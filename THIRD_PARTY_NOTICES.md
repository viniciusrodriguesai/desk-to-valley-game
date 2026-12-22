# Desk to Valley third-party notices

Desk to Valley uses the following dependencies under their own terms. The [project MIT license](LICENSE) covers original project materials to the extent the owner controls the rights. Third-party materials retain their own licenses and attribution requirements, including any introduced through AI-assisted development. See [scope and exclusions](README.md#license-and-credits).

## Distributed browser code

Keep [NOTICE.txt](public/NOTICE.txt) with every static build. It includes the project license as well as the copyright and permission notices and warranty disclaimers for both components below. Their MIT terms permit commercial use, modification and redistribution with those notices included in copies or substantial portions.

| Component | Source | What enters the build |
| --- | --- | --- |
| Three.js 0.180.0 · MIT | [Three.js](https://github.com/mrdoob/three.js/tree/r180) | Core, WebGL renderer and the RoundedBoxGeometry add-on |
| Vite 7.3.8 · MIT core | [Vite](https://github.com/vitejs/vite/tree/v7.3.8) | Module preload polyfill |

Three.js credits Christer Ericson’s *Real-Time Collision Detection* for the triangle closest-point algorithm. Preserve upstream credits when copying source.

Run `node tests/release.mjs` after the default build to compare the shipped terms against the installed licenses. Review new bundled code whenever dependencies change.

## Build and test tools

The [npm lockfile](package-lock.json) identifies every registry package, version, URL and integrity value. The following groups cover all 75 locked packages, including platform alternatives. Only Three.js is a runtime dependency. Vite contributes the helper above. Installed tools and browser binaries are excluded from the source and browser distributions.

| Declared terms | Packages |
| --- | --- |
| MIT | three 0.180.0, vite 7.3.8, @types/three 0.180.0, @types/estree 1.0.11, @types/stats.js 0.17.4, @types/webxr 0.5.24, @tweenjs/tween.js 23.1.3 |
| MIT | esbuild and 26 @esbuild platform packages 0.28.2, rollup and 26 @rollup platform packages 4.71.1 |
| MIT | fdir 6.5.0, fflate 0.8.4, fsevents 2.3.3, meshoptimizer 0.22.0, nanoid 3.3.20, picomatch 4.0.7, postcss 8.5.35, tinyglobby 0.2.17 |
| Apache-2.0 | typescript 5.9.3, playwright-core 1.56.1, @dimforge/rapier3d-compat 0.12.0 |
| BSD-3-Clause | @webgpu/types 0.1.74, source-map-js 1.3.0 |
| ISC | picocolors 1.1.1 |

Package-level identifiers do not cover every embedded component. Before redistributing tools, check their own licenses, bundled dependencies and third-party notices. In particular, review Vite and Rollup license appendices, TypeScript third-party notices and Playwright Core’s NOTICE and ThirdPartyNotices files. Preserve applicable licenses, credits and disclaimers. BSD-3-Clause restricts endorsement. Apache-2.0 also requires marking changed files and retaining applicable notices.

## Visuals and services

The room, character, Bay scene and canvas textures are constructed in the project. The bridge illustration, generated sky and inline SVG controls live in local files. The README images show actual game screens. CSS requests installed system fonts, including Segoe UI where available. No font files, external models, icon packs or audio tracks are bundled.

The [MIT License](LICENSE) covers original artwork, interface icons, the bridge SVG and screenshots to the extent Vinicius Rodrigues controls the rights. Desk to Valley brand and trademark rights are reserved separately. Installed fonts remain under their suppliers’ terms.

Optional feedback opens Google Forms, an external service. Products and organizations are identified for reference only. No affiliation, sponsorship or endorsement is implied.
