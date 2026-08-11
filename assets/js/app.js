
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* 1. Reveal a l'entree dans le viewport : hierarchise la lecture section par section. */
  var revealables = document.querySelectorAll('.reveal');
  if (reduce || !hasIO) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

    revealables.forEach(function (el) {
      var siblings = Array.prototype.filter.call(
        el.parentNode.children,
        function (n) { return n.classList && n.classList.contains('reveal'); }
      );
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 3) * 95 + 'ms';
      io.observe(el);
    });
  }

  /* 2. Filet sous la barre de navigation des que la page a quitte le haut : retour d'elevation. */
  var sentinel = document.getElementById('top-sentinel');
  var nav = document.getElementById('nav');
  if (hasIO && sentinel && nav) {
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { rootMargin: '-8px 0px 0px 0px' }).observe(sentinel);
  }

  /* ==========================================================
     3. CONFIGURATION BOUTIQUE

     Numero WhatsApp de la boutique, format international sans "+"
     ni espaces. Ici : +212 775401498 (Maroc) -> "212775401498".
     Pour un numero ivoirien, l'indicatif serait 225.
     Si la valeur est videe, le bouton d'envoi affiche un message
     d'erreur au lieu d'ouvrir WhatsApp.
     ========================================================== */
  var WHATSAPP = '212775401498';

  /* PAIEMENT EN LIGNE : volontairement en attente.

     Pour l'activer plus tard, il suffit de coller ici le lien de paiement
     (Wave, CinetPay, PayDunya...), tel quel, avec le https://
     Exemple : "https://pay.wave.com/m/XXXXXXXX/c/ci/"

     Rien d'autre a toucher : l'option "Paiement en ligne" et son bouton
     apparaissent tout seuls dans le panier, avec le montant du panier.
     Valeur vide = option masquee, seuls les paiements a la livraison
     sont proposes. C'est l'etat actuel, et il est fonctionnel. */
  var PAYMENT_LINK = '';

  var PRIX = 5000;
  var FORMULES = {
    nila: { name: 'Au Nila',        ink: 'var(--indigo-ink)',   fill: 'var(--indigo)' },
    aker: { name: "À l'Aker Fassi", ink: 'var(--bordeaux-ink)', fill: 'var(--bordeaux)' }
  };

  /* ==========================================================
     4. ETAT DU PANIER
     ========================================================== */
  var STORE_KEY = 'djoskin-cart-v1';
  var cart = {};

  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    Object.keys(FORMULES).forEach(function (k) {
      var n = parseInt(saved[k], 10);
      if (n > 0) cart[k] = Math.min(n, 20);
    });
  } catch (err) { /* file:// ou stockage refuse : on demarre a vide */ }

  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (err) {}
  }

  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA'; }
  function count() { return Object.keys(cart).reduce(function (t, k) { return t + cart[k]; }, 0); }
  function total() { return count() * PRIX; }

  function setQty(key, qty) {
    qty = Math.max(0, Math.min(20, qty));
    if (qty === 0) delete cart[key]; else cart[key] = qty;
    persist();
    render();
  }

  /* ==========================================================
     5. RENDU DU PANIER
     ========================================================== */
  var els = {
    scrim:    document.getElementById('scrim'),
    cart:     document.getElementById('cart'),
    empty:    document.getElementById('cart-empty'),
    filled:   document.getElementById('cart-filled'),
    lines:    document.getElementById('cart-lines'),
    foot:     document.getElementById('cart-foot'),
    sub:      document.getElementById('sum-sub'),
    grand:    document.getElementById('sum-total'),
    msg:      document.getElementById('cart-msg'),
    form:     document.getElementById('order-form'),
    submit:   document.getElementById('cart-submit'),
    copy:     document.getElementById('cart-copy'),
    buyForm:  document.getElementById('buy-form'),
    buyStat:  document.getElementById('buy-status'),
    buySect:  document.getElementById('commander'),
    caption:  document.getElementById('buy-caption'),
    options:  document.querySelector('.options'),
    payOpt:   document.getElementById('pay-online-opt'),
    payBox:   document.getElementById('pay-box'),
    payLink:  document.getElementById('pay-link')
  };

  function render() {
    var n = count();
    document.body.classList.toggle('has-items', n > 0);
    [].forEach.call(document.querySelectorAll('[data-cart-count]'), function (b) { b.textContent = n; });

    els.empty.hidden  = n > 0;
    els.filled.hidden = n === 0;
    els.foot.hidden   = n === 0;

    els.lines.textContent = '';
    Object.keys(FORMULES).forEach(function (key) {
      if (!cart[key]) return;
      var f = FORMULES[key];

      var li = document.createElement('li');
      li.className = 'cart-line';
      li.style.setProperty('--line-accent', f.fill);
      li.style.setProperty('--line-accent-ink', f.ink);

      var thumb = document.createElement('div');
      thumb.className = 'thumb';
      thumb.setAttribute('aria-hidden', 'true');
      thumb.appendChild(document.createElement('i'));

      var body = document.createElement('div');
      var h3 = document.createElement('h3');
      h3.textContent = f.name;
      var meta = document.createElement('p');
      meta.className = 'meta';
      meta.textContent = 'Savon noir beldi, pot de 500 g';

      var row = document.createElement('div');
      row.className = 'row';

      var step = document.createElement('div');
      step.className = 'stepper';
      var minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '−';
      minus.setAttribute('aria-label', 'Retirer un pot ' + f.name);
      var qty = document.createElement('span');
      qty.textContent = cart[key];
      var plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Ajouter un pot ' + f.name);
      minus.addEventListener('click', function () { setQty(key, cart[key] - 1); });
      plus.addEventListener('click', function () { setQty(key, (cart[key] || 0) + 1); });
      step.appendChild(minus); step.appendChild(qty); step.appendChild(plus);

      var amount = document.createElement('span');
      amount.className = 'amount';
      amount.textContent = money(cart[key] * PRIX);

      row.appendChild(step); row.appendChild(amount);
      body.appendChild(h3); body.appendChild(meta); body.appendChild(row);
      li.appendChild(thumb); li.appendChild(body);
      els.lines.appendChild(li);
    });

    els.sub.textContent = money(total());
    els.grand.textContent = money(total());
    if (PAYMENT_LINK) els.payLink.textContent = 'Payer ' + money(total()) + ' maintenant';
  }

  /* Le bloc de paiement en ligne ne s'affiche que si le mode correspondant est choisi. */
  function syncPayBox() {
    var picked = els.form.querySelector('input[name="pay"]:checked');
    var online = !!(PAYMENT_LINK && picked && picked.value.indexOf('en ligne') !== -1);
    els.payBox.hidden = !online;
  }

  /* ==========================================================
     6. OUVERTURE / FERMETURE (piege a focus, Echap, verrou du scroll)
     ========================================================== */
  var lastFocus = null;

  function focusables() {
    return [].filter.call(
      els.cart.querySelectorAll('button, [href], input, textarea, select'),
      function (el) { return !el.disabled && el.offsetParent !== null; }
    );
  }

  function openCart() {
    lastFocus = document.activeElement;
    els.scrim.hidden = false;
    void els.scrim.offsetWidth; /* force un reflow, sinon la transition d'opacite ne joue pas */
    els.scrim.classList.add('is-open');
    els.cart.classList.add('is-open');
    els.cart.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var f = focusables();
    if (f.length) f[0].focus();
  }

  function closeCart() {
    els.scrim.classList.remove('is-open');
    els.cart.classList.remove('is-open');
    els.cart.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    window.setTimeout(function () { if (!els.cart.classList.contains('is-open')) els.scrim.hidden = true; }, 420);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function isOpen() { return els.cart.classList.contains('is-open'); }

  /* ==========================================================
     6 bis. VISUELS PRODUIT INTERACTIFS
     Les photos du hero et les vignettes de la section produit sont deux
     entrees vers le meme etat : la formule selectionnee. Elles passent
     toutes par le bouton radio, qui reste la source de verite.
     ========================================================== */
  function syncSwatches(key) {
    [].forEach.call(document.querySelectorAll('[data-swatch]'), function (b) {
      var on = b.dataset.swatch === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function pickFormula(key, scroll) {
    var radio = els.buyForm.querySelector('input[name="formule"][value="' + key + '"]');
    if (!radio || radio.checked) {
      if (scroll) els.buySect.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
    if (scroll) els.buySect.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open-cart]');
    if (open) { e.preventDefault(); openCart(); return; }

    var pick = e.target.closest('[data-pick]');
    if (pick) {
      e.preventDefault();
      /* Une vignette est deja dans la section produit : inutile d'y defiler. */
      pickFormula(pick.dataset.pick, !pick.hasAttribute('data-swatch'));
      return;
    }

    var close = e.target.closest('[data-close-cart]');
    if (close) closeCart();

    var goto = e.target.closest('[data-goto-formules]');
    if (goto) {
      if (goto.tagName !== 'A') {
        e.preventDefault();
        els.buySect.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
      window.setTimeout(function () {
        els.options.classList.remove('is-flagged');
        void els.options.offsetWidth;
        els.options.classList.add('is-flagged');
      }, reduce ? 0 : 600);
    }
  });

  els.scrim.addEventListener('click', closeCart);

  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') { closeCart(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables();
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ==========================================================
     7. SECTION PRODUIT : choix de formule et ajout au panier
     ========================================================== */
  els.buyForm.addEventListener('change', function (e) {
    if (e.target.name !== 'formule') return;
    var f = FORMULES[e.target.value];
    if (!f) return;
    els.caption.textContent = f.name;
    els.buySect.dataset.formula = e.target.value; /* declenche le fondu entre les deux photos */
    syncSwatches(e.target.value);
  });

  els.buyForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var checked = els.buyForm.querySelector('input[name="formule"]:checked');
    if (!checked) { els.buyStat.textContent = 'Choisissez une formule avant de continuer.'; return; }
    var key = checked.value;
    setQty(key, (cart[key] || 0) + 1);
    els.buyStat.textContent = FORMULES[key].name + ' ajouté. Panier : ' + count() + ' pot(s), ' + money(total()) + '.';
    openCart();
  });

  /* ==========================================================
     8. VALIDATION ET ENVOI DE LA COMMANDE
     ========================================================== */
  function fieldOf(input) { return input.closest('.field'); }

  function validate() {
    var name = els.form.querySelector('#f-name');
    var tel  = els.form.querySelector('#f-tel');
    var addr = els.form.querySelector('#f-addr');

    var checks = [
      [name, name.value.trim().length >= 2],
      [tel,  (tel.value.match(/\d/g) || []).length >= 8],
      [addr, addr.value.trim().length >= 4]
    ];

    var firstBad = null;
    checks.forEach(function (c) {
      var ok = c[1];
      fieldOf(c[0]).classList.toggle('is-invalid', !ok);
      c[0].setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !firstBad) firstBad = c[0];
    });

    if (firstBad) { firstBad.focus(); return null; }

    return {
      name: name.value.trim(),
      tel: tel.value.trim(),
      addr: addr.value.trim(),
      pay: (els.form.querySelector('input[name="pay"]:checked') || {}).value || 'Espèces à la livraison'
    };
  }

  function summary(data) {
    var lines = ['Bonjour DJO-SKIN, je souhaite commander :', ''];
    Object.keys(FORMULES).forEach(function (k) {
      if (!cart[k]) return;
      lines.push('- Savon noir beldi 500 g, ' + FORMULES[k].name + ' x' + cart[k] + ' : ' + money(cart[k] * PRIX));
    });
    lines.push('', 'Total : ' + money(total()));
    lines.push('Paiement : ' + data.pay);
    lines.push('', 'Nom : ' + data.name);
    lines.push('Téléphone : ' + data.tel);
    lines.push('Livraison : ' + data.addr);
    return lines.join('\n');
  }

  function setMsg(text, isError) {
    els.msg.textContent = text;
    els.msg.classList.toggle('is-error', !!isError);
  }

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = validate();
    if (!data) { setMsg('Complétez les champs signalés avant d’envoyer.', true); return; }

    if (!WHATSAPP) {
      setMsg('Numéro WhatsApp de la boutique non configuré. Renseignez la variable WHATSAPP en haut du script, puis réessayez. En attendant, utilisez « Copier le récapitulatif ».', true);
      return;
    }

    var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(summary(data));
    window.open(url, '_blank', 'noopener');
    setMsg('WhatsApp s’ouvre avec votre commande. Il ne reste qu’à appuyer sur envoyer.', false);
  });

  els.copy.addEventListener('click', function () {
    var data = validate();
    if (!data) { setMsg('Complétez les champs signalés avant de copier.', true); return; }
    var text = summary(data);
    var done = function () { setMsg('Récapitulatif copié. Collez-le dans WhatsApp, SMS ou Messenger.', false); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { setMsg('Copie refusée par le navigateur.', true); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { setMsg('Copie refusée par le navigateur.', true); }
      document.body.removeChild(ta);
    }
  });

  /* Paiement en ligne : l'option et son bloc n'existent que si le lien est configure. */
  if (PAYMENT_LINK) {
    els.payOpt.hidden = false;
    els.payLink.href = PAYMENT_LINK;
  }
  els.form.addEventListener('change', function (e) {
    if (e.target.name === 'pay') syncPayBox();
  });
  syncPayBox();

  var initial = els.buyForm.querySelector('input[name="formule"]:checked');
  syncSwatches(initial ? initial.value : 'aker');

  render();
})();

