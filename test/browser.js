const frame = document.querySelector('#preview');
const results = document.querySelector('#results');
const summary = document.querySelector('#summary');
let pass = 0, fail = 0;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (condition, label = 'condition') => {
  const deadline = performance.now() + 5000;
  while (!condition()) { if (performance.now() > deadline) throw new Error(`Timed out: ${label}`); await pause(25); }
};
const $ = id => frame.contentDocument.getElementById(id);
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const check = async (name, run) => {
  const item = document.createElement('li'); results.append(item);
  try { await run(); pass++; item.className = 'pass'; item.textContent = `PASS: ${name}`; }
  catch (error) { fail++; item.className = 'fail'; item.textContent = `FAIL: ${name}: ${error.message}`; }
  summary.textContent = `${pass} passed · ${fail} failed`;
};
const configure = async config => fetch('/__qa/control', { method: 'POST', body: JSON.stringify(config) });
const load = async () => {
  const ready = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
  frame.src = '/?qa=' + Math.random(); await ready;
  await waitFor(() => !$('reserve').disabled, 'availability check');
  await frame.contentDocument.fonts.ready;
};
const reserve = async () => { $('reserve').click(); await waitFor(() => !$('credentials').hidden, 'credentials'); };
const notices = text => $('notice').textContent.includes(text);
const widths = [320,360,390,430,768,1024,1440];
const previewOptions = new URL(location.href).searchParams;
if (widths.includes(Number(previewOptions.get('width')))) {
  frame.width = previewOptions.get('width');
  document.querySelector('#width').value = frame.width;
}
if (previewOptions.has('clean')) document.body.classList.add('clean-preview');
async function overflowCheck() {
  await pause(70);
  const doc = frame.contentDocument;
  assert(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, `Horizontal overflow at ${frame.width}px: ${doc.documentElement.scrollWidth}`);
  for (const image of doc.images) {
    if (image.loading === 'lazy' && !image.complete) { image.loading = 'eager'; await image.decode(); }
    assert(image.complete && image.naturalWidth > 0, `Missing image ${image.src}`);
  }
}
document.querySelector('#width').addEventListener('change', event => { frame.width = event.target.value; });
document.querySelector('#reserve-preview').addEventListener('click', async () => { await configure({}); await load(); await reserve(); frame.contentDocument.getElementById('try').scrollIntoView(); });
document.querySelector('#run').addEventListener('click', async event => {
  event.target.disabled = true; results.replaceChildren(); pass = 0; fail = 0;
  await check('No automatic allocation; local API only', async () => {
    await configure({}); await load();
    const reqs = await fetch('/__qa/requests').then(r => r.json());
    assert(reqs.length === 1 && reqs[0].path === 'reservation' && reqs[0].method === 'GET', 'Unexpected automatic request');
    assert(frame.contentDocument.querySelector('meta[name="demo-api-origin"]').content === 'http://127.0.0.1:8174', 'Not a local API');
  });
  await check('Primary navigation and keyboard targets', async () => {
    const doc = frame.contentDocument;
    for (const link of doc.querySelectorAll('a[href^="#"]')) assert(doc.querySelector(link.getAttribute('href')), `Broken anchor ${link.href}`);
    assert(doc.querySelector('h1') && doc.querySelectorAll('h1').length === 1, 'Heading structure');
    for (const button of doc.querySelectorAll('button')) assert(button.type === 'button' && button.textContent.trim(), 'Unlabelled action');
  });
  await check('Reserving feedback and double-click protection', async () => {
    await configure({delayMs:200}); await load(); $('reserve').click(); $('reserve').click();
    assert($('reserve').disabled && $('reserve').textContent.includes('Reserving'), 'No loading feedback');
    await waitFor(() => !$('credentials').hidden);
    const reqs = await fetch('/__qa/requests').then(r => r.json());
    assert(reqs.filter(r => r.path === 'reserve').length === 1, 'Duplicate reservation');
    assert($('sis-id').textContent === 'TEST-SIS-001' && $('password').textContent.length > 100, 'Credentials missing');
    assert(!$('countdown').hidden && /[45]:\d\d left/.test($('countdown').textContent), 'Missing countdown');
  });
  await check('All copy controls and accessible feedback', async () => {
    for (const field of ['sisId','password','all']) { frame.contentDocument.querySelector(`[data-copy="${field}"]`).click(); await pause(20); }
    const copied = frame.contentWindow.qa.copied;
    assert(copied.length === 3 && copied[0] === 'TEST-SIS-001' && copied[2].includes('\nPassword:'), 'Incorrect copy values');
    assert(notices('SIS ID and password copied'), 'Missing live copy feedback');
    frame.contentWindow.qa.blockCopy = true; frame.contentDocument.querySelector('[data-copy="password"]').click(); await pause(20);
    assert(notices('Select the SIS ID or password'), 'Missing manual-copy fallback');
  });
  await check('Refresh restores token and credentials, without another allocation', async () => {
    const before = frame.contentWindow.localStorage.getItem('balamandian.expo.visitor.v1');
    await load();
    assert(!$('credentials').hidden && $('sis-id').textContent === 'TEST-SIS-001', 'Recovery failed');
    assert(frame.contentWindow.localStorage.getItem('balamandian.expo.visitor.v1') === before, 'Token changed');
    assert(frame.contentWindow.localStorage.length === 1, 'Credentials persisted in localStorage');
    const reqs = await fetch('/__qa/requests').then(r => r.json());
    assert(reqs.filter(r => r.path === 'reserve').length === 1, 'Refresh consumed account');
  });
  await check('Authorized APK request and HTTPS download integration', async () => {
    $('download').click(); await waitFor(() => frame.contentWindow.qa.downloads.length === 1);
    assert(frame.contentWindow.qa.downloads[0] === 'https://example.invalid/test-only.apk', 'Wrong download');
    assert(notices('If the download'), 'No download feedback');
  });
  for (const scenario of ['apk-error','invalid-url']) await check(`${scenario}: safe download failure and credentials retained`, async () => {
    await configure({scenario}); await load(); await reserve(); $('download').click();
    await waitFor(() => $('notice').dataset.error === 'true');
    assert(!$('credentials').hidden && frame.contentWindow.qa.downloads.length === 0, 'Unsafe navigation or lost credentials');
  });
  await check('Countdown expires; retry reserves another account', async () => {
    await configure({remainingMs:1250}); await load(); await reserve();
    const first = $('countdown').textContent;
    await waitFor(() => $('credentials').hidden, 'expiry');
    assert($('countdown').hidden && $('password').textContent === '' && $('reserve').textContent === 'Get another account', 'Expiry UI');
    assert(first.includes('left'), 'Countdown never ran');
    await reserve(); assert(!$('credentials').hidden, 'Retry failed');
  });
  for (const code of ['DEMO_POOL_EMPTY','DEMO_UNAVAILABLE','RATE_LIMITED']) await check(`${code}: error feedback and retry`, async () => {
    await configure({scenario:`error:${code}`}); await load(); $('reserve').click();
    await waitFor(() => $('notice').dataset.error === 'true');
    assert($('credentials').hidden && $('notice').textContent.length > 10, 'Missing error state');
    if (code === 'RATE_LIMITED') { assert($('reserve').disabled, 'Missing cooldown'); await waitFor(() => !$('reserve').disabled); }
    else assert(!$('reserve').disabled, 'Retry unavailable');
  });
  await check('Network failure does not allocate or reveal credentials', async () => {
    await configure({scenario:'network'}); await load();
    assert($('notice').dataset.error === 'true' && $('credentials').hidden, 'Network failure state');
  });
  for (const state of ['none','reserved','expired','used']) await check(`${state}: all seven widths, images, no overflow`, async () => {
    await configure({scenario:state === 'reserved' ? 'none' : state}); await load();
    if (state === 'reserved') await reserve();
    for (const width of widths) { frame.width = width; await overflowCheck(); }
    if (state === 'used') assert($('countdown').hidden && !$('credentials').hidden, 'First-login complete state');
    assert(frame.contentWindow.qa.errors.length === 0, `Script error: ${frame.contentWindow.qa.errors}`);
  });
  frame.width = 390; document.querySelector('#width').value = '390';
  await configure({}); await load();
  summary.textContent = `Completed: ${pass} passed · ${fail} failed. Live services were not used.`;
  await fetch('/__qa/results', { method: 'POST', body: JSON.stringify({ pass, fail, results: [...results.children].map(item => item.textContent) }, null, 2) });
  event.target.disabled = false;
});
if (new URL(location.href).searchParams.has('run')) {
  await new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
  document.querySelector('#run').click();
}
if (previewOptions.has('reserved')) {
  await configure({});
  await load();
  await reserve();
  frame.contentDocument.getElementById('try').scrollIntoView();
}
