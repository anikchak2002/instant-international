(() => {
  'use strict';
  const products = window.PRODUCTS || [];
  const params = new URLSearchParams(location.search);
  let query = params.get('q') || '';
  const search = document.querySelector('#product-search');
  const grid = document.querySelector('#product-grid');
  const dialog = document.querySelector('#product-dialog');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const hasCas = p => Boolean(p && p.cas && typeof p.cas === 'string' && p.cas.trim() !== '' && !p.cas.toLowerCase().includes('not uniquely') && !p.cas.toLowerCase().includes('not available') && p.cas.toLowerCase() !== 'n/a' && p.cas.toLowerCase() !== 'none');
  const normalizeFormula = value => String(value || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/[·•⋅]/g, '.');
  // Index formula tokens separately from descriptive notes in the catalogue data.
  const formulaIndex = new Map(products.map(p => [p.id,
    String(p.formula || '').normalize('NFKC').split(/[\s;:,]+/)
      .filter(token => /[A-Z]/.test(token) && /^(?:[A-Z][a-z]?|[0-9()[\]·.•⋅+−-]|n)+$/.test(token))
      .map(normalizeFormula)
  ]));
  const words = value => String(value || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g) || [];
  const keywords = new Map(products.map(product => [
    product.id,
    words([product.name, product.chemicalName, product.abbreviation, product.applications].join(' '))
  ]));
  search.value = query;

  function updateURL() {
    const next = new URL(location.href);
    next.searchParams.delete('category');
    if (query) next.searchParams.set('q', query); else next.searchParams.delete('q');
    history.replaceState(null, '', next.pathname + next.search);
  }

  function render() {
    const prefix = query.toLocaleLowerCase().trim();
    // NFKC lets visitors type ordinary digits for formulas printed with subscripts.
    const formulaQuery = normalizeFormula(prefix);
    const terms = words(prefix);
    const searchKeywords = formulaQuery.length >= 2 && terms.length > 0 && !/^[\d-]+$/.test(prefix);
    const visible = products.filter(p => p.name.toLocaleLowerCase().startsWith(prefix) ||
      (searchKeywords && terms.every(term => keywords.get(p.id).some(word => word.startsWith(term)))) ||
      (formulaQuery.length > 1 && formulaIndex.get(p.id).some(formula => formula.includes(formulaQuery))) ||
      (/^\d/.test(prefix) && hasCas(p) && p.cas.match(/\d{2,7}-\d{2}-\d/g)?.some(cas => cas.startsWith(prefix))));
    visible.sort((a, b) => a.name.localeCompare(b.name, 'en', {sensitivity:'base'}));
    document.querySelector('#result-count').textContent = visible.length ? `${visible.length} products · A–Z` : 'No matching products';
    const initials = [...new Set(visible.map(p => p.name.charAt(0).toLocaleUpperCase()))];
    const index = document.querySelector('#letter-index');
    index.hidden = initials.length < 2;
    index.innerHTML = initials.map(initial =>
      `<a href="#initial-${encodeURIComponent(initial)}" aria-label="Jump to ${escape(initial)}">${escape(initial)}</a>`
    ).join('');
    let letter = '';
    grid.innerHTML = visible.map(p => {
      const initial = p.name.charAt(0).toLocaleUpperCase();
      const heading = initial !== letter ? `<h2 id="initial-${escape(initial)}" class="product-letter">${escape(initial)}</h2>` : '';
      letter = initial;
      const formula = p.formula ? `<p class="product-meta"><span>Formula</span> ${escape(p.formula)}</p>` : '';
      const cas = hasCas(p) ? `<p class="product-meta product-cas"><span>CAS No.</span> ${escape(p.cas)}</p>` : '';
      return `${heading}<article class="product-card" data-product="${p.id}"><div class="product-summary"><h3 class="product-title">${escape(p.name)}</h3>${formula}${cas}</div><button class="product-detail-button" data-product="${p.id}" aria-label="View details and enquire about ${escape(p.name)}"><span>View details</span><span class="btn-arrow" aria-hidden="true">↗</span></button></article>`;
    }).join('');
    if (!visible.length) grid.innerHTML = `<div class="empty-state"><span aria-hidden="true">⌕</span><h2>No products found.</h2><p>Try a name, abbreviation, formula, CAS number or application.</p><button class="button button-navy" id="clear-search">Clear search <span aria-hidden="true">↗</span></button></div>`;
    updateURL();
  }

  search.addEventListener('input', () => { query = search.value; render(); });
  grid.addEventListener('click', event => {
    const target = event.target.closest('[data-product]');
    if (target) openProduct(products.find(p => p.id === Number(target.dataset.product)));
    if (event.target.closest('#clear-search')) { query = ''; search.value = ''; render(); search.focus(); }
  });
  function openProduct(product) {
    if (!product) return;
    const usesRow = product.applications ? `<div><dt>Applications / uses</dt><dd>${escape(product.applications)}</dd></div>` : '';
    const casRow = hasCas(product) ? `<div><dt>CAS number</dt><dd>${escape(product.cas)}</dd></div>` : '';
    document.querySelector('#dialog-content').innerHTML = `<div class="specifications"><h2 id="dialog-title">${escape(product.name)}</h2><dl class="product-data"><div><dt>Chemical name</dt><dd>${escape(product.chemicalName)}</dd></div><div><dt>Chemical formula</dt><dd>${escape(product.formula || 'Confirm with our team')}</dd></div>${casRow}${product.abbreviation ? `<div><dt>Short name</dt><dd>${escape(product.abbreviation)}</dd></div>` : ''}${usesRow}</dl><p class="product-notes">Please confirm the required grade, specification and suitability for your intended application.</p></div><form class="enquiry-form"><h3>Product enquiry</h3><div class="enquiry-fields"><label>Your name / company *<input name="name" autocomplete="organization" placeholder="Name or company" required maxlength="150"></label><label>Email address<input name="email" type="email" autocomplete="email" placeholder="you@company.com" maxlength="200"></label><label>Quantity & grade<input name="quantity" placeholder="e.g. 500 kg, required grade" maxlength="250"></label><label>Delivery location<input name="location" autocomplete="address-level2" placeholder="City, country" maxlength="200"></label><label>Application & additional details<textarea name="details" placeholder="Tell us about your application and specification…" maxlength="2000"></textarea></label></div><div class="enquiry-actions"><button type="submit" class="button button-navy" data-channel="email">Open email enquiry <span aria-hidden="true">↗</span></button><button type="submit" class="button button-outline" data-channel="whatsapp">Open WhatsApp <span aria-hidden="true">↗</span></button></div><p class="enquiry-note">Opens your email app or WhatsApp with a prepared message. Review and send it there. This website does not store your enquiry.</p><div class="external-status" role="status" aria-live="polite"></div></form>`;
    document.querySelector('.enquiry-form').addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(event.target);
      const casInfo = hasCas(product) ? `CAS: ${product.cas}\n` : '';
      const body = `Hello Instant International,\n\nI would like to enquire about ${product.name}.\n${casInfo}Name / company: ${data.get('name')}\nEmail: ${data.get('email') || 'Not provided'}\nQuantity & grade: ${data.get('quantity') || 'To discuss'}\nDelivery location: ${data.get('location') || 'To discuss'}\nApplication & details: ${data.get('details') || 'To discuss'}\n\nPlease share availability and discuss the appropriate specification.\nThank you.`;
      const isWhatsApp = event.submitter?.dataset.channel === 'whatsapp';
      if (isWhatsApp) {
        window.open(`https://wa.me/919222105421?text=${encodeURIComponent(body)}`, '_blank', 'noopener,noreferrer');
        event.target.querySelector('.external-status').textContent = 'Continue in WhatsApp to review and send your enquiry.';
      } else {
        location.href = `mailto:sales@instant-international.com?subject=${encodeURIComponent(`Product enquiry — ${product.name}`)}&body=${encodeURIComponent(body)}`;
        event.target.querySelector('.external-status').textContent = 'Review and send in your email app. You can also email sales@instant-international.com directly.';
      }
    });
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    dialog.scrollTop = 0;
  }
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
  render();
})();
