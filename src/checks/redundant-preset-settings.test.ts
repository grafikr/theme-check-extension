import { check } from '@shopify/theme-check-common/dist/test';
import { describe, expect, it } from 'bun:test';
import { RedundantPresetSettings } from './redundant-preset-settings.js';

const sectionFile = 'sections/my-section.liquid';
const blockFile = 'blocks/my-block.liquid';

const config = { RedundantPresetSettings: { enabled: true } };

function liquid(schema: object): string {
  return ['<div></div>', '{% schema %}', JSON.stringify(schema, null, 2), '{% endschema %}'].join('\n');
}

const settings = [
  { type: 'text', id: 'heading', label: 'Heading', default: 'Hello' },
  { type: 'range', id: 'columns', label: 'Columns', min: 1, max: 4, step: 1, default: 3 },
  { type: 'checkbox', id: 'show_border', label: 'Show border', default: false },
  { type: 'color', id: 'color', label: 'Color' },
];

async function run(files: Record<string, string>) {
  return check(files, [RedundantPresetSettings], {}, config);
}

describe('RedundantPresetSettings', () => {
  it('reports preset settings equal to their default', async () => {
    const offenses = await run({
      [sectionFile]: liquid({
        name: 'My section',
        settings,
        presets: [{ name: 'Default', settings: { heading: 'Hello', columns: 3, show_border: false } }],
      }),
    });

    expect(offenses.map((o) => o.message)).toEqual([
      `Setting 'heading' is set to its default value ("Hello") and can be omitted from the preset.`,
      `Setting 'columns' is set to its default value (3) and can be omitted from the preset.`,
      `Setting 'show_border' is set to its default value (false) and can be omitted from the preset.`,
    ]);
  });

  it('highlights the whole property', async () => {
    const source = liquid({
      name: 'My section',
      settings,
      presets: [{ name: 'Default', settings: { heading: 'Hello' } }],
    });
    const offenses = await run({ [sectionFile]: source });

    expect(offenses).toHaveLength(1);
    const { start, end } = offenses.at(0)!;
    expect(source.slice(start.index, end.index)).toBe('"heading": "Hello"');
  });

  it('does not report values that differ from the default', async () => {
    const offenses = await run({
      [sectionFile]: liquid({
        name: 'My section',
        settings,
        presets: [{ name: 'Default', settings: { heading: 'Hi', columns: '3', show_border: true } }],
      }),
    });
    expect(offenses).toHaveLength(0);
  });

  it('does not report settings without a default', async () => {
    const offenses = await run({
      [sectionFile]: liquid({
        name: 'My section',
        settings,
        presets: [{ name: 'Default', settings: { color: '#000000' } }],
      }),
    });
    expect(offenses).toHaveLength(0);
  });

  it('reports on block file presets', async () => {
    const offenses = await run({
      [blockFile]: liquid({
        name: 'My block',
        settings,
        presets: [{ name: 'Default', settings: { columns: 3 } }],
      }),
    });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)!.message).toContain(`'columns'`);
  });

  it('reports nested theme block settings equal to the block default (array and hash form)', async () => {
    const offenses = await run({
      'blocks/text.liquid': liquid({
        name: 'Text',
        settings: [{ type: 'text', id: 'text', label: 'Text', default: 'Lorem' }],
      }),
      'blocks/group.liquid': liquid({
        name: 'Group',
        blocks: [{ type: '@theme' }],
        settings: [{ type: 'select', id: 'direction', label: 'Direction', options: [], default: 'row' }],
      }),
      [sectionFile]: liquid({
        name: 'My section',
        blocks: [{ type: '@theme' }],
        presets: [
          {
            name: 'Array',
            blocks: [
              {
                type: 'group',
                settings: { direction: 'row' },
                blocks: [{ type: 'text', settings: { text: 'Lorem' } }],
              },
            ],
          },
          {
            name: 'Hash',
            blocks: {
              group: {
                type: 'group',
                settings: { direction: 'column' },
                blocks: { text: { type: 'text', settings: { text: 'Lorem' } } },
              },
            },
          },
        ],
      }),
    });

    expect(offenses.filter((o) => o.uri.endsWith(sectionFile)).map((o) => o.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining(`'direction'`),
        expect.stringContaining(`'text'`),
        expect.stringContaining(`'text'`),
      ]),
    );
    expect(offenses.filter((o) => o.uri.endsWith(sectionFile))).toHaveLength(3);
  });

  it('resolves top-level preset blocks against local section blocks', async () => {
    const offenses = await run({
      [sectionFile]: liquid({
        name: 'My section',
        blocks: [
          {
            type: 'slide',
            name: 'Slide',
            settings: [{ type: 'text', id: 'title', label: 'Title', default: 'Slide' }],
          },
        ],
        presets: [{ name: 'Default', blocks: [{ type: 'slide', settings: { title: 'Slide' } }] }],
      }),
    });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)!.message).toContain(`'title'`);
  });

  it('compares object and array values deeply', async () => {
    const offenses = await run({
      [sectionFile]: liquid({
        name: 'My section',
        settings: [
          { type: 'collection_list', id: 'list', label: 'List', default: ['a', 'b'] },
          { type: 'collection_list', id: 'other', label: 'Other', default: ['a', 'b'] },
        ],
        presets: [{ name: 'Default', settings: { list: ['a', 'b'], other: ['b', 'a'] } }],
      }),
    });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)!.message).toContain(`'list'`);
  });

  it('does not report on non-section/block files', async () => {
    const offenses = await run({
      'snippets/my-snippet.liquid': liquid({
        name: 'Snippet',
        settings,
        presets: [{ name: 'Default', settings: { heading: 'Hello' } }],
      }),
    });
    expect(offenses).toHaveLength(0);
  });
});
