import type { LiquidCheckDefinition } from '@shopify/theme-check-common';
import {
  getLocEnd,
  getLocStart,
  getSchema,
  isBlock,
  nodeAtPath,
  Severity,
  SourceCodeType,
} from '@shopify/theme-check-common';

export const RequireBlockAttribute: LiquidCheckDefinition = {
  meta: {
    code: 'RequireBlockAttribute',
    name: 'Require Block Attribute',
    docs: {
      description: 'Requires `block.shopify_attributes` only when the schema `tag` is `null`.',
      recommended: true,
    },
    type: SourceCodeType.LiquidHtml,
    severity: Severity.WARNING,
    schema: {},
  },

  create(context) {
    if (!isBlock(context.file.uri)) {
      return {};
    }

    const usages: { start: number; end: number }[] = [];

    return {
      async VariableLookup(node) {
        if (node.name !== 'block' || node.lookups.at(0)?.type !== 'String') {
          return;
        }

        if ((node.lookups.at(0) as { value: string }).value !== 'shopify_attributes') {
          return;
        }

        usages.push({ start: node.position.start, end: node.position.end });
      },

      async onCodePathEnd() {
        const schema = await getSchema(context);
        const validSchema = schema?.validSchema;
        if (!schema || schema.ast instanceof Error || !validSchema || validSchema instanceof Error) {
          return;
        }

        const { ast, offset } = schema;

        if (validSchema.tag === null) {
          if (usages.length > 0) {
            return;
          }

          const tagNode = nodeAtPath(ast, ['tag']);
          if (!tagNode) {
            return;
          }

          context.report({
            message: 'Blocks with `"tag": null` must render `{{ block.shopify_attributes }}` on their root element.',
            startIndex: offset + getLocStart(tagNode),
            endIndex: offset + getLocEnd(tagNode),
          });

          return;
        }

        for (const { start, end } of usages) {
          context.report({
            message:
              'Remove `block.shopify_attributes`: Shopify already adds it to the wrapper tag unless the schema `tag` is `null`.',
            startIndex: start,
            endIndex: end,
          });
        }
      },
    };
  },
};
