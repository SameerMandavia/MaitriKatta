import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { clearToasts } from '../lib/toast.js';
import { afterEach, beforeEach, vi } from 'vitest';

configure({ asyncUtilTimeout: 5000 }); // the machines of GitHub are slower than ours

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.scrollTo = vi.fn(); // not implemented by jsdom
  HTMLElement.prototype.showPopover = function show() { this.style.display = 'block'; }; // nor this, but it hides what is not shown
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});
