import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { clearToasts } from '../lib/toast.js';
import { afterEach, beforeEach, vi } from 'vitest';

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
