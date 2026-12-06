import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { localeStore } from './i18n/locale';
import { tourStore } from './ui/state/tourStore';

// Existing tests assert English copy: pin the locale so the first-visit chooser never shows.
// Tours are pre-seen so no walkthrough dialog opens over the screen under test.
beforeEach(() => {
  localeStore.setState({ locale: 'en' });
  tourStore.setState({ active: null, stepIndex: 0, seen: { home: true, practice: true } });
});
