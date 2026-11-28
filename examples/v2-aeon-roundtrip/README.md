# &ND v2 → native AEON/AES → &ND v2

This runnable example lowers &ND into ordinary AEON nodes, native string children,
and native attribute values. It compiles the result into an AES-backed SANSA
namespace, queries it, and reconstructs canonical &ND. The round-trip contract is
**semantic equivalence**.

Inspect the three stages:

- [input.and](./input.and): authored v2 input with a card, todo list, blockquote,
  rich content, links, typed date, image, footnote, table, code, and extension fallback.
- [document.aeon](./document.aeon): the semantic document, with directly nested content.
- [roundtrip.and](./roundtrip.and): canonical &ND recovered from that document.

## Run

Use Node.js 22.14 or newer. The semantic runtime used by CI is AEON
[`e5f3fe6`](https://github.com/AltoPelago/aeon/commit/e5f3fe6c0d03f45faaeb4681a8ac7c3279621fc0)
with its lockfile-selected SANSA
[`eb31cd0`](https://github.com/AltoPelago/sansa/commit/eb31cd0d7b9d926663896de7530706ed71229ac5).
Build that revision from its TypeScript workspace:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm --filter '@altopelago/aeon-sdk...' build
```

From the `and-core` repository root, set `AND_AEON_TYPESCRIPT_ROOT` to the built
AEON `implementations/typescript` directory if AEON is outside the sibling
`../aeon` checkout. Then run:

```sh
npm run example:aeon-roundtrip
npm run check:example-aeon-roundtrip
```

The runner prints AEON, recovered &ND, a semantic round-trip result, and the SANSA
queries with match counts. To regenerate the checked-in outputs:

```sh
npm run example:aeon-roundtrip -- --write
```

The example loads the lexer, parser and SDK from the selected candidate.
SANSA evaluation and metadata access use the shared instance installed by that
SDK. The browser highlighter installs its lexer separately with
`npm ci --prefix examples/v2-aeon-roundtrip`. The core &ND package remains dependency-free.

## Semantic representation

```aeon
and_version = "v2"

<document@{vocabulary="and-document-semantic-example-2"}(
  <heading@{level=1}("Hello")>,
  <paragraph("Read ", <strong("the docs")>, " first.")>,
  <todo_list(
    <todo_item@{state=|unchecked|}(<paragraph("Review this.")>)>
  )>,
  <paragraph("Published ", <typed_value@{value:date = 2026-08-20}>)>
)>
```

Plain text uses native string children, with no `text` nodes or `value` attributes.
Formatting and other inline roles remain nodes in the ordered content sequence.
Checklist states are native symbols: `|unchecked|`, `|checked|`, `|in_progress|`,
and `|cancelled|`. Parser-derived `_tag` suffixes are removed (`anchor`, `image`,
`underline`, `highlight`, etc.). Childless nodes omit empty parentheses.

The document root carries its semantic vocabulary identifier. `and_version`
separately selects the &ND syntax version; it does not change the vocabulary.
Properties use native values and inferred types. Inline values keep their native
annotation and scalar. Titles, captions, table rows, and fallbacks retain distinct
roles; opaque code and extension payloads remain attributes.

`bridge.mjs` exposes `toAeon(source)`, `fromAeon(source, runtime)`, and idempotent
`normalizeAeon(source, runtime)`. Normalization follows &ND canonical rules while
retaining significant spaces, explicit line breaks, formatting boundaries,
reference relationships, native scalar semantics, and opaque code/extension text.

## Query with SANSA

The root is `$.document`, its vocabulary identifier is
`$.document.@.vocabulary`, and its first child is `$.document[0]`. Use
`&tag("…")` to filter intrinsic node tags. Structural `StringLiteral`
traversal stays outside attributes.

```text
from $.document.**%StringLiteral select .

from $.document.**&tag("todo_item")
where .@.state == |unchecked|
select .

from $.document.**&tag("heading")
where .@.level == 2
select { level = .@.level }
```

[queries.mjs](./queries.mjs) also queries links, footnotes, extensions, native values,
and fallback fragments. Tests compare query results from equivalent hand-authored
AEON and &ND-derived documents, including native prose and all four task symbols.
They also verify direct child addresses, mixed string/node ordering, and
adjacent-string normalization. Raw AES
segmentation remains observable; normalize first for segmentation-independent
prose query results.

See [SEMANTIC-PROFILE.md](./SEMANTIC-PROFILE.md) for vocabulary/versioning decisions,
normalization boundaries, identity rules, and implementation limits. This is an
frozen candidate profile, not a published Aeonite standard. It uses the existing &ND
inline scalar subset and adds no document-specific SANSA query language.


The [machine-readable vocabulary](./vocabulary.json) pins the accepted nodes,
attributes and containment; incompatible changes require a new vocabulary ID.
The [query cookbook](./QUERIES.md) contains all 19 playground presets.
Both result views use the stable `and-query-results-v1` list envelope.
The renderer uses the candidate SANSA build's public query metadata API.
