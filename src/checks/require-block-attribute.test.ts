import { runLiquidCheck } from '@shopify/theme-check-common/dist/test';
import { describe, expect, it } from 'bun:test';
import { RequireBlockAttribute } from './require-block-attribute.js';

const blockFile = 'blocks/my-block.liquid';

const block = (body: string, schema: string) => `${body}\n{% schema %}\n{ "name": "Block"${schema} }\n{% endschema %}`;

describe('RequireBlockAttribute', () => {
  it('reports a null tag without shopify_attributes', async () => {
    const source = block('<div></div>', ', "tag": null');
    const offenses = await runLiquidCheck(RequireBlockAttribute, source, blockFile);

    expect(offenses).toHaveLength(1);
    expect(source.slice(offenses.at(0)?.start.index, offenses.at(0)?.end.index)).toBe('null');
  });

  it('does not report a null tag with shopify_attributes', async () => {
    const source = block('<div {{ block.shopify_attributes }}></div>', ', "tag": null');
    const offenses = await runLiquidCheck(RequireBlockAttribute, source, blockFile);

    expect(offenses).toHaveLength(0);
  });

  it('reports shopify_attributes when tag is unset', async () => {
    const source = block('<div {{ block.shopify_attributes }}></div>', '');
    const offenses = await runLiquidCheck(RequireBlockAttribute, source, blockFile);

    expect(offenses).toHaveLength(1);
    expect(source.slice(offenses.at(0)?.start.index, offenses.at(0)?.end.index)).toBe('block.shopify_attributes');
  });

  it('reports shopify_attributes when tag is a string', async () => {
    const source = block('<div {{ block.shopify_attributes }}></div>', ', "tag": "section"');
    const offenses = await runLiquidCheck(RequireBlockAttribute, source, blockFile);

    expect(offenses).toHaveLength(1);
  });

  it('does not report a string or unset tag without shopify_attributes', async () => {
    expect(
      await runLiquidCheck(RequireBlockAttribute, block('<div></div>', ', "tag": "section"'), blockFile),
    ).toHaveLength(0);
    expect(await runLiquidCheck(RequireBlockAttribute, block('<div></div>', ''), blockFile)).toHaveLength(0);
  });

  it('does not report when there is no schema', async () => {
    const offenses = await runLiquidCheck(
      RequireBlockAttribute,
      '<div {{ block.shopify_attributes }}></div>',
      blockFile,
    );

    expect(offenses).toHaveLength(0);
  });

  it('ignores non-block files', async () => {
    const source = block('<div></div>', ', "tag": null');
    const offenses = await runLiquidCheck(RequireBlockAttribute, source, 'sections/my-section.liquid');

    expect(offenses).toHaveLength(0);
  });
});
