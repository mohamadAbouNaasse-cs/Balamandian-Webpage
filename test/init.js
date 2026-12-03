window.qa = { copied: [], downloads: [], errors: [] };
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => {
  if (window.qa.blockCopy) throw new Error('Test-only clipboard failure');
  window.qa.copied.push(value);
} } });
HTMLAnchorElement.prototype.click = function () {
  if (this.href.startsWith('https://example.invalid/')) window.qa.downloads.push(this.href);
  else if (this.protocol === 'http:') window.qa.errors.push('Insecure download navigation');
};
window.addEventListener('error', event => window.qa.errors.push(event.message));
window.addEventListener('unhandledrejection', event => window.qa.errors.push(String(event.reason)));
