import { afterEach } from 'vitest';
import { installDomPolyfills } from './dom';

installDomPolyfills();

afterEach(() => {
  document.body.innerHTML = '';
});
