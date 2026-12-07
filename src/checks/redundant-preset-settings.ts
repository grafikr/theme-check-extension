import type { LiquidCheckDefinition, Preset, Setting } from '@shopify/theme-check-common';
import {
  getLocEnd,
  getLocStart,
  getSchema,
  isBlock,
  isSection,
  nodeAtPath,
  Severity,
  SourceCodeType,
} from '@shopify/theme-check-common';

type PresetNode = { settings?: Setting.Values; blocks?: Record<string, Preset.Block> | Preset.Block[] };

const isEqual = (a: any, b: any): boolean =>
  a === b ||
  (typeof a === 'object' &&
    typeof b === 'object' &&
    a !== null &&
    b !== null &&
    Array.isArray(a) === Array.isArray(b) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((key) => isEqual(a[key], b[key])));

export const RedundantPresetSettings: LiquidCheckDefinition = {
  meta: {
    code: 'RedundantPresetSettings',
    name: 'Redundant Preset Settings',
    docs: {
      description:
        'Reports preset settings that are set to the same value as the setting default. They can be omitted from the preset.',
      recommended: true,
    },
    type: SourceCodeType.LiquidHtml,
    severity: Severity.WARNING,
    schema: {},
  },

  create(context) {
    if (!isSection(context.file.uri) && !isBlock(context.file.uri)) {
      return {};
    }

    return {
      async LiquidRawTag(node) {
        if (node.name !== 'schema' || node.body.kind !== 'json') {
          return;
        }

        const { ast, validSchema } = (await getSchema(context)) ?? {};
        if (!ast || ast instanceof Error || !validSchema || validSchema instanceof Error) {
          return;
        }

        const offset = node.blockStartPosition.end;

        // Local (section) blocks are defined inline with a `name`. When present, top-level preset
        // blocks refer to them rather than to theme blocks in `blocks/*.liquid`.
        const localBlocks = (validSchema.blocks ?? []).filter((block) => 'name' in block) as {
          type: string;
          settings?: Setting.Any[];
        }[];

        const resolveBlockSettings = async (type: string, depth: number) => {
          if (depth === 0 && localBlocks.length > 0) {
            return localBlocks.find((block) => block.type === type)?.settings;
          }

          const blockSchema = (await context.getBlockSchema?.(type))?.validSchema;
          return blockSchema instanceof Error ? undefined : blockSchema?.settings;
        };

        const visit = async (
          item: PresetNode,
          path: (string | number)[],
          definitions: Setting.Any[] | undefined,
          depth: number,
        ): Promise<void> => {
          const settingsNode = nodeAtPath(ast, [...path, 'settings']);

          for (const [id, value] of Object.entries(item.settings ?? {})) {
            const definition = definitions?.find((setting) => 'id' in setting && setting.id === id);
            if (!definition || !('default' in definition) || !isEqual(value, definition.default)) continue;

            const propertyNode =
              settingsNode?.type === 'Object' && settingsNode.children.find((property) => property.key.value === id);
            if (!propertyNode) continue;

            context.report({
              message: `Setting '${id}' is set to its default value (${JSON.stringify(value)}) and can be omitted from the preset.`,
              startIndex: offset + getLocStart(propertyNode),
              endIndex: offset + getLocEnd(propertyNode),
            });
          }

          await Promise.all(
            Object.entries(item.blocks ?? {}).map(async ([key, block]) =>
              visit(block, [...path, 'blocks', key], await resolveBlockSettings(block.type, depth), depth + 1),
            ),
          );
        };

        await Promise.all(
          (validSchema.presets ?? []).map((preset, index) =>
            visit(preset as PresetNode, ['presets', index], validSchema.settings, 0),
          ),
        );
      },
    };
  },
};
