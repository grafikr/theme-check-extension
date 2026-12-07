import type {
  Context,
  JSONNode,
  LiquidCheckDefinition,
  Preset,
  Setting,
  SourceCodeType as SourceCodeTypes,
} from '@shopify/theme-check-common';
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

type CheckContext = Context<SourceCodeTypes.LiquidHtml>;
type Path = (string | number)[];
type PresetBlocks = Preset.PresetBlockHash | Preset.PresetBlockForArray[] | undefined;

const isEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;

  return aKeys.every((key) => isEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
};

const findProperty = (ast: JSONNode, settingsPath: Path, id: string): JSONNode | undefined => {
  const settingsNode = nodeAtPath(ast, settingsPath);
  if (settingsNode?.type !== 'Object') return undefined;
  return settingsNode.children.find((property) => property.key.value === id);
};

const reportRedundantSettings = (
  context: CheckContext,
  offset: number,
  ast: JSONNode,
  settingsPath: Path,
  values: Setting.Values | undefined,
  definitions: Setting.Any[] | undefined,
): void => {
  if (!values || typeof values !== 'object' || !definitions) return;

  for (const [id, value] of Object.entries(values)) {
    const definition = definitions.find((setting) => 'id' in setting && setting.id === id);
    if (!definition || !('default' in definition) || definition.default === undefined) continue;
    if (!isEqual(value, definition.default)) continue;

    const propertyNode = findProperty(ast, settingsPath, id);
    if (!propertyNode) continue;

    context.report({
      message: `Setting '${id}' is set to its default value (${JSON.stringify(value)}) and can be omitted from the preset.`,
      startIndex: offset + getLocStart(propertyNode),
      endIndex: offset + getLocEnd(propertyNode),
    });
  }
};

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
        const ownSettings = validSchema.settings ?? [];

        // Local (section) blocks are defined inline with a `name`. When present, top-level preset
        // blocks refer to them rather than to theme blocks in `blocks/*.liquid`.
        const localBlocks = (validSchema.blocks ?? []).filter(
          (block): block is typeof block & { name: string; settings?: Setting.Any[] } => 'name' in block,
        );

        const resolveBlockSettings = async (type: string, depth: number): Promise<Setting.Any[] | undefined> => {
          if (depth === 0 && localBlocks.length > 0) {
            return localBlocks.find((block) => block.type === type)?.settings;
          }

          const blockSchema = await context.getBlockSchema?.(type);
          const validBlockSchema = blockSchema?.validSchema;
          if (!validBlockSchema || validBlockSchema instanceof Error) return undefined;
          return validBlockSchema.settings;
        };

        const visitBlocks = async (blocks: PresetBlocks, path: Path, depth: number): Promise<void> => {
          if (!blocks) return;

          const entries: [string | number, Preset.Block][] = Array.isArray(blocks)
            ? blocks.map((block, index) => [index, block])
            : Object.entries(blocks);

          await Promise.all(
            entries.map(async ([key, block]) => {
              if (!block || typeof block !== 'object') return;
              const blockPath = [...path, key];

              if (block.settings && typeof block.type === 'string') {
                const settings = await resolveBlockSettings(block.type, depth);
                reportRedundantSettings(context, offset, ast, [...blockPath, 'settings'], block.settings, settings);
              }

              await visitBlocks(block.blocks, [...blockPath, 'blocks'], depth + 1);
            }),
          );
        };

        await Promise.all(
          (validSchema.presets ?? []).map(async (preset, index) => {
            reportRedundantSettings(context, offset, ast, ['presets', index, 'settings'], preset.settings, ownSettings);

            if ('blocks' in preset) {
              await visitBlocks(preset.blocks, ['presets', index, 'blocks'], 0);
            }
          }),
        );
      },
    };
  },
};
