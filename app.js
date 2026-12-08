/* =========================================================================
   Lanterne — app.js
   Vanilla JS, no framework, no build step.
   Every feature is initialised only when its markup is present, so this single
   file is shared by every page. Everything lives inside one IIFE: no globals.
   ========================================================================= */
(function () {
  'use strict';

  /* -----------------------------------------------------------------------
     Simulated checkout switch.
     When SIMULATION is true the checkout runs a local, fake provisioning flow
     (no network, no charge). Set it to false and implement the server route to
     route through the real Stripe Checkout integration below.
     ----------------------------------------------------------------------- */
  var SIMULATION = true;

  /* -----------------------------------------------------------------------
     Pricing data. Amounts are in USD. The same instance features apply to
     every duration; only the duration and the price change.
     ----------------------------------------------------------------------- */
  var PLANS = {
    trial: {
      id: 'trial',
      name: 'Essai 24 h',
      price: 1,
      monthly: null,
      savings: null,
      badge: null,
      period: '24 h'
    },
    '1m': {
      id: '1m',
      name: '1 mois',
      price: 20,
      monthly: 20,
      savings: null,
      badge: null,
      period: 'mois'
    },
    '3m': {
      id: '3m',
      name: '3 mois',
      price: 50,
      monthly: 16.67,
      savings: '−17 %',
      badge: 'Remise progressive',
      period: '3 mois'
    },
    '12m': {
      id: '12m',
      name: '12 mois',
      price: 150,
      monthly: 12.5,
      savings: '−37,5 %',
      badge: 'Meilleure valeur',
      period: '12 mois'
    }
  };

  /* -----------------------------------------------------------------------
     Generic helpers
     ----------------------------------------------------------------------- */
  function toArray(list) {
    return Array.prototype.slice.call(list || []);
  }

  function normalize(str) {
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function formatMonthly(value) {
    return value.toFixed(2).replace('.', ',') + ' $/mois';
  }

  function planFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var value = params.get('plan');
    return Object.prototype.hasOwnProperty.call(PLANS, value) ? value : '1m';
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  var revealBitrate = function () {};

  /* -----------------------------------------------------------------------
     Form validation (shared by checkout and contact forms)
     Each input carries data-validate="<key>"; each message carries
     data-error-for="<key>". Errors are shown inline, in --danger, with an icon.
     ----------------------------------------------------------------------- */
  var VALIDATORS = {
    email: function (input) {
      return input.value.trim() !== '' && input.validity.valid;
    },
    subdomain: function (input) {
      return /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(input.value.trim());
    },
    cgu: function (input) {
      return input.checked;
    },
    rights: function (input) {
      return input.checked;
    },
    name: function (input) {
      return input.value.trim().length > 0;
    },
    subject: function (input) {
      return input.value !== '';
    },
    message: function (input) {
      return input.value.trim().length >= 20;
    }
  };

  function setFieldError(form, input, key, invalid) {
    if (invalid) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    var error = form.querySelector('[data-error-for="' + key + '"]');
    if (error) {
      error.classList.toggle('is-visible', invalid);
    }
  }

  function clearFormErrors(form) {
    toArray(form.querySelectorAll('[data-validate]')).forEach(function (input) {
      input.removeAttribute('aria-invalid');
    });
    toArray(form.querySelectorAll('[data-error-for]')).forEach(function (error) {
      error.classList.remove('is-visible');
    });
  }

  function validateForm(form) {
    var fields = toArray(form.querySelectorAll('[data-validate]'));
    var firstInvalid = null;
    fields.forEach(function (input) {
      var key = input.getAttribute('data-validate');
      var check = VALIDATORS[key];
      var valid = check ? check(input) : true;
      setFieldError(form, input, key, !valid);
      if (!valid && !firstInvalid) {
        firstInvalid = input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function attachLiveClearing(form) {
    function handler(event) {
      var input = event.target.closest
        ? event.target.closest('[data-validate]')
        : null;
      if (!input) {
        return;
      }
      var key = input.getAttribute('data-validate');
      var check = VALIDATORS[key];
      if (
        input.getAttribute('aria-invalid') === 'true' &&
        check &&
        check(input)
      ) {
        setFieldError(form, input, key, false);
      }
    }
    form.addEventListener('input', handler);
    form.addEventListener('change', handler);
  }

  /* -----------------------------------------------------------------------
     Real Stripe Checkout integration point (kept for reference).

     While SIMULATION is true this is never called. In production:
       - the browser posts only the plan id and the chosen subdomain;
       - the server maps the plan id to a Stripe Price ID and creates the
         Checkout Session — prices live server-side, never trust client amounts;
       - the server replies { url } and we redirect the browser to Stripe.

     The <email> value may be forwarded for prefilling, but the authoritative
     price, currency and product always come from the Stripe Price ID.
     ----------------------------------------------------------------------- */
  function startStripeCheckout(order) {
    return fetch('/api/checkout-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan: order.planId,
        subdomain: order.subdomain,
        email: order.email
      })
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('La session de paiement n’a pas pu être créée.');
        }
        return response.json();
      })
      .then(function (data) {
        if (!data || !data.url) {
          throw new Error('URL de paiement manquante.');
        }
        window.location.assign(data.url);
      });
  }

  /* -----------------------------------------------------------------------
     Mobile navigation
     ----------------------------------------------------------------------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    if (!toggle) {
      return;
    }
    var nav = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!nav) {
      return;
    }

    function closeNav(refocus) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (refocus) {
        toggle.focus();
      }
    }

    function openNav() {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    }

    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') {
        closeNav(false);
      } else {
        openNav();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav(true);
      }
    });

    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (
        link &&
        window.matchMedia('(max-width: 899px)').matches &&
        nav.classList.contains('is-open')
      ) {
        closeNav(false);
      }
    });
  }

  /* -----------------------------------------------------------------------
     Footer year
     ----------------------------------------------------------------------- */
  function initYear() {
    var year = String(new Date().getFullYear());
    toArray(document.querySelectorAll('[data-year]')).forEach(function (el) {
      el.textContent = year;
    });
  }

  /* -----------------------------------------------------------------------
     Bitrate bars
     Default state (no JS / reduced motion) = fully drawn. JavaScript arms the
     animation only when motion is allowed, then grows the bars when the chart
     enters the viewport.
     ----------------------------------------------------------------------- */
  function initBitrate() {
    var figures = toArray(document.querySelectorAll('.bitrate'));
    if (!figures.length || prefersReducedMotion() || !('IntersectionObserver' in window)) {
      return;
    }

    figures.forEach(function (figure) {
      figure.classList.add('is-armed');
    });

    // Vérification de position au défilement : un défilement rapide ne doit
    // jamais laisser un tube vide. Une figure dans un onglet caché
    // (hauteur nulle) attend que son onglet s'ouvre (revealBitrate).
    var pending = figures.slice();
    var ticking = false;
    function check() {
      ticking = false;
      var limit = window.innerHeight * 0.85;
      pending = pending.filter(function (figure) {
        var rect = figure.getBoundingClientRect();
        if (rect.height > 0 && rect.top < limit) {
          figure.classList.add('is-drawn');
          return false;
        }
        return true;
      });
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(check);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    revealBitrate = function (root) {
      toArray(root.querySelectorAll('.bitrate')).forEach(function (figure) {
        figure.classList.add('is-drawn');
        pending = pending.filter(function (item) {
          return item !== figure;
        });
      });
    };

    check();
  }

  /* -----------------------------------------------------------------------
     Accessible tabs (quality comparison)
     Without JS every panel is visible. JS activates one panel at a time with
     roving tabindex, ArrowLeft/ArrowRight/Home/End, aria-selected and
     aria-controls.
     ----------------------------------------------------------------------- */
  function initTabs() {
    toArray(document.querySelectorAll('[data-tabs]')).forEach(function (root) {
      var tablist = root.querySelector('[role="tablist"]');
      if (!tablist) {
        return;
      }
      var tabs = toArray(tablist.querySelectorAll('[role="tab"]'));
      if (!tabs.length) {
        return;
      }
      var panels = tabs.map(function (tab) {
        return document.getElementById(tab.getAttribute('aria-controls'));
      });

      function activate(index, moveFocus, reveal) {
        tabs.forEach(function (tab, i) {
          var selected = i === index;
          tab.setAttribute('aria-selected', selected ? 'true' : 'false');
          tab.tabIndex = selected ? 0 : -1;
          if (panels[i]) {
            panels[i].hidden = !selected;
          }
        });
        if (reveal && panels[index]) {
          void panels[index].offsetWidth;
          revealBitrate(panels[index]);
        }
        if (moveFocus) {
          tabs[index].focus();
        }
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener('click', function () {
          activate(index, false, true);
        });
        tab.addEventListener('keydown', function (event) {
          var next = null;
          if (event.key === 'ArrowRight') {
            next = (index + 1) % tabs.length;
          } else if (event.key === 'ArrowLeft') {
            next = (index - 1 + tabs.length) % tabs.length;
          } else if (event.key === 'Home') {
            next = 0;
          } else if (event.key === 'End') {
            next = tabs.length - 1;
          }
          if (next !== null) {
            event.preventDefault();
            activate(next, true, true);
          }
        });
      });

      var initial = 0;
      for (var i = 0; i < tabs.length; i += 1) {
        if (tabs[i].getAttribute('aria-selected') === 'true') {
          initial = i;
          break;
        }
      }
      activate(initial, false);
    });
  }

  /* -----------------------------------------------------------------------
     Demo library: search + format filter chips + live count + empty state
     ----------------------------------------------------------------------- */
  function initLibrary() {
    toArray(document.querySelectorAll('[data-library]')).forEach(function (root) {
      var search = root.querySelector('#library-search');
      var chips = toArray(root.querySelectorAll('.chip'));
      var tiles = toArray(root.querySelectorAll('.tile'));
      var countEl = root.querySelector('[data-count]');
      var emptyEl = root.querySelector('[data-library-empty]');
      var activeFilter = 'all';

      function apply() {
        var query = normalize(search ? search.value.trim() : '');
        var visible = 0;
        tiles.forEach(function (tile) {
          var category = tile.getAttribute('data-category');
          var text = normalize(tile.textContent);
          var matchCategory = activeFilter === 'all' || category === activeFilter;
          var matchText = !query || text.indexOf(query) !== -1;
          var show = matchCategory && matchText;
          tile.hidden = !show;
          if (show) {
            visible += 1;
          }
        });
        if (countEl) {
          countEl.textContent = String(visible);
        }
        if (emptyEl) {
          emptyEl.hidden = visible !== 0;
        }
      }

      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          activeFilter = chip.getAttribute('data-filter') || 'all';
          chips.forEach(function (other) {
            other.setAttribute(
              'aria-pressed',
              other === chip ? 'true' : 'false'
            );
          });
          apply();
        });
      });

      if (search) {
        search.addEventListener('input', apply);
      }

      apply();
    });
  }

  /* -----------------------------------------------------------------------
     Pricing page: duration selector + live order summary + checkout dialog
     ----------------------------------------------------------------------- */
  function initPricing() {
    var selector = document.querySelector('[data-plan-selector]');
    if (!selector) {
      return;
    }

    var radios = toArray(selector.querySelectorAll('input[name="plan"]'));
    var nameEl = document.querySelector('[data-order-name]');
    var priceEl = document.querySelector('[data-order-price]');
    var monthlyEl = document.querySelector('[data-order-monthly]');
    var savingsEl = document.querySelector('[data-order-savings]');
    var badgeEl = document.querySelector('[data-order-badge]');
    var ctaEl = document.querySelector('[data-checkout-trigger]');

    var current = planFromQuery();
    var initialRadio = null;
    radios.forEach(function (radio) {
      if (radio.value === current) {
        initialRadio = radio;
      }
    });
    if (!initialRadio) {
      current = '1m';
      radios.forEach(function (radio) {
        if (radio.value === current) {
          initialRadio = radio;
        }
      });
    }
    if (initialRadio) {
      initialRadio.checked = true;
    }

    function renderSummary() {
      var plan = PLANS[current] || PLANS['1m'];
      if (nameEl) {
        nameEl.textContent = plan.name;
      }
      if (priceEl) {
        priceEl.textContent = plan.price + ' $';
      }
      if (monthlyEl) {
        monthlyEl.textContent =
          plan.monthly === null ? '—' : formatMonthly(plan.monthly);
      }
      if (savingsEl) {
        savingsEl.textContent = plan.savings === null ? '—' : plan.savings;
      }
      if (badgeEl) {
        if (plan.badge) {
          badgeEl.textContent = plan.badge;
          badgeEl.hidden = false;
        } else {
          badgeEl.textContent = '';
          badgeEl.hidden = true;
        }
      }
      if (ctaEl) {
        ctaEl.textContent = 'Commander — ' + plan.price + ' $';
      }
    }

    radios.forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) {
          return;
        }
        current = radio.value;
        renderSummary();
        updateRecap();
      });
    });

    renderSummary();

    /* --- Checkout dialog ------------------------------------------------ */
    var dialog = document.getElementById('checkout-dialog');
    var trigger = document.querySelector('[data-checkout-trigger]');
    if (!dialog || !trigger) {
      return;
    }

    var form = dialog.querySelector('#checkout-form');
    var payButton = dialog.querySelector('[data-pay-button]');
    var recapName = dialog.querySelector('[data-recap-name]');
    var recapPrice = dialog.querySelector('[data-recap-price]');
    var subdomainInput = dialog.querySelector('#ck-subdomain');
    var subdomainPreview = dialog.querySelector('[data-subdomain-preview]');
    var checkoutError = dialog.querySelector('[data-checkout-error]');
    var lastTrigger = null;

    function updateRecap() {
      var plan = PLANS[current] || PLANS['1m'];
      if (recapName) {
        recapName.textContent = plan.name;
      }
      if (recapPrice) {
        recapPrice.textContent = plan.price + ' $';
      }
      if (payButton) {
        payButton.textContent = 'Payer ' + plan.price + ' $';
      }
      updateSubdomainPreview();
    }

    function updateSubdomainPreview() {
      if (!subdomainInput || !subdomainPreview) {
        return;
      }
      var value = subdomainInput.value.trim();
      subdomainPreview.textContent = '';
      var name = document.createElement('span');
      if (value) {
        name.textContent = value;
      } else {
        name.className = 'placeholder';
        name.textContent = '<nom>';
      }
      subdomainPreview.appendChild(name);
      subdomainPreview.appendChild(
        document.createTextNode('.lanterne.example')
      );
    }

    function resetCheckout() {
      if (form) {
        form.reset();
        clearFormErrors(form);
      }
      var step1 = dialog.querySelector('[data-step="1"]');
      var step2 = dialog.querySelector('[data-step="2"]');
      var success = dialog.querySelector('[data-success]');
      if (step1) {
        step1.hidden = false;
      }
      if (step2) {
        step2.hidden = true;
      }
      if (success) {
        success.hidden = true;
      }
      toArray(dialog.querySelectorAll('[data-provision] li')).forEach(
        function (line) {
          line.classList.remove('is-done');
        }
      );
      if (checkoutError) {
        checkoutError.classList.remove('is-visible');
        checkoutError.textContent = '';
      }
      if (payButton) {
        payButton.disabled = false;
        payButton.removeAttribute('aria-busy');
      }
      updateRecap();
    }

    function openCheckout() {
      lastTrigger = trigger;
      resetCheckout();
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      var firstField = dialog.querySelector('#ck-email');
      if (firstField) {
        window.setTimeout(function () {
          firstField.focus();
        }, 40);
      }
    }

    trigger.addEventListener('click', openCheckout);

    toArray(dialog.querySelectorAll('[data-close-dialog]')).forEach(
      function (button) {
        button.addEventListener('click', function () {
          if (typeof dialog.close === 'function') {
            dialog.close();
          } else {
            dialog.removeAttribute('open');
          }
        });
      }
    );

    dialog.addEventListener('close', function () {
      if (lastTrigger) {
        lastTrigger.focus();
      }
    });

    if (subdomainInput) {
      subdomainInput.addEventListener('input', updateSubdomainPreview);
    }

    if (form) {
      attachLiveClearing(form);

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (checkoutError) {
          checkoutError.classList.remove('is-visible');
        }
        if (!validateForm(form)) {
          return;
        }

        var plan = PLANS[current] || PLANS['1m'];
        var order = {
          planId: current,
          price: plan.price,
          email: form.querySelector('#ck-email').value.trim(),
          subdomain: form.querySelector('#ck-subdomain').value.trim()
        };

        if (payButton) {
          payButton.setAttribute('aria-busy', 'true');
          payButton.disabled = true;
          payButton.textContent = 'Traitement…';
        }

        if (SIMULATION) {
          window.setTimeout(function () {
            runProvisioning(order.subdomain);
          }, 1200);
        } else {
          startStripeCheckout(order).catch(function (error) {
            if (payButton) {
              payButton.disabled = false;
              payButton.removeAttribute('aria-busy');
              payButton.textContent = 'Payer ' + order.price + ' $';
            }
            if (checkoutError) {
              checkoutError.textContent =
                error.message || 'Une erreur est survenue. Réessayez.';
              checkoutError.classList.add('is-visible');
            }
          });
        }
      });
    }

    function runProvisioning(subdomain) {
      var step1 = dialog.querySelector('[data-step="1"]');
      var step2 = dialog.querySelector('[data-step="2"]');
      var lines = toArray(dialog.querySelectorAll('[data-provision] li'));
      var success = dialog.querySelector('[data-success]');
      var urlEl = dialog.querySelector('[data-instance-url]');
      if (urlEl) {
        urlEl.textContent = 'https://' + subdomain + '.lanterne.example';
      }
      if (step1) {
        step1.hidden = true;
      }
      if (step2) {
        step2.hidden = false;
      }
      lines.forEach(function (line) {
        line.classList.remove('is-done');
      });
      if (success) {
        success.hidden = true;
      }

      function finish() {
        if (success) {
          success.hidden = false;
          document.dispatchEvent(new CustomEvent('lanterne:celebrate'));
          var closeButton = success.querySelector('[data-close-dialog]');
          if (closeButton) {
            closeButton.focus();
          }
        }
      }

      if (prefersReducedMotion()) {
        lines.forEach(function (line) {
          line.classList.add('is-done');
        });
        finish();
        return;
      }

      lines.forEach(function (line, index) {
        window.setTimeout(function () {
          line.classList.add('is-done');
        }, (index + 1) * 900);
      });
      window.setTimeout(finish, lines.length * 900 + 300);
    }
  }

  /* -----------------------------------------------------------------------
     Contact form: inline validation + simulated success (no network)
     ----------------------------------------------------------------------- */
  function initContact() {
    var form = document.querySelector('[data-contact-form]');
    if (!form) {
      return;
    }
    var success = document.querySelector('[data-contact-success]');
    var resetButton = document.querySelector('[data-contact-reset]');

    attachLiveClearing(form);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validateForm(form)) {
        return;
      }
      form.reset();
      clearFormErrors(form);
      form.hidden = true;
      if (success) {
        success.classList.add('is-visible');
        success.setAttribute('tabindex', '-1');
        success.focus();
      }
    });

    if (resetButton) {
      resetButton.addEventListener('click', function () {
        form.hidden = false;
        if (success) {
          success.classList.remove('is-visible');
        }
        var firstField = form.querySelector('[data-validate]');
        if (firstField) {
          firstField.focus();
        }
      });
    }
  }

  /* -----------------------------------------------------------------------
     Effets « soirée de première »
     Tout est décoratif : la page reste complète et utilisable sans eux.
     La classe .motion (posée dans le <head>) n'existe que si le visiteur
     n'a pas demandé à réduire les animations.
     ----------------------------------------------------------------------- */
  var motionOn = document.documentElement.classList.contains('motion') && !prefersReducedMotion();

  // En-tête : fond plein dès qu'on quitte le haut de page
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) {
      return;
    }
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  // Apparitions à ressort au défilement
  function initReveal() {
    var items = toArray(document.querySelectorAll('[data-reveal]'));
    if (!items.length) {
      return;
    }
    if (!motionOn || !('IntersectionObserver' in window)) {
      items.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }
    // Vérification de position plutôt qu'IntersectionObserver : un défilement
    // rapide ou un saut d'ancre ne doit jamais laisser un bloc invisible.
    // Tout ce qui est au-dessus du bas de l'écran (déjà dépassé compris) apparaît.
    var pending = items.slice();
    var ticking = false;
    function check() {
      ticking = false;
      var limit = window.innerHeight * 0.9;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add('is-visible');
          return false;
        }
        return true;
      });
      if (!pending.length) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(check);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
  }

  // Parallaxe des objets flottants du héros (suit le pointeur)
  function initParallax() {
    var hero = document.querySelector('[data-parallax]');
    var layer = hero && hero.querySelector('.floaters');
    if (!layer || !motionOn || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    var frame = 0;
    hero.addEventListener('pointermove', function (event) {
      if (frame) {
        return;
      }
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        var rect = hero.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        layer.style.setProperty('--mx', x.toFixed(3));
        layer.style.setProperty('--my', y.toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', function () {
      layer.style.setProperty('--mx', '0');
      layer.style.setProperty('--my', '0');
    });
  }

  // Affiches qui s'inclinent sous le pointeur, avec reflet
  function initTilt() {
    if (!motionOn || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    toArray(document.querySelectorAll('.tile')).forEach(function (tile) {
      tile.addEventListener('pointermove', function (event) {
        var rect = tile.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        tile.classList.add('is-tilting');
        tile.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
        tile.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
        tile.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        tile.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      tile.addEventListener('pointerleave', function () {
        tile.classList.remove('is-tilting');
        tile.style.setProperty('--rx', '0deg');
        tile.style.setProperty('--ry', '0deg');
      });
    });
  }

  // Comparateur d'image : le curseur natif (clavier compris) pilote --pos
  function initCompare() {
    toArray(document.querySelectorAll('[data-compare]')).forEach(function (root) {
      var range = root.querySelector('input[type="range"]');
      if (!range) {
        return;
      }
      function update() {
        root.style.setProperty('--pos', range.value + '%');
      }
      range.addEventListener('input', update);
      update();

      range.addEventListener('pointerdown', function () {
        root.dataset.touched = '1';
      });
      range.addEventListener('keydown', function () {
        root.dataset.touched = '1';
      });

      // Petit va-et-vient d'invitation la première fois qu'il apparaît
      if (!motionOn || !('IntersectionObserver' in window)) {
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) {
          return;
        }
        io.disconnect();
        var start = null;
        function step(ts) {
          if (root.dataset.touched) {
            return;
          }
          if (start === null) {
            start = ts;
          }
          var t = (ts - start) / 1600;
          if (t >= 1) {
            range.value = 50;
            update();
            return;
          }
          range.value = (50 + Math.sin(t * Math.PI * 2) * 18 * (1 - t)).toFixed(1);
          update();
          window.requestAnimationFrame(step);
        }
        window.requestAnimationFrame(step);
      }, { threshold: 0.6 });
      io.observe(root);
    });
  }

  // Prix qui « rebondit » quand on change de billet
  function initPriceBump() {
    var price = document.querySelector('[data-order-price]');
    var selector = document.querySelector('[data-plan-selector]');
    if (!price || !selector || !motionOn) {
      return;
    }
    selector.addEventListener('change', function () {
      price.classList.remove('is-bump');
      void price.offsetWidth;
      price.classList.add('is-bump');
    });
  }

  // Confettis bonbon et or, déclenchés par l'événement 'lanterne:celebrate'
  function celebrate() {
    if (!motionOn) {
      return;
    }
    var canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    // Dans un <dialog> modal, seul son contenu est au premier plan
    var host = document.querySelector('dialog[open]') || document.body;
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = (canvas.width = window.innerWidth * dpr);
    var h = (canvas.height = window.innerHeight * dpr);
    var colors = ['#ffcf4a', '#ff5fa2', '#a66bff', '#4fe0b4', '#5cc2ff', '#ff7a52', '#fff3c4'];
    var pieces = [];
    for (var i = 0; i < 160; i += 1) {
      pieces.push({
        x: w / 2 + (Math.random() - 0.5) * w * 0.2,
        y: h * 0.55,
        vx: (Math.random() - 0.5) * 22 * dpr,
        vy: -(Math.random() * 20 + 12) * dpr,
        r: (Math.random() * 6 + 4) * dpr,
        a: Math.random() * Math.PI,
        va: (Math.random() - 0.5) * 0.4,
        c: colors[i % colors.length],
        round: Math.random() < 0.35
      });
    }
    var start = performance.now();
    function frame(now) {
      var elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      pieces.forEach(function (p) {
        p.vy += 0.55 * dpr;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.globalAlpha = Math.max(0, 1 - elapsed / 2600);
        ctx.fillStyle = p.c;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
        }
        ctx.restore();
      });
      if (elapsed < 2600) {
        window.requestAnimationFrame(frame);
      } else {
        canvas.remove();
      }
    }
    window.requestAnimationFrame(frame);
  }

  /* -----------------------------------------------------------------------
     Boot
     ----------------------------------------------------------------------- */
  function boot() {
    initNav();
    initYear();
    initBitrate();
    initTabs();
    initLibrary();
    initPricing();
    initContact();
    initHeader();
    initReveal();
    initParallax();
    initTilt();
    initCompare();
    initPriceBump();
    document.addEventListener('lanterne:celebrate', celebrate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
