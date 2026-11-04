/* RKFIRE page interactions (jQuery). Pure logic lives in rk-core.js (window.RK).
 *
 * Markup contracts:
 *  - Sticky header:  .rk-header
 *  - Tabs:           [data-rk-tabs] > [role=tab][aria-controls] + [role=tabpanel]
 *  - Filters:        [data-rk-filterable] containing .rk-filter-btn[data-filter-key][data-filter-value],
 *                    [data-rk-item][data-<key>="v1 v2"], .rk-empty, [data-rk-filter-status]
 *  - Fields:         input/select/textarea[data-rules="required phone email"] + #<id>-error
 *  - Simple forms:   form[data-rk-form="simple"] followed by .rk-form-success[hidden]
 *  - Quote wizard:   form#rk-quote > fieldset[data-step], [data-rk-next], [data-rk-back], .rk-wizard__steps li
 *  - Mobile menu:    .rk-mnav__toggle[data-bs-target] (gets .active from the build) + .rk-mnav__sub a[href]
 *  - Scroll reveal:  no markup needed; see the target list in initReveal()
 */
jQuery(function ($) {
  'use strict';

  var lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  var RK = window.RK;

  function initStickyHeader() {
    var $header = $('.rk-header');
    if (!$header.length) return;
    var update = function () { $header.toggleClass('is-scrolled', window.scrollY > 80); };
    $(window).on('scroll', update);
    update();
  }

  function initSystemTabs() {
    $('[data-rk-tabs]').each(function () {
      var $root = $(this);
      var $tabs = $root.find('[role="tab"]');

      function select($tab, focus) {
        $tabs.attr({ 'aria-selected': 'false', tabindex: '-1' });
        $root.find('[role="tabpanel"]').attr('hidden', true);
        $tab.attr({ 'aria-selected': 'true', tabindex: '0' });
        $('#' + $tab.attr('aria-controls')).removeAttr('hidden');
        if (focus) $tab.trigger('focus');
      }

      $tabs.on('click', function () { select($(this), false); });
      $tabs.on('keydown', function (e) {
        var i = $tabs.index(this);
        var map = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: $tabs.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        var next = (map[e.key] + $tabs.length) % $tabs.length;
        select($tabs.eq(next), true);
      });
    });
  }

  function initFilters() {
    $('[data-rk-filterable]').each(function () {
      var $root = $(this);
      var $items = $root.find('[data-rk-item]');
      var $empty = $root.find('.rk-empty');
      var $status = $root.find('[data-rk-filter-status]');
      var active = {};

      $root.find('.rk-filter-btn').each(function () {
        if ($(this).attr('aria-pressed') === 'true') active[$(this).data('filterKey')] = String($(this).data('filterValue'));
      });

      function apply() {
        var shown = 0;
        $items.each(function () {
          var item = {};
          Object.keys(active).forEach(function (key) { item[key] = this.getAttribute('data-' + key) || ''; }, this);
          var match = RK.matchesFilters(item, active);
          $(this).toggleClass('d-none', !match);
          if (match) shown++;
        });
        $empty.toggleClass('d-none', shown > 0).text(RK.t(lang, 'noResults'));
        $status.text(shown > 0 ? String(shown) : RK.t(lang, 'noResults'));
      }

      $root.on('click', '.rk-filter-btn', function () {
        var $btn = $(this);
        var key = $btn.data('filterKey');
        $root.find('.rk-filter-btn').filter(function () { return $(this).data('filterKey') === key; }).attr('aria-pressed', 'false');
        $btn.attr('aria-pressed', 'true');
        active[key] = String($btn.data('filterValue'));
        apply();
      });
      apply();
    });
  }

  function fieldsOf($scope) {
    return $scope.find('[data-rules]').map(function () {
      return { name: this.id, value: $(this).val(), rules: String($(this).data('rules')).split(/\s+/) };
    }).get();
  }

  function showErrors($scope, errors) {
    $scope.find('[data-rules]').each(function () {
      var error = errors[this.id];
      $(this).toggleClass('is-invalid', !!error).attr('aria-invalid', error ? 'true' : null);
      $('#' + this.id + '-error').text(error ? RK.t(lang, error) : '');
    });
    var first = Object.keys(errors)[0];
    if (first) $('#' + first).trigger('focus');
  }

  function showSuccess($form) {
    $form.attr('hidden', true);
    $form.next('.rk-form-success').text(RK.t(lang, 'sent')).removeAttr('hidden');
  }

  function initSimpleForms() {
    $('form[data-rk-form="simple"]').attr('novalidate', true).on('submit', function (e) {
      e.preventDefault();
      var $form = $(this);
      var result = RK.validateFields(fieldsOf($form));
      showErrors($form, result.errors);
      if (result.valid) showSuccess($form);
    });
  }

  function initQuoteWizard() {
    var $form = $('#rk-quote');
    if (!$form.length) return;
    var $steps = $form.find('fieldset[data-step]');
    var $indicators = $form.find('.rk-wizard__steps li');
    var current = 0;

    var product = RK.resolveProductParam(window.location.search, RK.PRODUCTS);
    var $product = $('#q-product');
    if (product && $product.find('option[value="' + product + '"]').length) {
      $product.val(product);
      $('#q-type').val('pump');
    }

    function show(index) {
      current = index;
      $steps.attr('hidden', true).eq(index).removeAttr('hidden');
      $indicators.each(function (i) {
        $(this).toggleClass('is-done', i < index).attr('aria-current', i === index ? 'step' : null);
      });
      $form.find('[data-rk-back]').toggleClass('invisible', index === 0);
      $form.find('[data-rk-next]').toggleClass('d-none', index === $steps.length - 1);
      $form.find('[type="submit"]').toggleClass('d-none', index !== $steps.length - 1);
    }

    function validateCurrent() {
      var $step = $steps.eq(current);
      var result = RK.validateFields(fieldsOf($step));
      showErrors($step, result.errors);
      return result.valid;
    }

    function next() {
      show(current + 1);
      $steps.eq(current).find('legend').attr('tabindex', '-1').trigger('focus');
    }

    $form.attr('novalidate', true);
    $form.on('click', '[data-rk-next]', function () {
      if (validateCurrent()) next();
    });
    $form.on('click', '[data-rk-back]', function () { show(current - 1); });
    // Enter in a field triggers an implicit submit on any step; only the last step may really submit.
    $form.on('submit', function (e) {
      e.preventDefault();
      var action = RK.wizardSubmitAction(current, $steps.length, validateCurrent());
      if (action === 'next') next();
      else if (action === 'submit') showSuccess($form);
    });
    show(0);
  }

  function initBrandsSlider() {
    var el = document.querySelector('.rk-brands .swiper');
    if (!el || !window.Swiper) return;
    // eslint-disable-next-line no-new
    new window.Swiper(el, {
      slidesPerView: 2.5,
      spaceBetween: 24,
      loop: true,
      autoplay: { delay: 2500, pauseOnMouseEnter: true, disableOnInteraction: false },
      breakpoints: { 576: { slidesPerView: 3.5 }, 992: { slidesPerView: 6 } }
    });
  }

  // Mobile menu: open the group that holds the current page, and mark the current sub-page link.
  function initMobileMenu() {
    var page = window.location.pathname.split('/').pop() || 'index.html';
    $('.rk-mnav__sub a').each(function () {
      if ($(this).attr('href') === page) $(this).attr('aria-current', 'page');
    });
    $('.rk-mnav__toggle.active').each(function () {
      $(this).removeClass('collapsed').attr('aria-expanded', 'true');
      $($(this).data('bsTarget')).addClass('show');
    });
  }

  // Scroll reveal. Only blocks that start below the fold are hidden, so nothing flashes and
  // above-the-fold content is never held back. Siblings in one group get a small stagger.
  function initReveal() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var targets = [
      '.rk-section-head', 'main .rk-eyebrow', 'main .rk-h2', 'main h2', '.rk-lead', '.rk-tri-rule',
      '.rk-product-card', '.rk-project-card', '.rk-service', '.rk-cert', '.rk-branch', '.rk-branch-list > div',
      '.rk-steps > li', '.rk-maint__list > li', '.rk-check-list > li', '.rk-col-block', '.rk-quote-block',
      '.rk-systems', '.rk-system-section', '.rk-form-box', '.rk-facts', '.rk-table-wrap', '.rk-filters',
      '.rk-logo-grid > div', '.rk-quote-cta .container > *', '.rk-footer .row > div',
      'main .row > [class*="col"] > p', 'main .row > [class*="col"] > h3',
      '.rk-media-frame', '.rk-gallery__main', '.rk-gallery__thumbs', '.rk-workshop > a', '.rk-map', '.rk-404'
    ].join(',');
    var zoom = '.rk-media-frame, .rk-gallery__main, .rk-workshop > a, .rk-map';
    var side = '.rk-maint__list > li, .rk-check-list > li, .rk-branch-list > div';
    var group = '.row, .rk-cat-grid, .rk-steps, .rk-maint__list, .rk-check-list, .rk-logo-grid, .rk-workshop, .rk-cols, .rk-branch-list, .rk-quote-cta .container';
    var fold = window.innerHeight * 0.95;
    var counts = new Map();

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });

    $(targets).each(function () {
      var el = this;
      if (el.closest('.rk-hero, .rk-page-header, .rk-header, .rk-offcanvas, .rk-reveal')) return;
      if (el.getBoundingClientRect().top < fold) return;
      var $group = $(el).parent().closest(group);
      var key = $group.length ? $group[0] : el.parentNode;
      var i = counts.get(key) || 0;
      counts.set(key, i + 1);
      el.style.setProperty('--rk-i', Math.min(i, 5));
      el.classList.add('rk-reveal');
      if (el.matches(zoom)) el.classList.add('rk-reveal--zoom');
      else if (el.matches(side)) el.classList.add('rk-reveal--side');
      // Once shown, drop the reveal classes so the element's own hover transitions apply again.
      el.addEventListener('transitionend', function done(e) {
        if (e.target !== el || e.propertyName !== 'opacity' || !el.classList.contains('is-in')) return;
        el.classList.remove('rk-reveal', 'rk-reveal--zoom', 'rk-reveal--side', 'is-in');
        el.style.removeProperty('--rk-i');
        el.removeEventListener('transitionend', done);
      });
      io.observe(el);
    });
  }

  function initGalleries() {
    if (!window.GLightbox || !document.querySelector('.glightbox')) return;
    window.GLightbox({ selector: '.glightbox' });
  }

  initStickyHeader();
  initSystemTabs();
  initFilters();
  initSimpleForms();
  initQuoteWizard();
  initBrandsSlider();
  initGalleries();
  initMobileMenu();
  initReveal();
});
