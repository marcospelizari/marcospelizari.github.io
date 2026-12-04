/** Site-wide settings. Layout sizes and colors live as tokens in src/styles.css. */
export const SITE_CONFIG = {
  name: 'Estudos.dev',
  repoUrl: 'https://github.com/marcospelizari/marcospelizari.github.io',
  /** localStorage key for the theme; src/index.html reads the same key before first paint. */
  themeStorageKey: 'theme',
  /** localStorage key for the Study record (review boxes and dates). */
  studyRecordStorageKey: 'study-record',
  /** localStorage key for the sidebar topic groups the reader collapsed. */
  collapsedGroupsStorageKey: 'collapsed-groups',
  /** Earlier progress keys (sections marked as studied); deleted on load. */
  legacyProgressStorageKeys: ['progress', 'progress-v2'],
} as const;
