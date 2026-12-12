import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { localeStore } from './i18n/locale';
import { tourStore } from './ui/state/tourStore';
import { updatePromptStore } from './ui/state/updatePromptStore';

// Existing tests assert English copy: pin the locale so the first-visit chooser never shows.
// Tours are pre-seen so no walkthrough dialog opens over the screen under test.
beforeEach(() => {
  localeStore.setState({ locale: 'en' });
  tourStore.setState({ active: null, stepIndex: 0, seen: { home: true, practice: true } });
  updatePromptStore.setState({ visible: false, dismissed: false, apply: null });
});
