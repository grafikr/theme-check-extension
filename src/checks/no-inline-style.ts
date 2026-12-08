import type { LiquidCheckDefinition, LiquidHtmlNode } from '@shopify/theme-check-common';
import { Severity, SourceCodeType } from '@shopify/theme-check-common';

const LIQUID = '\u0000';

type Attr = { name: LiquidHtmlNode[]; value: LiquidHtmlNode[]; position: { start: number; end: number } };

const flatten = (nodes: LiquidHtmlNode[]): string =>
  nodes
    .map((node) =>
      node.type === 'TextNode'
        ? node.value
        : LIQUID + flatten('children' in node ? (node.children ?? []) : []) + LIQUID,
    )
    .join('');

const hasStaticDeclaration = (value: string) =>
  value.split(/[;\u0000]/).some((declaration) => {
    const colon = declaration.indexOf(':');
    const property = declaration.slice(0, colon).trim();

    return colon !== -1 && property !== '' && !property.startsWith('--');
  });

export const NoInlineStyle: LiquidCheckDefinition = {
  meta: {
    code: 'NoInlineStyle',
    name: 'No Inline Style',
    docs: {
      description:
        'Disallow inline style attributes with static CSS declarations. Style attributes that only set CSS custom properties are allowed.',
      recommended: true,
    },
    type: SourceCodeType.LiquidHtml,
    severity: Severity.WARNING,
    schema: {},
  },

  create(context) {
    const visit = ({ name, value, position }: Attr) => {
      const nameNode = name.at(0);
      const isStyle = name.length === 1 && nameNode?.type === 'TextNode' && nameNode.value.toLowerCase() === 'style';
      if (!isStyle || !hasStaticDeclaration(flatten(value))) {
        return;
      }

      context.report({
        message:
          'Avoid inline styles with static CSS declarations. Use a CSS class, or a CSS custom property (e.g. style="--name: value").',
        startIndex: position.start,
        endIndex: position.end,
      });
    };

    return {
      AttrDoubleQuoted: async (node) => visit(node),
      AttrSingleQuoted: async (node) => visit(node),
      AttrUnquoted: async (node) => visit(node),
    };
  },
};
