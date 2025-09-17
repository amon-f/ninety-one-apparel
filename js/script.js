/**
 * Main JavaScript file for Ninety Fashion E-commerce Website
 * 
 * This script handles all the interactive features of the website including:
 * - Shopping cart functionality (add/remove items, update quantities)
 * - Analytics tracking for user interactions
 * - Responsive navbar effects on scroll
 * - Hero carousel with dynamic CTAs
 * - Smooth scrolling for navigation
 */

$(document).ready(function() {
  /**
   * Analytics Helper
   * Tracks user interactions and sends them to Google Tag Manager (if available)
   * @param {string} name - Event name
   * @param {Object} payload - Additional event data
   * @param {number} debounceMs - Minimum time between identical events (in ms)
   */
  const _eventCooldowns = new Map();
  const hasConsent = () => {
    try { return (localStorage.getItem('analyticsConsent') || 'granted') === 'granted'; } catch (_) { return true; }
  };
  const trackEvent = (name, payload = {}, debounceMs = 300) => {
    const now = Date.now();
    const last = _eventCooldowns.get(name) || 0;
    if (now - last < debounceMs) return; // debounced
    _eventCooldowns.set(name, now);
    if (!hasConsent()) return;
    try {
      console.log('[analytics]', name, payload);
      if (window.dataLayer && Array.isArray(window.dataLayer)) {
        window.dataLayer.push({ event: name, ...payload });
      }
    } catch (_) {}
  };

  /**
   * Adds UTM parameters to a URL for tracking marketing campaigns
   * @param {string} url - The original URL
   * @param {Object} utm - UTM parameters to add
   * @returns {string} URL with UTM parameters
   */
  const addUtmToUrl = (url, utm) => {
    try {
      const u = new URL(url, window.location.origin);
      Object.entries(utm).forEach(([k, v]) => u.searchParams.set(k, v));
      return u.toString();
    } catch (_) { return url; }
  };
  /**
   * Shopping Cart State Management
   * Uses localStorage to persist cart data between page loads
   */
  let cart = [];

  /**
   * Saves the current cart state to localStorage
   */
  const saveCart = () => {
    try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (_) {}
  };
  /**
   * Loads cart data from localStorage
   */
  const loadCart = () => {
    try {
      const raw = localStorage.getItem('cart');
      cart = raw ? JSON.parse(raw) : [];
    } catch (_) { cart = []; }
  };
  /**
   * Formats a number as Kenyan Shillings
   * @param {number} num - The number to format
   * @returns {string} Formatted currency string
   */
  const formatCurrency = (num) => `KSh ${Number(num).toLocaleString('en-KE')}`;
  /**
   * Updates the cart counter in the navigation
   */
  const updateCartCount = () => {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    $("#cart-count").text(count);
  };
  /**
   * Calculates the subtotal of all items in the cart
   * @returns {number} Total price of all items
   */
  const computeSubtotal = () => cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  /**
   * Renders the cart UI with current cart items
   */
  const renderCart = () => {
    const $list = $("#cart-items");
    $list.empty();
    if (cart.length === 0) {
      $list.append('<li class="list-group-item text-center text-muted">Your cart is empty</li>');
    } else {
      cart.forEach((item, idx) => {
        const li = `
          <li class="list-group-item">
            <img src="${item.image}" alt="${item.name}">
            <div class="flex-grow-1 text-start">
              <div class="fw-semibold">${item.name}</div>
              <div class="small text-muted">${formatCurrency(item.price)}</div>
            </div>
            <div class="qty-controls btn-group" role="group" aria-label="Quantity">
              <button class="btn btn-outline-secondary btn-sm qty-decrease" data-index="${idx}">-</button>
              <span class="px-2">${item.quantity}</span>
              <button class="btn btn-outline-secondary btn-sm qty-increase" data-index="${idx}">+</button>
            </div>
            <button class="btn btn-outline-danger btn-sm ms-2 remove-item" data-index="${idx}"><i class="bi bi-trash"></i></button>
          </li>`;
        $list.append(li);
      });
    }
    $("#cart-subtotal").text(formatCurrency(computeSubtotal()));
    updateCartCount();
  };

  /**
   * Adds an item to the cart or increments its quantity if already present
   * @param {string} name - Product name
   * @param {number} price - Product price
   * @param {string} image - URL of the product image
   */
  const addToCart = (name, price, image) => {
    const existing = cart.find(i => i.name === name);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ name, price: Number(price), image, quantity: 1 });
    }
    saveCart();
    renderCart();
  };
  
  // Handle add to cart button clicks
  $(".add-to-cart").click(function() {
    const product = $(this).data("product");
    const price = $(this).data("price") || 0;
    const image = $(this).data("image") || "images/logo.png";
    addToCart(product, price, image);
    trackEvent('add_to_cart', { product, price });
  });

  /**
   * Event Delegation for Cart Item Controls
   * Uses event delegation to handle dynamic elements in the cart
   */
  $(document).on('click', '.qty-increase', function(){
    const idx = Number($(this).data('index'));
    if (!Number.isNaN(idx)) { cart[idx].quantity += 1; saveCart(); renderCart(); }
  });
  $(document).on('click', '.qty-decrease', function(){
    const idx = Number($(this).data('index'));
    if (!Number.isNaN(idx)) {
      cart[idx].quantity -= 1;
      if (cart[idx].quantity <= 0) cart.splice(idx, 1);
      saveCart(); renderCart();
    }
  });
  $(document).on('click', '.remove-item', function(){
    const idx = Number($(this).data('index'));
    if (!Number.isNaN(idx)) { cart.splice(idx, 1); saveCart(); renderCart(); }
  });

  // Initialize cart from localStorage and render it
  loadCart();
  renderCart();

  /**
   * Track when user clicks the checkout button
   * Logs the subtotal and item count to analytics
   */
  $(document).on('click', '#checkout-btn', function(){
    trackEvent('checkout_click', {
      subtotal: computeSubtotal(),
      items: cart.reduce((sum, it) => sum + it.quantity, 0)
    });
  });

  /**
   * Track when the mini cart is opened
   * Logs the number of items in the cart
   */
  const miniCart = document.getElementById('miniCart');
  if (miniCart) {
    let _lastFocus = null;
    // Remember trigger focus when opening via the nav cart
    $('#nav-cart').on('click', function(){ _lastFocus = this; });
    miniCart.addEventListener('shown.bs.offcanvas', function(){
      trackEvent('mini_cart_open', { items: cart.reduce((s,i)=>s+i.quantity,0) });
    });
    miniCart.addEventListener('hidden.bs.offcanvas', function(){
      // Return focus to the element that opened the cart
      if (_lastFocus && typeof _lastFocus.focus === 'function') { try { _lastFocus.focus(); } catch(_) {} }
    });
  }

  /**
   * Smooth scrolling for hero category CTAs
   * Scrolls to the target section with an offset for the fixed navbar
   */
  $(".hero-ctas a").on("click", function(e){
    const categoryId = $(this).data("category");
    if (categoryId) {
      const $target = $("#" + categoryId);
      if ($target.length) {
        e.preventDefault();
        $("html, body").animate({ scrollTop: $target.offset().top - 80 }, 500);
      }
    }
  });

  /**
   * Navbar Effects
   * Adds/removes a shadow and changes background on scroll
   */
  const $navbar = $(".navbar");
  const toggleNavbarTint = () => {
    if (window.scrollY > 10) {
      $navbar.addClass("navbar-scrolled");
    } else {
      $navbar.removeClass("navbar-scrolled");
    }
  };
  toggleNavbarTint();
  $(window).on("scroll", toggleNavbarTint);

  // Animated navigation underline that follows the active/hovered link
  const $nav = $(".navbar .navbar-nav");
  if ($nav.length) {
    $nav.css('position', 'relative');
    const $underline = $('<span class="nav-underline" aria-hidden="true"></span>');
    $nav.append($underline);
    const $brand = $('.navbar .navbar-brand');
    const $toggler = $('.navbar-toggler[data-bs-target="#navbarNav"]');

    const moveUnderlineTo = ($link) => {
      if (!$link || !$link.length) return;
      const navRect = $nav[0].getBoundingClientRect();
      const linkRect = $link[0].getBoundingClientRect();
      const left = linkRect.left - navRect.left;
      const width = linkRect.width;
      $underline.css({ transform: `translateX(${left}px)`, width: `${width}px` });
      $nav.find('.nav-link.active').removeClass('active');
      $nav.find('.nav-link[aria-current="page"]').removeAttr('aria-current');
      $link.addClass('active');
      $link.attr('aria-current', 'page');
    };

    // Initialize on first visible link
    const $initial = $nav.find('> .nav-item > .nav-link[href^="#"]:first');
    if ($initial.length) moveUnderlineTo($initial);

    // Hover animation
    $nav.on('mouseenter', '> .nav-item > .nav-link', function(){ moveUnderlineTo($(this)); });
    // Keyboard focus support
    $nav.on('focusin', '> .nav-item > .nav-link', function(){ moveUnderlineTo($(this)); });
    // Keep underline on the clicked/active link
    $nav.on('click', '> .nav-item > .nav-link', function(e){
      const $link = $(this);
      const href = $link.attr('href') || '';
      // Smooth-scroll to anchors within the page with navbar offset
      if (href.startsWith('#') && href.length > 1) {
        const $target = $(href);
        if ($target.length) {
          e.preventDefault();
          const navHeight = $('.navbar').outerHeight() || 80;
          const top = $target.offset().top - navHeight - 8; // small extra gap
          const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (prefersReduced) {
            window.scrollTo({ top });
            history.replaceState(null, '', href);
            setTimeout(() => moveUnderlineTo($link), 10);
          } else {
            $('html, body').stop().animate({ scrollTop: top }, 450, 'swing', function(){
              // Update hash without jumping
              history.replaceState(null, '', href);
              // Nudge underline into place after layout settles
              setTimeout(() => moveUnderlineTo($link), 10);
            });
          }
        }
      }
      // Collapse mobile nav after selection
      const $collapsible = $('#navbarNav');
      if ($collapsible.is(':visible') && $collapsible.hasClass('show')) {
        const bsCollapse = bootstrap.Collapse.getOrCreateInstance($collapsible[0]);
        bsCollapse.hide();
      }
      moveUnderlineTo($link);
    });

    // Reposition underline on resize and when navbar collapses/expands
    const repositionUnderline = () => {
      const $active = $nav.find('.nav-link.active:visible').first();
      if ($active.length) {
        moveUnderlineTo($active);
      } else {
        const $first = $nav.find('> .nav-item > .nav-link:visible').first();
        if ($first.length) moveUnderlineTo($first);
      }
    };
    // Throttle resize using requestAnimationFrame
    let _rafId = null;
    const _requestReposition = () => {
      if (_rafId) return;
      _rafId = requestAnimationFrame(() => { _rafId = null; repositionUnderline(); });
    };
    $(window).on('resize', _requestReposition);
    $('#navbarNav')
      .on('shown.bs.collapse', function(){
        repositionUnderline();
        if ($toggler.length) $toggler.attr('aria-expanded', 'true');
        // Hide sticky shop when menu is open
        $('.sticky-shop-cta').removeClass('show');
      })
      .on('hidden.bs.collapse', function(){
        repositionUnderline();
        if ($toggler.length) $toggler.attr('aria-expanded', 'false');
      });

    // Align underline once all assets are laid out
    $(window).on('load', () => {
      setTimeout(repositionUnderline, 50);
    });

    // If the page loads with a hash, scroll to it with offset
    if (window.location.hash && window.location.hash.length > 1) {
      const $target = $(window.location.hash);
      if ($target.length) {
        const navHeight = $('.navbar').outerHeight() || 80;
        const top = $target.offset().top - navHeight - 8;
        $('html, body').stop().animate({ scrollTop: top }, 0);
        const $link = $nav.find(`.nav-link[href="${window.location.hash}"]`);
        if ($link.length) moveUnderlineTo($link);
      }
    }

    // Active section tracking via IntersectionObserver
    const sectionIds = $nav.find('.nav-link[href^="#"]').map(function(){ return $(this).attr('href'); }).get();
    const sections = sectionIds.map(id => document.querySelector(id)).filter(Boolean);
    if (sections.length > 0) {
      const observer = new IntersectionObserver((entries) => {
        // Pick the most visible entry
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const id = '#' + visible.target.id;
          const $link = $nav.find(`.nav-link[href="${id}"]`);
          if ($link.length) moveUnderlineTo($link);
        }
      }, { rootMargin: '-30% 0px -60% 0px', threshold: [0, 0.2, 0.5, 0.8, 1] });
      sections.forEach(sec => observer.observe(sec));
    } else {
      // No sections on this page (e.g., checkout). Hide underline to avoid stray bar
      $underline.addClass('hidden');
    }

    // Hide underline and highlight brand when at the very top
    const syncTopState = () => {
      const nearTop = window.scrollY < 10;
      $underline.toggleClass('hidden', nearTop);
      $brand.toggleClass('brand-highlight', nearTop);
    };
    syncTopState();
    $(window).on('scroll', syncTopState);
    // Also attach a passive vanilla listener for performance
    window.addEventListener('scroll', syncTopState, { passive: true });
  }

  /**
   * Hero Overlay Effect
   * Adjusts the overlay opacity on scroll for better text readability
   */
  const $heroOverlay = $("#heroOverlay");
  const toggleOverlayOpacity = () => {
    if (window.scrollY > 20) {
      $heroOverlay.addClass('overlay-faded');
    } else {
      $heroOverlay.removeClass('overlay-faded');
    }
  };
  toggleOverlayOpacity();
  $(window).on('scroll', toggleOverlayOpacity);

  /**
   * Hero Carousel Configuration
   * Maps slide indices to their corresponding CTA text and target sections
   */
  const slideCtas = [
    { text: 'Shop Suits', href: '#official' },
    { text: 'Shop Semi-Casual', href: '#semi-casual' },
    { text: 'Shop Casual', href: '#casual' },
    { text: 'Shop Shoes', href: '#shoes' }
  ];
  // Slide-specific hero overlay content to ensure better fit and relevance
  const slideMeta = [
    { title: 'Boardroom-Ready Style', subtitle: 'Tailored suits and shirts for a sharp impression.', primary: { text: 'Shop Suits', href: '#official' }, secondary: { text: 'Explore Formal', href: '#official' } },
    { title: 'Smart Meets Relaxed', subtitle: 'Versatile shirts and chinos for work and after-hours.', primary: { text: 'Shop Semi-Casual', href: '#semi-casual' }, secondary: { text: 'See Shirts', href: '#semi-casual' } },
    { title: 'Weekend Essentials', subtitle: 'Comfort-first tees, jackets and denims.', primary: { text: 'Shop Casual', href: '#casual' }, secondary: { text: 'See Casual', href: '#casual' } },
    { title: 'Step Up Your Game', subtitle: 'Quality leather shoes built to last.', primary: { text: 'Shop Shoes', href: '#shoes' }, secondary: { text: 'See Footwear', href: '#shoes' } }
  ];
  const $heroTitle = $('.hero-overlay h1');
  const $heroSubtitle = $('.hero-overlay p.lead');
  const $secondaryCta = $('#heroSecondaryCta');
  const applySlideMeta = (index) => {
    const m = slideMeta[index] || slideMeta[0];
    if ($heroTitle.length) $heroTitle.text(m.title);
    if ($heroSubtitle.length) $heroSubtitle.text(m.subtitle);
    if ($primaryCta.length) $primaryCta.text(m.primary.text).attr('href', m.primary.href);
    if ($secondaryCta.length) $secondaryCta.text(m.secondary.text).attr('href', m.secondary.href);
  };
  const $primaryCta = $('#heroPrimaryCta');
  $('#heroCarousel').on('slide.bs.carousel', /**
   * Animation frame callback for smooth progress bar updates
   * @param {number} ts - Timestamp from requestAnimationFrame
   */
  function (e) {
    const nextIndex = e.to ?? $(e.relatedTarget).index();
    const cfg = slideCtas[nextIndex] || slideCtas[0];
    $primaryCta.text(cfg.text).attr('href', cfg.href);
    trackEvent('hero_slide_change', { index: nextIndex, cta_text: cfg.text });
    // Apply slide-specific overlay copy to improve fit
    applySlideMeta(nextIndex);
  });

  // Initialize hero overlay content based on the first/active slide
  applySlideMeta(0);

  /**
   * Hero CTA Click Tracking
   * Adds UTM parameters to outbound links and tracks clicks
   */
  const heroUtm = { utm_source: 'hero', utm_medium: 'carousel', utm_campaign: 'homepage' };
  $(document).on('click', '[data-analytics="hero-cta-primary"]', function(){
    const href = $(this).attr('href') || '';
    trackEvent('hero_cta_primary_click', { href, ...heroUtm });
    if (!href.startsWith('#')) {
      $(this).attr('href', addUtmToUrl(href, heroUtm));
    }
  });
  $(document).on('click', '[data-analytics="hero-cta-secondary"]', function(){
    const href = $(this).attr('href') || '';
    trackEvent('hero_cta_secondary_click', { href, ...heroUtm });
    if (!href.startsWith('#')) {
      $(this).attr('href', addUtmToUrl(href, heroUtm));
    }
  });
  $(document).on('click', '[data-analytics="slide-label"]', function(){
    const href = $(this).attr('href') || '';
    const category = $(this).data('category');
    trackEvent('hero_slide_label_click', { category, href, ...heroUtm });
    if (!href.startsWith('#')) {
      $(this).attr('href', addUtmToUrl(href, { ...heroUtm, utm_content: String(category || '') }));
    }
  });

  // Navbar search icon: open modal on small screens, otherwise scroll to hero search input and focus it
  $(document).on('click', '[data-nav-search]', function(e){
    e.preventDefault();
    const isSmall = window.innerWidth < 992; // Bootstrap lg breakpoint
    const $input = $('#search');
    if (isSmall || !$input.length) {
      const modalEl = document.getElementById('searchModal');
      if (modalEl && window.bootstrap) {
        const m = bootstrap.Modal.getOrCreateInstance(modalEl);
        m.show();
        setTimeout(() => { const mi = document.getElementById('modalSearchInput'); if (mi) mi.focus(); }, 200);
      }
      return;
    }
    const navHeight = $('.navbar').outerHeight() || 80;
    const top = $input.offset().top - navHeight - 8;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      window.scrollTo({ top });
      $input.trigger('focus');
    } else {
      $('html, body').stop().animate({ scrollTop: top }, 400, 'swing', function(){
        $input.trigger('focus');
      });
    }
  });

  /**
   * Carousel Auto-Advance with Progress Bar
   * Handles the progress bar animation and auto-advance functionality
   */
  const $carousel = $('#heroCarousel');
  const $progress = $('.carousel-progress-bar');
  let animationFrameId = null;
  let progressDuration = 5000; // 5 seconds per slide
  let startTs = null;
  let paused = false;
  let elapsedMs = 0;
  const intervalMs = 5000; // 5 seconds per slide

  /**
   * Resets the progress bar immediately without animation
   */
  const resetProgressImmediate = () => {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    startTs = null;
    elapsedMs = 0;
    $progress.css({ width: "0%" });
  };

  /**
   * Smoothly resets the progress bar with animation
   * @param {number} durationMs - Duration of the reset animation in milliseconds
   */
  const smoothResetProgress = (durationMs = 220) => {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    startTs = null;
    paused = false;
    // derive current width percent from inline style
    const currentWidthPct = parseFloat($progress[0].style.width) || 0;
    if (currentWidthPct <= 0) {
      resetProgressImmediate();
      return;
    }
    let startTime = null;
    const animateDown = (ts) => {
      if (startTime === null) startTime = ts;
      const t = Math.min(1, (ts - startTime) / durationMs);
      const pct = currentWidthPct * (1 - t);
      $progress.css({ width: `${pct}%` });
      if (t < 1) {
        requestAnimationFrame(animateDown);
      } else {
        resetProgressImmediate();
      }
    };
    requestAnimationFrame(animateDown);
  };

  /**
   * Animation frame callback for smooth progress bar updates
   * @param {number} ts - Timestamp from requestAnimationFrame
   */
  const tick = (ts) => {
    if (startTs === null) startTs = ts - elapsedMs;
    const progress = Math.min(1, (ts - startTs) / intervalMs);
    $progress.css({ width: `${progress * 100}%` });
    if (progress < 1 && !paused) {
      animationFrameId = requestAnimationFrame(tick);
    }
  };

  /**
   * Starts the progress bar animation
   */
  const startProgress = () => {
    resetProgressImmediate();
    paused = false;
    animationFrameId = requestAnimationFrame(tick);
  };

  /**
   * Pauses the progress bar animation
   */
  const pauseProgress = () => {
    paused = true;
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    // capture elapsed
    if (startTs !== null) {
      elapsedMs = performance.now() - startTs;
    }
  };

  /**
   * Resumes the progress bar animation from where it was paused
   */
  const resumeProgress = () => {
    if (!paused) return;
    paused = false;
    animationFrameId = requestAnimationFrame(tick);
  };

  // Initialize carousel with progress bar functionality
  // Handles both automatic advancement and user interactions
  $carousel.on('slide.bs.carousel', function () {
    // Smoothly reset when user navigates or auto-advances
    smoothResetProgress();
  });
  $carousel.on('slid.bs.carousel', function () {
    // Start fresh for the new slide
    startProgress();
  });

  // Pause carousel on hover for better user experience
  $carousel.on('mouseenter', function() {
    pauseProgress();
    $carousel.carousel('pause');
  });
  
  $carousel.on('mouseleave', function() {
    $carousel.carousel('cycle');
    resumeProgress();
  });
  
  // Initialize carousel with autoplay
  $carousel.carousel({
    interval: progressDuration,
    ride: 'carousel',
    wrap: true
  });
  
  // Start progress bar on page load
  startProgress();

  // Initialize carousel if it exists on the page
  if ($('#heroCarousel').length) {
    startProgress();
  }

  // Inject Back-to-top button and behavior
  const $backToTop = $('<button type="button" class="back-to-top" aria-label="Back to top"><i class="bi bi-arrow-up"></i></button>');
  $('body').append($backToTop);
  const toggleBackToTop = () => {
    if (window.scrollY > 400) {
      $backToTop.addClass('show');
    } else {
      $backToTop.removeClass('show');
    }
  };
  toggleBackToTop();
  $(window).on('scroll', toggleBackToTop);
  window.addEventListener('scroll', toggleBackToTop, { passive: true });
  $backToTop.on('click', function(){
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      window.scrollTo(0, 0);
    } else {
      $('html, body').stop().animate({ scrollTop: 0 }, 500, 'swing');
    }
  });

  // Inject Sticky Shop CTA
  const $stickyShop = $('<button type="button" class="sticky-shop-cta" aria-label="Shop"><i class="bi bi-bag me-1"></i><span>Shop</span></button>');
  $('body').append($stickyShop);
  // Keep sticky shop below the navbar height
  const updateNavOffset = () => {
    const nh = ($('.navbar').outerHeight() || 64) + 8; // small extra gap
    document.documentElement.style.setProperty('--nav-offset', nh + 'px');
  };
  updateNavOffset();
  $(window).on('resize', updateNavOffset);
  $('#navbarNav').on('shown.bs.collapse hidden.bs.collapse', updateNavOffset);
  const toggleStickyShop = () => {
    const heroBottom = $('.hero-section').height() || 300;
    const menuOpen = $('#navbarNav').hasClass('show');
    if (!menuOpen && window.scrollY > heroBottom * 0.4) {
      $stickyShop.addClass('show');
    } else {
      $stickyShop.removeClass('show');
    }
  };
  toggleStickyShop();
  $(window).on('scroll resize', toggleStickyShop);
  window.addEventListener('scroll', toggleStickyShop, { passive: true });
  $stickyShop.on('click', function(){
    const $target = $('#shop');
    if ($target.length) {
      const navHeight = $('.navbar').outerHeight() || 80;
      const top = $target.offset().top - navHeight - 8;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        window.scrollTo({ top });
      } else {
        $('html, body').stop().animate({ scrollTop: top }, 450, 'swing');
      }
    }
  });

  /**
   * Contact Section Enhancements
   */
  const contactStartedAt = Date.now();
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

  // Topic chips -> prefill message with a helpful starter
  $(document).on('click', '.contact-chip', function(){
    const topic = $(this).data('topic') || '';
    const $msg = $('#contactMessage');
    if ($msg.length) {
      const existing = $msg.val() || '';
      const prefix = existing ? existing + "\n\n" : '';
      $msg.val(`${prefix}${topic}: `);
      $msg.trigger('focus');
    }
    trackEvent('contact_topic_click', { topic });
  });

  // Track CTA clicks
  $('#cta-whatsapp').on('click', function(){ trackEvent('contact_whatsapp_click', { source: 'contact_section' }); });
  $('#cta-call').on('click', function(){ trackEvent('contact_phone_click', { source: 'contact_section' }); });
  $('#cta-email').on('click', function(){ trackEvent('contact_email_click', { source: 'contact_section' }); });

  // Contact form handling (no backend yet: simulate success)
  const $contactForm = $('#contact-form');
  if ($contactForm.length) {
    $contactForm.on('submit', function(e){
      e.preventDefault();
      const $status = $('#contact-status');
      const $btn = $('#contactSubmit');
      const $spinner = $('#contactSpinner');
      const name = String($('#contactName').val() || '').trim();
      const email = String($('#contactEmail').val() || '').trim();
      const phone = String($('#contactPhone').val() || '').trim();
      const message = String($('#contactMessage').val() || '').trim();
      const preferWa = $('#contactWhatsAppPref').is(':checked');
      const honey = String(($contactForm.find('input[name="company"]').val() || '')).trim();
      const timeToSubmit = Date.now() - contactStartedAt;

      // Honeypot or too-fast submit (likely bot)
      if (honey || timeToSubmit < 1500) {
        trackEvent('contact_form_blocked', { reason: honey ? 'honeypot' : 'fast_submit', tts: timeToSubmit });
        return; // silently drop
      }

      // Basic validation
      const errors = [];
      if (!name) errors.push('Please enter your name.');
      if (!email || !EMAIL_RE.test(email)) errors.push('Please enter a valid email address.');
      if (!message || message.length < 20) errors.push('Message must be at least 20 characters.');

      if (errors.length) {
        $status.removeClass('visually-hidden').attr('role','alert').attr('class','alert alert-danger').html(errors.join('<br>'));
        return;
      }

      // Simulate async submission
      $btn.prop('disabled', true);
      $spinner.removeClass('d-none');
      trackEvent('contact_form_submit', { preferWa, has_phone: !!phone, msg_len: message.length });
      setTimeout(() => {
        $spinner.addClass('d-none');
        $btn.prop('disabled', false);
        // Success state: replace form with confirmation
        const $cardBody = $contactForm.closest('.card-body');
        const successHtml = `
          <div class="alert alert-success" role="alert">
            Thanks, ${name.split(' ')[0] || 'there'}! We received your message. We usually reply within 2 hours during business hours.
          </div>
          <p class="mb-2 small text-muted">Summary</p>
          <ul class="small">
            <li><strong>Email:</strong> ${email}</li>
            ${phone ? `<li><strong>Phone:</strong> ${phone}</li>` : ''}
            ${preferWa ? '<li>We\'ll try WhatsApp first.</li>' : ''}
          </ul>
          <a href="https://wa.me/254700000000?text=Hi%20Ninety-One%20Apparel" target="_blank" rel="noopener" class="btn btn-success btn-sm me-2"><i class="bi bi-whatsapp me-1"></i> WhatsApp Us</a>
          <a href="tel:+254700000000" class="btn btn-outline-dark btn-sm"><i class="bi bi-telephone me-1"></i> Call Us</a>
        `;
        $cardBody.html(successHtml);
        trackEvent('contact_form_success', { tts: timeToSubmit });
      }, 700);
    });
  }

  /**
   * Checkout Page Functionality
   * Handles order summary and form submission on the checkout page
   */
  if (document.getElementById('checkout-form')) {
    // Render the order summary
    const renderSummary = () => {
      const $list = $("#summary-items");
      $list.empty();
      let subtotal = 0;
      
      if (cart.length === 0) {
        $list.html('<li class="list-group-item text-center text-muted">Your cart is empty</li>');
      } else {
        cart.forEach(item => {
          subtotal += item.price * item.quantity;
          const li = `
            <li class="list-group-item d-flex align-items-center gap-2">
              <img src="${item.image}" alt="${item.name}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;">
              <div class="flex-grow-1">
                <div class="fw-semibold">${item.name}</div>
                <div class="small text-muted">Qty ${item.quantity} · ${formatCurrency(item.price)}</div>
              </div>
              <div class="fw-semibold">${formatCurrency(item.price * item.quantity)}</div>
            </li>`;
          $list.append(li);
        });
      }
      
      $("#summary-subtotal").text(formatCurrency(subtotal));
      $("#summary-total").text(formatCurrency(subtotal)); // shipping TBD
    };

    // Handle form submission
    $("#checkout-form").on("submit", function(e) {
      e.preventDefault();
      const subtotal = computeSubtotal();
      const payment = $("input[name='payment']:checked").val() || 'mpesa';
      const itemsShallow = cart.map(({ id, name, price, quantity }) => ({ id, name, price, quantity }));
      const orderId = 'NIN-' + Date.now();

      // Track purchase event (if consent granted)
      trackEvent('purchase', {
        order_id: orderId,
        value: subtotal,
        currency: 'KES',
        items: itemsShallow
      }, 0);

      // Persist order for thank-you page
      try {
        localStorage.setItem('lastOrder', JSON.stringify({
          orderId,
          createdAt: new Date().toISOString(),
          payment,
          subtotal,
          items: itemsShallow
        }));
      } catch (_) {}

      // Clear cart and redirect
      try { localStorage.removeItem('cart'); } catch(_) {}
      cart.length = 0;
      renderCart();
      window.location.href = 'thank-you.html';
    });

    // Initial render
    renderSummary();
  }

  /**
   * Testimonials Section: Analytics for tab switches and CTAs
   */
  const $testimonialTabs = $('#testimonialTabs button[data-bs-toggle="tab"]');
  if ($testimonialTabs.length) {
    $testimonialTabs.on('shown.bs.tab', function (e) {
      const target = $(e.target).attr('data-bs-target') || '';
      const id = target.replace('#', '');
      trackEvent('testimonials_tab_change', { tab: id });
    });
  }
  $('#testimonialsShopBestsellers').on('click', function(){
    trackEvent('testimonials_shop_bestsellers_click', { href: '#featured' });
  });
  $('#testimonialsWholesaleCta').on('click', function(){
    trackEvent('testimonials_wholesale_cta_click', { href: '#wholesale' });
  });

  // Testimonials: initials fallback avatars if image missing
  const setupTestimonialAvatars = () => {
    const getInitials = (name) => {
      if (!name) return '';
      const cleaned = String(name).trim().split('·')[0].trim(); // take left of the first dot separator
      const parts = cleaned.split(/\s+/).filter(Boolean);
      const first = parts[0] ? parts[0][0] : '';
      const second = parts[1] ? parts[1][0] : '';
      return (first + second).toUpperCase();
    };
    $('.testimonial-card').each(function(){
      const $card = $(this);
      const $avatar = $card.find('.testimonial-avatar').first();
      if (!$avatar.length) return;
      const nameText = $card.find('.small.text-muted').first().text() || '';
      const initials = getInitials(nameText);
      const $img = $avatar.find('img');

      const replaceWithInitials = () => {
        $avatar.empty().addClass('initials').append($('<span/>',{ text: initials || 'NA' }));
      };

      if (!$img.length || !$img.attr('src')) {
        replaceWithInitials();
      } else {
        // If image fails to load, swap to initials
        $img.on('error', function(){ replaceWithInitials(); });
      }
    });
  };
  setupTestimonialAvatars();

  /**
   * Footer enhancements: current year, newsletter handling, social analytics
   */
  // Dynamic year
  const $yearEl = $('#currentYear');
  if ($yearEl.length) {
    try { $yearEl.text(new Date().getFullYear()); } catch (_) {}
  }

  // Newsletter subscribe (simulated)
  const $newsletterForm = $('#newsletter-form');
  if ($newsletterForm.length) {
    const EMAIL_RE_SIMPLE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    $newsletterForm.on('submit', function(e){
      e.preventDefault();
      const $input = $('#newsletterEmail');
      const email = String($input.val() || '').trim();
      if (!email || !EMAIL_RE_SIMPLE.test(email)) {
        $input.addClass('is-invalid');
        setTimeout(() => $input.removeClass('is-invalid'), 1200);
        return;
      }
      // track
      const domain = email.includes('@') ? email.split('@')[1] : '';
      trackEvent('newsletter_subscribe', { domain });
      // simple success feedback
      const $btn = $('#newsletterSubmit');
      const prev = $btn.text();
      $btn.prop('disabled', true).text('Subscribed');
      setTimeout(() => { $btn.prop('disabled', false).text(prev); }, 1500);
      $input.val('');
    });
  }

  // Footer socials analytics
  $('#footerInstagram').on('click', function(){ trackEvent('footer_social_click', { network: 'instagram' }); });
  $('#footerTikTok').on('click', function(){ trackEvent('footer_social_click', { network: 'tiktok' }); });
  $('#footerFacebook').on('click', function(){ trackEvent('footer_social_click', { network: 'facebook' }); });

  /**
   * About section analytics
   */
  $(document).on('click', '#aboutShopCta', function(){ trackEvent('about_shop_cta_click', { href: '#featured' }); });
  $(document).on('click', '#aboutWholesaleCta', function(){ trackEvent('about_wholesale_cta_click', { href: '#wholesale' }); });
  $(document).on('click', '#aboutContactCta', function(){ trackEvent('about_contact_cta_click', { href: '#contact' }); });
  $(document).on('click', '#about .about-value', function(){
    const value = $(this).data('about-value') || '';
    trackEvent('about_value_click', { value });
  });
  $(document).on('click', '#aboutDirectionsCta', function(){
    trackEvent('about_directions_click', { target: 'google_maps' });
  });

  /**
   * Analytics consent banner (simple)
   */
  const ensureConsentBanner = () => {
    if (hasConsent()) return; // either granted by default or already granted
    if (document.getElementById('consentBanner')) return;
    const banner = document.createElement('div');
    banner.id = 'consentBanner';
    banner.style.position = 'fixed';
    banner.style.left = '12px';
    banner.style.right = '12px';
    banner.style.bottom = '12px';
    banner.style.zIndex = '1080';
    banner.style.background = 'rgba(10,35,66,0.98)';
    banner.style.color = '#fff';
    banner.style.borderRadius = '10px';
    banner.style.padding = '10px 14px';
    banner.style.boxShadow = '0 10px 30px rgba(0,0,0,0.35)';
    banner.innerHTML = `
      <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2">
        <div class="small me-md-3">We use cookies to improve your shopping experience and measure performance. See our <a href="privacy.html#cookies" class="link-light text-decoration-underline">Cookies & Tracking</a>.</div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-light" id="consentAccept">Allow</button>
          <button type="button" class="btn btn-sm btn-outline-light" id="consentDecline">Decline</button>
        </div>
      </div>`;
    document.body.appendChild(banner);
    document.getElementById('consentAccept').addEventListener('click', () => {
      try { localStorage.setItem('analyticsConsent', 'granted'); } catch(_) {}
      banner.remove();
    });
    document.getElementById('consentDecline').addEventListener('click', () => {
      try { localStorage.setItem('analyticsConsent', 'denied'); } catch(_) {}
      banner.remove();
    });
  };
  // If user has not made a choice yet, show banner (default granted, so set to pending first time)
  try {
    if (!localStorage.getItem('analyticsConsent')) localStorage.setItem('analyticsConsent', 'pending');
  } catch(_) {}
  ensureConsentBanner();

  // Allow reopening consent via footer link
  $(document).on('click', '#cookieSettings', function(e){
    e.preventDefault();
    try { localStorage.setItem('analyticsConsent', 'pending'); } catch(_) {}
    // Remove any existing banner and show a fresh one
    const existing = document.getElementById('consentBanner');
    if (existing) existing.remove();
    ensureConsentBanner();
  });

  /**
   * Category pages: dynamic render from data/products.json
   */
  (function renderCategory() {
    const main = document.querySelector('main[data-category]');
    const grid = document.getElementById('categoryGrid');
    if (!main || !grid) return;
    const catId = main.getAttribute('data-category');
    fetch('data/products.json')
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed to load products.json')))
      .then(data => {
        const cat = (data.categories || []).find(c => c.id === catId);
        if (!cat) return;
        const html = (cat.products || []).map(p => {
          const price = typeof p.price === 'number' ? p.price : 0;
          return (
            '<div class="col-6 col-md-4 col-lg-3">' +
              '<div class="card h-100 shadow-sm">' +
                `<img src="${p.image}" class="card-img-top" alt="${p.name}">` +
                '<div class="card-body">' +
                  `<h6 class="card-title mb-1">${p.name}</h6>` +
                  '<div class="small text-muted mb-2">&nbsp;</div>' +
                  `<div class="fw-semibold">KSh ${price}</div>` +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');
        grid.innerHTML = html || '<div class="text-muted">No products available.</div>';
      })
      .catch(() => {/* fail silently */});
  })();
});