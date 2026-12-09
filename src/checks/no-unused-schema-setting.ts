import type { LiquidCheckDefinition } from '@shopify/theme-check-common';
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

export const NoUnusedSchemaSetting: LiquidCheckDefinition = {
  meta: {
    code: 'NoUnusedSchemaSetting',
    name: 'No Unused Schema Setting',
    docs: {
      description: 'Reports schema settings that are never read in the Liquid of the same file.',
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

    const usedIds = new Set<string>();
    let hasDynamicAccess = false;

    return {
      async VariableLookup({ name, lookups }) {
        const first = lookups.at(0);
        const second = lookups.at(1);

        if (name === 'settings') {
          if (first?.type === 'String') {
            usedIds.add(first.value);
          }

          return;
        }

        if ((name !== 'section' && name !== 'block') || first?.type !== 'String' || first.value !== 'settings') {
          return;
        }

        if (second?.type === 'String') {
          usedIds.add(second.value);
        } else {
          hasDynamicAccess = true;
        }
      },

      async onCodePathEnd() {
        if (hasDynamicAccess) {
          return;
        }

        const schema = await getSchema(context);
        const validSchema = schema?.validSchema;
        if (!schema || schema.ast instanceof Error || !validSchema || validSchema instanceof Error) {
          return;
        }

        const { ast, offset } = schema;
        validSchema.settings?.forEach((setting, index) => {
          if (!setting.id || usedIds.has(setting.id)) {
            return;
          }

          const idNode = nodeAtPath(ast, ['settings', index, 'id']);
          if (!idNode) {
            return;
          }

          context.report({
            message: `The setting '${setting.id}' is declared in the schema but never used.`,
            startIndex: offset + getLocStart(idNode),
            endIndex: offset + getLocEnd(idNode),
          });
        });
      },
    };
  },
};
