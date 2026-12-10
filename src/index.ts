import { DeprecateSectionBlocks } from './checks/deprecate-section-blocks.js';
import { FileNamingConvention } from './checks/file-naming-convention.js';
import { MaxLines } from './checks/max-lines.js';
import { MaxSchemaSettings } from './checks/max-schema-settings.js';
import { NoInlineEventHandlers } from './checks/no-inline-event-handlers.js';
import { NoInlineStyle } from './checks/no-inline-style.js';
import { NoUnusedSchemaSetting } from './checks/no-unused-schema-setting.js';
import { RedundantPresetSettings } from './checks/redundant-preset-settings.js';
import { RequireBlockAttribute } from './checks/require-block-attribute.js';
import { RequireLiquidDoc } from './checks/require-liquid-doc.js';
import { RequireSettingDefault } from './checks/require-setting-default.js';

export const checks = [
  DeprecateSectionBlocks,
  FileNamingConvention,
  MaxLines,
  MaxSchemaSettings,
  NoInlineEventHandlers,
  NoInlineStyle,
  NoUnusedSchemaSetting,
  RedundantPresetSettings,
  RequireBlockAttribute,
  RequireLiquidDoc,
  RequireSettingDefault,
];
