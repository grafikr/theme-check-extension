# @grafikr/theme-check-extension

Opinionated Shopify theme linting checks built on top of [`@shopify/theme-check-common`](https://github.com/Shopify/theme-tools).

## Installation

```bash
pnpm i @grafikr/theme-check-extension -D
```

## Usage

Add the extension to your `.theme-check.yml` configuration:

```yaml
extends:
  - 'theme-check:recommended'
  - '@grafikr/theme-check-extension/recommended.yml'
```

For more configuration options, see the [Theme Check configuration docs](https://shopify.dev/docs/storefronts/themes/tools/theme-check/configuration).

## Checks

| Check                    | Description                                             | Applies to                 | Default severity | Enabled by default |
| ------------------------ | ------------------------------------------------------- | -------------------------- | ---------------- | ------------------ |
| `DeprecateSectionBlocks` | Warns against using section blocks                      | Section files              | `warning`        | Yes                |
| `FileNamingConvention`   | Enforces file name conventions (default kebab-case)     | Snippets, blocks, sections | `warning`        | Yes                |
| `MaxLines`               | Enforces a maximum number of lines per file             | Liquid files               | `warning`        | Yes                |
| `MaxSchemaSettings`      | Enforces a maximum number of settings in a schema block | Section and block files    | `warning`        | Yes                |
| `NoInlineEventHandlers`  | Disallows inline event handler attributes (`onclick`)   | Liquid files               | `warning`        | Yes                |
| `NoInlineStyle`          | Disallows inline styles with static CSS declarations    | Liquid files               | `warning`        | Yes                |

### `FileNamingConvention`

Set `format` to one of `kebab-case` (default), `snake_case`, `camelCase` or `PascalCase`. Snippets and blocks may be prefixed with `_` to mark them as private.

```yaml
FileNamingConvention:
  enabled: true
  format: snake_case
```

To use a naming rule that isn't covered by `format`, set a regular expression per directory with `snippets`, `blocks` or `sections`. A directory with a regular expression ignores `format`.

```yaml
FileNamingConvention:
  enabled: true
  snippets: '^ui-[a-z0-9-]+$'
```
