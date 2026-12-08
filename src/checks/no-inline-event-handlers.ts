import type { LiquidCheckDefinition, LiquidHtmlNode } from '@shopify/theme-check-common';
import { Severity, SourceCodeType } from '@shopify/theme-check-common';

const EVENT_HANDLER_NAME = /^on[a-z]+$/i;

export const NoInlineEventHandlers: LiquidCheckDefinition = {
  meta: {
    code: 'NoInlineEventHandlers',
    name: 'No Inline Event Handlers',
    docs: {
      description:
        'Disallow inline event handler attributes (e.g. onclick). They conflict with CSP and with keeping behavior in components.',
      recommended: true,
    },
    type: SourceCodeType.LiquidHtml,
    severity: Severity.WARNING,
    schema: {},
  },

  create(context) {
    const visit = ({ name }: { name: LiquidHtmlNode[] }) => {
      const nameNode = name.at(0);
      if (name.length !== 1 || nameNode?.type !== 'TextNode' || !EVENT_HANDLER_NAME.test(nameNode.value)) {
        return;
      }

      context.report({
        message: `Avoid inline event handler '${nameNode.value}'. Attach the listener in a component instead.`,
        startIndex: nameNode.position.start,
        endIndex: nameNode.position.end,
      });
    };

    return {
      AttrDoubleQuoted: async (node) => visit(node),
      AttrSingleQuoted: async (node) => visit(node),
      AttrUnquoted: async (node) => visit(node),
      AttrEmpty: async (node) => visit(node),
    };
  },
};
