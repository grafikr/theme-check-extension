import type { LiquidCheckDefinition } from '@shopify/theme-check-common';
import { isBlock, isSection, isSnippet, SchemaProp, Severity, SourceCodeType } from '@shopify/theme-check-common';

const FORMATS: Record<string, string> = {
  'kebab-case': '[a-z0-9]+(-[a-z0-9]+)*',
  snake_case: '[a-z0-9]+(_[a-z0-9]+)*',
  camelCase: '[a-z][a-z0-9]*([A-Z][a-z0-9]*)*',
  PascalCase: '([A-Z][a-z0-9]*)+',
};

const schema = {
  format: SchemaProp.string('kebab-case'),
  snippets: SchemaProp.string().optional(),
  blocks: SchemaProp.string().optional(),
  sections: SchemaProp.string().optional(),
};

type Directory = 'snippets' | 'blocks' | 'sections';

const getDirectory = (uri: string): Directory | undefined => {
  if (isSnippet(uri)) {
    return 'snippets';
  }
  if (isBlock(uri)) {
    return 'blocks';
  }
  if (isSection(uri)) {
    return 'sections';
  }
};

const getBasename = (uri: string) => decodeURIComponent(uri.split('/').pop() ?? '').replace(/\.liquid$/, '');

// Snippets and blocks may be prefixed with an underscore to mark them as private.
const getFormatPattern = (format: string, directory: Directory) => {
  if (!Object.hasOwn(FORMATS, format)) {
    return;
  }

  const pattern = FORMATS[format];

  return directory === 'sections' ? `^${pattern}$` : `^_?${pattern}$`;
};

export const FileNamingConvention: LiquidCheckDefinition<typeof schema> = {
  meta: {
    code: 'FileNamingConvention',
    name: 'File Naming Convention',
    docs: {
      description: 'Enforce file name conventions for snippets, blocks and sections.',
      recommended: true,
    },
    type: SourceCodeType.LiquidHtml,
    severity: Severity.WARNING,
    schema,
  },

  create(context) {
    const directory = getDirectory(context.file.uri);
    if (!directory) {
      return {};
    }

    const { format } = context.settings;
    // An empty pattern counts as unset, so the directory falls back to `format`.
    const customPattern = context.settings[directory] || undefined;
    const basename = getBasename(context.file.uri);

    return {
      async onCodePathStart() {
        const pattern = customPattern ?? getFormatPattern(format, directory);
        if (!pattern) {
          context.report({
            message: `Unknown format "${format}" for FileNamingConvention. Use one of: ${Object.keys(FORMATS).join(', ')}`,
            startIndex: 0,
            endIndex: 1,
          });

          return;
        }

        let regex: RegExp;
        try {
          regex = new RegExp(pattern);
        } catch {
          context.report({
            message: `Invalid regular expression for the "${directory}" setting of FileNamingConvention: ${pattern}`,
            startIndex: 0,
            endIndex: 1,
          });

          return;
        }

        if (regex.test(basename)) {
          return;
        }

        const expected = customPattern ? `pattern ${customPattern}` : `format ${format}`;
        context.report({
          message: `File name "${basename}" in ${directory}/ does not match the expected ${expected}`,
          startIndex: 0,
          endIndex: 1,
        });
      },
    };
  },
};
