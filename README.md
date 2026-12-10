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

| Check                     | Description                                                   | Applies to                 | Default severity | Enabled by default |
| ------------------------- | ------------------------------------------------------------- | -------------------------- | ---------------- | ------------------ |
| `DeprecateSectionBlocks`  | Warns against using section blocks                            | Section files              | `warning`        | Yes                |
| `FileNamingConvention`    | Enforces file name conventions (default kebab-case)           | Snippets, blocks, sections | `warning`        | Yes                |
| `MaxLines`                | Enforces a maximum number of lines per file                   | Liquid files               | `warning`        | Yes                |
| `MaxSchemaSettings`       | Enforces a maximum number of settings in a schema block       | Section and block files    | `warning`        | Yes                |
| `NoInlineEventHandlers`   | Disallows inline event handler attributes (`onclick`)         | Liquid files               | `warning`        | Yes                |
| `NoInlineStyle`           | Disallows inline styles with static CSS declarations          | Liquid files               | `warning`        | Yes                |
| `NoUnusedSchemaSetting`   | Reports schema settings never read in the file                | Section and block files    | `warning`        | Yes                |
| `RedundantPresetSettings` | Warns when a preset sets a setting to its default value       | Section and block files    | `warning`        | Yes                |
| `RequireBlockAttribute`   | Requires `block.shopify_attributes` only when `tag` is `null` | Block files                | `warning`        | Yes                |
| `RequireLiquidDoc`        | Requires a `{% doc %}` block                                  | Snippet and block files    | `warning`        | Yes                |
| `RequireSettingDefault`   | Requires a default value on configured setting types          | Section and block files    | `warning`        | Yes                |
