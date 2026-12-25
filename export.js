// BetterExport: saves the sessions, attachments and worksheets into one ZIP.
(async () => {
  if (window.betterExportRunning) return;
  if (!document.querySelector('.message')) {
    alert('BetterExport: open your sessions first, then click the button again.');
    return;
  }
  window.betterExportRunning = true;
  document.getElementById('betterexport-status')?.remove();

  const status = document.createElement('div');
  status.id = 'betterexport-status';
  status.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483647;max-width:320px;padding:12px 16px;background:#222;color:#fff;border-radius:8px;font:14px sans-serif';
  document.body.appendChild(status);
  const say = text => { status.textContent = 'BetterExport: ' + text; };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const $$ = (root, sel) => [...root.querySelectorAll(sel)];
  const unique = list => [...new Set(list)];
  const abs = u => new URL(u, location.origin).href;
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  const local = name => './files/' + encodeURIComponent(name);
  const sheetId = a => new URL(abs(a.getAttribute('href'))).searchParams.get('client_worksheet_id');
  const htmlBlob = doc => new Blob(['<!DOCTYPE html>\n' + doc.documentElement.outerHTML], { type: 'text/html' });
  const entries = []; // [path inside the ZIP, contents]
  let failed = 0;
  const fail = (what, error) => { failed++; console.warn('BetterExport failed:', what, error.message); };

  // Remove scripts and point remaining relative addresses at the live site
  const clean = doc => {
    $$(doc, 'script, base, iframe, #betterexport-status').forEach(e => e.remove());
    for (const attr of ['src', 'href']) {
      $$(doc, `[${attr}]`).forEach(e => {
        const v = e.getAttribute(attr);
        if (v && !/^(#|data:|javascript:|mailto:|blob:)/.test(v)) e.setAttribute(attr, abs(v));
      });
    }
    if (!doc.querySelector('meta[charset]')) {
      const meta = doc.createElement('meta');
      meta.setAttribute('charset', 'utf-8');
      doc.head.prepend(meta);
    }
    return doc;
  };
  const link = (a, href) => {
    a.href = href;
    a.target = '_blank';
  };

  // This runs inside the saved sessions.html, not on BetterHelp
  function starredToggle() {
    const button = document.getElementById('show-starred-only');
    if (!button) return;
    let starredOnly = false;
    const show = (element, visible) => { if (element) element.style.display = visible ? '' : 'none'; };
    const label = () => {
      const all = button.querySelector('.allmessages');
      const starred = button.querySelector('.starredmessages');
      if (all) all.style.display = starredOnly ? 'inline' : 'none';
      if (starred) starred.style.display = starredOnly ? 'none' : 'inline';
    };
    const apply = () => {
      let date = null; // the latest date label above the current message
      document.querySelectorAll('.message-wrap').forEach(wrap => {
        const ownDate = wrap.querySelector('.entries-day-wrapper:not(.sticky)');
        if (ownDate) {
          date = ownDate;
          show(date, !starredOnly);
        }
        const visible = !starredOnly || wrap.classList.contains('starred');
        for (const child of wrap.children) {
          if (!child.matches('.entries-day-wrapper')) show(child, visible);
        }
        // Keep the wrapper itself if it holds a date we may need
        show(wrap, visible || Boolean(ownDate));
        if (starredOnly && visible) {
          if (date) {
            show(date, true);
            show(date.closest('.message-wrap'), true);
          }
        }
      });
      label();
    };
    button.addEventListener('click', () => { starredOnly = !starredOnly; apply(); });
    button.addEventListener('keydown', event => { if (event.key === 'Enter') button.click(); });
    button.style.cursor = 'pointer';
    label();
  }

  try {
    // 0. Keep clicking "Load more messages" until the button goes away
    const moreButton = () => {
      const button = document.getElementById('get_more_messages');
      return button && getComputedStyle(button).display !== 'none' ? button : null;
    };
    const count = () => document.querySelectorAll('.message').length;
    let button = moreButton();
    while (button) {
      say(`loading older messages (${count()} so far)...`);
      const before = count();
      button.click();
      for (let i = 0; i < 60 && count() === before; i++) await wait(500);
      if (count() === before) {
        // Nothing new: either we reached the start, or loading got stuck
        if (moreButton()) fail('older messages', new Error('loading stopped early'));
        break;
      }
      await wait(1500);
      button = moreButton();
    }

    // 1. Images, documents and audio
    const audioIds = unique($$(document, '[data-testid="play-button"][data-file-id]').map(e => e.dataset.fileId));
    const otherIds = unique([
      ...$$(document, '.render-attachment-link[data-id]').map(e => e.dataset.id),
      ...$$(document, '.att-file[data-file-id]').map(e => e.dataset.fileId)
    ]).filter(id => !audioIds.includes(id));

    const files = {}; // file id -> saved name
    const ids = [...audioIds, ...otherIds];
    for (const [i, id] of ids.entries()) {
      say(`attachment ${i + 1} of ${ids.length}. Keep this tab open.`);
      try {
        const endpoint = audioIds.includes(id) ? 'audio-message' : 'message-attach';
        const res = await fetch(`/api/file/${endpoint}/?file_id=${id}&_=${Date.now()}`, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
        const text = (await res.text()).replace(/\\\//g, '/').replace(/\\u0026|&amp;/g, '&');
        const match = text.match(/https:\/\/[^"'\s<>]*amazonaws\.com[^"'\s<>]*/);
        if (!match) throw new Error('no link, status ' + res.status);
        const url = new URL(match[0]);
        const disposition = url.searchParams.get('response-content-disposition') || '';
        const original = (disposition.match(/filename="?([^";]+)/)?.[1] || 'file').replace(/[\\/:*?"<>|]/g, '_');
        const got = await fetch(match[0]);
        if (!got.ok) throw new Error('download status ' + got.status);
        let name = `${id}_${original}`;
        const ext = url.pathname.match(/\.\w{2,5}$/)?.[0];
        if (ext && !/\.\w{2,5}$/.test(name)) name += ext;
        entries.push([`files/${name}`, await got.blob()]);
        files[id] = name;
      } catch (e) {
        fail('file ' + id, e);
      }
      await wait(1000);
    }

    // 2. Load the snapshot page in a hidden frame so its chart and list can appear
    say('loading wellness snapshots...');
    let snapPage;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:2000px;opacity:0;pointer-events:none;z-index:-1';
    try {
      frame.src = '/worksheets/?show_new_assessment_results=true';
      document.body.appendChild(frame);
      for (let i = 0; i < 30 && !frame.contentDocument?.querySelector('a[href*="client_worksheet_id"]'); i++) {
        await wait(1000);
      }
      await wait(3000);
      const frameDoc = frame.contentDocument;
      $$(frameDoc, 'canvas').forEach(canvas => {
        const img = frameDoc.createElement('img');
        img.src = canvas.toDataURL();
        img.style.width = canvas.clientWidth + 'px';
        canvas.replaceWith(img);
      });
      snapPage = parse(frameDoc.documentElement.outerHTML);
    } catch (e) {
      fail('snapshot page', e);
    }
    frame.remove();

    // 3. Worksheets: from the snapshot list, the chat and the sidebar
    const fromLinks = list => list.map(a => [sheetId(a), abs(a.getAttribute('href'))]);
    const sideSheets = $$(document, '.worksheet-item[data-client-worksheet-id]').map(e => {
      const { worksheetId, clientWorksheetId } = e.dataset;
      const extra = ['125', '143'].includes(worksheetId) ? 'view_assessment_answers=false&' : '';
      return [clientWorksheetId, abs(`/worksheets/?${extra}worksheet_id=${worksheetId}&client_worksheet_id=${clientWorksheetId}`)];
    });
    // "New" worksheets have no personal ID yet
    const newItems = () => '#worksheets-list .worksheet-item[data-worksheet-id]:not([data-client-worksheet-id])';
    const newSheets = $$(document, newItems()).map(e =>
      [`new_${e.dataset.worksheetId}`, abs(`/worksheets/?worksheet_id=${e.dataset.worksheetId}`)]);
    const wanted = [...new Map([
      ...(snapPage ? fromLinks($$(snapPage, 'a[href*="client_worksheet_id"]')) : []),
      ...fromLinks($$(document, 'a.entry-worksheet-link')),
      ...sideSheets,
      ...newSheets
    ])];

    const sheets = {}; // worksheet id -> saved name
    for (const [i, [id, url]] of wanted.entries()) {
      say(`worksheet ${i + 1} of ${wanted.length}. Keep this tab open.`);
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('status ' + res.status);
        const name = `worksheet_${id}.html`;
        entries.push([`files/${name}`, htmlBlob(clean(parse(await res.text())))]);
        sheets[id] = name;
      } catch (e) {
        fail('worksheet ' + id, e);
      }
      await wait(1000);
    }

    say('building the ZIP...');
    const relinkSheets = doc => $$(doc, 'a[href*="client_worksheet_id"]').forEach(a => {
      const name = sheets[sheetId(a)];
      if (name) link(a, local(name));
    });
    let snapCopy;
    if (snapPage) {
      snapCopy = clean(snapPage);
      relinkSheets(snapCopy);
      entries.push(['snapshots.html', htmlBlob(snapCopy)]);
    }

    // 4. Offline copy of the sessions
    const chat = clean(parse(document.documentElement.outerHTML));
    relinkSheets(chat);
    $$(chat, '.render-attachment-link[data-id]').forEach(a => {
      if (files[a.dataset.id]) link(a, local(files[a.dataset.id]));
    });
    $$(chat, '.att-file[data-file-id]').forEach(box => {
      const name = files[box.dataset.fileId];
      if (!name) return;
      if (box.querySelector('[data-testid="play-button"]')) {
        const audio = chat.createElement('audio');
        audio.controls = true;
        audio.src = local(name);
        box.replaceChildren(audio);
      } else if (!box.querySelector('a')) {
        const a = chat.createElement('a');
        a.textContent = name;
        link(a, local(name));
        box.appendChild(a);
      }
    });

    if (snapCopy) {
      $$(chat, '.assessment-button-system-message').forEach(button => {
        const a = chat.createElement('a');
        a.textContent = 'View Results';
        link(a, './snapshots.html');
        button.replaceWith(a);
      });
    }

    // Sidebar items
    const wrap = (item, href) => {
      const a = chat.createElement('a');
      link(a, href);
      a.style.cssText = 'display:block;color:inherit;text-decoration:none';
      item.replaceWith(a);
      a.appendChild(item);
    };
    $$(chat, '.worksheet-item[data-client-worksheet-id]').forEach(item => {
      const name = sheets[item.dataset.clientWorksheetId];
      if (name) wrap(item, local(name));
    });
    $$(chat, newItems()).forEach(item => {
      const name = sheets[`new_${item.dataset.worksheetId}`];
      if (name) wrap(item, local(name));
    });
    if (snapCopy) $$(chat, '.assessment-result-link').forEach(item => wrap(item, './snapshots.html'));

    // Layout: let the message panel fill the window and hide the floating date
    const panel = document.getElementById('message-panel');
    if (panel) {
      const style = chat.createElement('style');
      style.textContent = `
        #message-panel { top: ${Math.round(panel.getBoundingClientRect().top)}px !important; bottom: 0 !important; height: auto !important; }
        .sticky.entries-day-wrapper { display: none !important; }
      `;
      chat.head.appendChild(style);
    }
    // Make "Show starred messages" work offline
    const toggle = chat.createElement('script');
    toggle.textContent = `(${starredToggle})();`;
    chat.body.appendChild(toggle);
    entries.push(['sessions.html', htmlBlob(chat)]);

    const a = document.createElement('a');
    a.href = URL.createObjectURL(await makeZip(entries));
    a.download = `BetterExport_${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    say(failed
      ? `done, but ${failed} item(s) could not be saved. Your ZIP should be downloading. Details are in the browser console (F12).`
      : 'done! Your ZIP should be downloading. Unzip it, then open sessions.html.');
    status.style.background = failed ? '#8a5300' : '#1e7b34'; // amber or green
  } catch (e) {
    console.error(e);
    say('something went wrong: ' + e.message);
    status.style.background = '#a12622';
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '\u00d7 Close';
  close.style.cssText = 'display:block;margin:10px 0 0 auto;padding:4px 10px;background:#fff;color:#222;border:0;border-radius:4px;font:inherit;cursor:pointer';
  close.onclick = () => status.remove();
  status.appendChild(close);
  window.betterExportRunning = false;
})();
