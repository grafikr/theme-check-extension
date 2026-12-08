import { check } from '@shopify/theme-check-common/dist/test';
import { describe, expect, it } from 'bun:test';
import { FileNamingConvention } from './file-naming-convention.js';

const run = (path: string, settings: Record<string, unknown> = {}) =>
  check(
    { [path]: '<div></div>' },
    [FileNamingConvention],
    {},
    { FileNamingConvention: { enabled: true, ...settings } },
  );

describe('FileNamingConvention', () => {
  it.each([
    'snippets/product-card.liquid',
    'snippets/_internal-helper.liquid',
    'snippets/icon2.liquid',
    'blocks/hero-banner.liquid',
    'blocks/_private-block.liquid',
    'sections/main-product.liquid',
  ])('passes %s', async (path) => {
    expect(await run(path)).toHaveLength(0);
  });

  it.each([
    'snippets/ProductCard.liquid',
    'snippets/product_card.liquid',
    'snippets/__double.liquid',
    'snippets/trailing-.liquid',
    'blocks/Hero.liquid',
    'blocks/hero--banner.liquid',
    'sections/MainProduct.liquid',
    'sections/_private.liquid',
  ])('reports %s', async (path) => {
    const offenses = await run(path);
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toMatch(/expected format kebab-case/);
    expect(offenses.at(0)?.start.index).toBe(0);
  });

  it('only checks the basename, never parent directories', async () => {
    expect(await run('sections/my-section.liquid')).toHaveLength(0);
    expect(await run('sections/Nested/BadName.liquid')).toHaveLength(0);
  });

  it('ignores other directories', async () => {
    expect(await run('layout/Theme_Layout.liquid')).toHaveLength(0);
    expect(await run('templates/Weird_Name.liquid')).toHaveLength(0);
  });

  it.each([
    ['snake_case', 'snippets/product_card.liquid'],
    ['snake_case', 'blocks/_private_block.liquid'],
    ['snake_case', 'sections/main_product.liquid'],
    ['camelCase', 'snippets/productCard.liquid'],
    ['camelCase', 'snippets/_icon2.liquid'],
    ['camelCase', 'sections/mainProduct.liquid'],
    ['PascalCase', 'snippets/ProductCard.liquid'],
    ['PascalCase', 'blocks/_HeroBanner.liquid'],
    ['PascalCase', 'sections/MainProduct.liquid'],
  ])('passes %s for %s', async (format, path) => {
    expect(await run(path, { format })).toHaveLength(0);
  });

  it.each([
    ['snake_case', 'snippets/product-card.liquid'],
    ['snake_case', 'snippets/product__card.liquid'],
    ['snake_case', 'sections/_main_product.liquid'],
    ['camelCase', 'snippets/ProductCard.liquid'],
    ['camelCase', 'snippets/product-card.liquid'],
    ['PascalCase', 'snippets/productCard.liquid'],
    ['PascalCase', 'snippets/Product_Card.liquid'],
    ['PascalCase', 'sections/_MainProduct.liquid'],
  ])('reports %s for %s', async (format, path) => {
    const offenses = await run(path, { format });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toContain(`expected format ${format}`);
  });

  it('reports an unknown format', async () => {
    const offenses = await run('snippets/product-card.liquid', { format: 'SCREAMING_CASE' });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toMatch(/Unknown format "SCREAMING_CASE"/);
  });

  it.each(['toString', 'constructor', '__proto__'])(
    'reports the inherited property %s as an unknown format',
    async (format) => {
      const offenses = await run('snippets/product-card.liquid', { format });
      expect(offenses).toHaveLength(1);
      expect(offenses.at(0)?.message).toContain(`Unknown format "${format}"`);
    },
  );

  it('treats an empty custom pattern as unset', async () => {
    expect(await run('snippets/product-card.liquid', { snippets: '' })).toHaveLength(0);
    const offenses = await run('snippets/ProductCard.liquid', { snippets: '' });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toContain('expected format kebab-case');
  });

  it('lets a custom pattern override the format', async () => {
    const settings = { format: 'snake_case', snippets: '^[A-Z]+$' };
    expect(await run('snippets/BUTTON.liquid', settings)).toHaveLength(0);
    expect(await run('blocks/hero_banner.liquid', settings)).toHaveLength(0);
  });

  it('supports a custom pattern per directory', async () => {
    const settings = { snippets: '^ui-[a-z-]+$' };
    expect(await run('snippets/ui-button.liquid', settings)).toHaveLength(0);
    const offenses = await run('snippets/button.liquid', settings);
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toContain('^ui-[a-z-]+$');
    expect(await run('blocks/hero-banner.liquid', settings)).toHaveLength(0);
  });

  it('reports an invalid regex instead of throwing', async () => {
    const offenses = await run('snippets/product-card.liquid', { snippets: '([' });
    expect(offenses).toHaveLength(1);
    expect(offenses.at(0)?.message).toMatch(/Invalid regular expression/);
  });
});
