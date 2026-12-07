import { DeprecateSectionBlocks } from './checks/deprecate-section-blocks.js';
import { MaxLines } from './checks/max-lines.js';
import { MaxSchemaSettings } from './checks/max-schema-settings.js';
import { RedundantPresetSettings } from './checks/redundant-preset-settings.js';

export const checks = [DeprecateSectionBlocks, MaxLines, MaxSchemaSettings, RedundantPresetSettings];
