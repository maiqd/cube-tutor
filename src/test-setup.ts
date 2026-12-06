import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { localeStore } from './i18n/locale';

// Existing tests assert English copy: pin the locale so the first-visit chooser never shows.
beforeEach(() => {
  localeStore.setState({ locale: 'en' });
});
