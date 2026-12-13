# @addiscorp/cqx-engine

The shared engine behind [cqx.dev](https://cqx.dev) and the deka explorer.

Two sites render the same data and answer the same questions. The moment one
decides a repository opens on its latest release and the other opens on its
latest commit, they are different products that happen to share a name. This
package is where that decision lives, once.

```sh
npm install @addiscorp/cqx-engine
```

```ts
import { policy, band } from '@addiscorp/cqx-engine/engine';
import type { Dataset, Finding } from '@addiscorp/cqx-engine/engine';

policy.opensAt;      // 'release' — a tag is a thing its authors chose
policy.readers;      // 4 — eight is not worth four more threads
policy.lanes;        // 12 — saturates an HTTP/2 connection to the CDN
band(74);            // 'warn'
```

## What is in it

**`@addiscorp/cqx-engine/engine`** — everything the explorer knows that has nothing to do
with how it is drawn: the wasm glue, the worker pool, the GitHub fetching, the
store, the addressing, the search, and the shapes cqx emits (`Dataset`,
`Score`, `Rule`, `Finding`, `Package`, `FileNode`, `TypeDecl`, …). `policy`
holds every default the explorer has an opinion about, each documented with
the reason it is that number rather than another.

**`@addiscorp/cqx-engine/ui`** — the explorer itself, as React components. Structure lives
here because it is the product: two deployments that disagree about where the
menu is, or how a rule card reads, are two tools. Hosts supply shared theme and
chrome from `@addiscorp/kit` (e.g., passing `<ThemeToggle />` into `Header`,
`Report`, or `Profile` via `themeControl` / `endSlot`).

**`@addiscorp/cqx-engine/gh`** — a runtime-agnostic GitHub proxy: a function from a Request
to a Response, so a Cloudflare Worker and a Next route handler are each four
lines around it.

**`@addiscorp/cqx-engine/workers/*`** — the analyse and read worker bodies.

## What a host supplies

The host owns its palette, local fonts, theme boot/toggle (`@addiscorp/kit/theme`
and `@addiscorp/kit/theme/server`), report layout variables (`--head`, `--rail`,
`--report`), motion rules, and tells Tailwind to scan this package:

```css
@source "../node_modules/@addiscorp/cqx-engine/dist";
```

Hosts may also supply six optional syntax colours read by the code viewer:

```css
--color-code-comment  --color-code-keyword  --color-code-string
--color-code-number   --color-code-type     --color-code-function
```

## Showing code

`RuleCard` reads a finding's file back out of the repository, at the commit
that was scored, and marks the span the rule pointed at. The highlighter is
highlight.js with the Rust grammar alone, chosen by measurement against
shiki, CodeMirror 6 and Monaco: it was correct on every construct tried and
costs 9.3 KB, where Monaco costs 470 KB and splits `'\''` at the escape.
Both editors draw only the rows on screen, which is also why the browser's own
find cannot see a line they have not drawn — and a report is a document.

## Licence

MIT
