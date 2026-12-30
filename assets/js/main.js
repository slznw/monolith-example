(() => {
  'use strict';

  const doc = document;
  const $ = (selector, context = doc) => context.querySelector(selector);
  const $$ = (selector, context = doc) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Current year in footer
     ------------------------------------------------------------------------ */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
     Header: compact state after scroll
     ------------------------------------------------------------------------ */
  const header = $('.site-header');

  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  const burger = $('.burger');
  const mobileMenu = $('#mobile-menu');
  let menuOpen = false;

  const setMenu = (open) => {
    if (!burger || !mobileMenu) return;
    menuOpen = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    doc.body.classList.toggle('menu-open', open);
  };

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => setMenu(!menuOpen));
    $$('a', mobileMenu).forEach((link) => link.addEventListener('click', () => setMenu(false)));

    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenu(false);
        burger.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100 && menuOpen) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  const revealEls = $$('[data-reveal]');

  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -7% 0px' });

      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ------------------------------------------------------------------------
     Service links → preselect the service in the contact form
     ------------------------------------------------------------------------ */
  const serviceSelect = $('#service');
  const formWrap = $('.contact-form-wrap');

  const preselectService = (value) => {
    if (!serviceSelect || !value) return;
    const hasOption = Array.from(serviceSelect.options).some((option) => option.value === value);
    if (!hasOption) return;

    serviceSelect.value = value;
    serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));

    if (formWrap && !reduceMotion.matches) {
      formWrap.classList.remove('is-prefilled');
      void formWrap.offsetWidth;
      formWrap.classList.add('is-prefilled');
    }
  };

  $$('a[data-service]').forEach((link) => {
    link.addEventListener('click', () => preselectService(link.dataset.service));
  });

  /* ------------------------------------------------------------------------
     Works carousel
     ------------------------------------------------------------------------ */
  const carousel = $('#works-carousel');

  if (carousel) {
    const track = $('.carousel-track', carousel);
    const viewport = $('.carousel-viewport', carousel);
    const slides = $$('.carousel-slide', carousel);
    const infos = $$('.carousel-info', carousel);
    const dots = $$('.carousel-dot', carousel);
    const prevBtn = $('[data-dir="-1"]', carousel);
    const nextBtn = $('[data-dir="1"]', carousel);
    const currentEl = $('.carousel-current', carousel);
    const statusEl = $('#carousel-status');
    const cta = $('.carousel-cta', carousel);
    const total = slides.length;

    const DELAY = 6500;
    const slideData = infos.map((info) => ({
      title: (info.querySelector('.work-title')?.textContent || '').trim(),
      service: info.dataset.service || '',
    }));

    let current = 0;
    let timer = null;
    let hovered = false;
    let focused = false;
    let pointerDown = false;
    let pointerStartX = 0;
    let pointerStartY = 0;

    carousel.style.setProperty('--carousel-delay', `${DELAY}ms`);

    const shouldPause = () => reduceMotion.matches || doc.hidden || hovered || focused;

    const isKeyboardFocus = (el) => {
      try {
        return el.matches(':focus-visible');
      } catch (error) {
        return true;
      }
    };

    const stopTimer = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    const restartDotProgress = () => {
      const dot = dots[current];
      if (!dot) return;
      dot.classList.remove('is-active');
      void dot.offsetWidth;
      dot.classList.add('is-active');
    };

    const startTimer = () => {
      stopTimer();
      if (shouldPause()) return;
      timer = window.setTimeout(() => goTo(current + 1), DELAY);
    };

    const syncAutoplay = (restartProgress = false) => {
      if (shouldPause()) {
        stopTimer();
        carousel.classList.add('is-paused');
        return;
      }

      carousel.classList.remove('is-paused');
      if (restartProgress) restartDotProgress();
      startTimer();
    };

    function goTo(index) {
      const next = ((index % total) + total) % total;
      current = next;

      track.style.transform = `translate3d(-${next * 100}%, 0, 0)`;

      slides.forEach((slide, i) => {
        const active = i === next;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });

      infos.forEach((info, i) => info.classList.toggle('is-active', i === next));

      dots.forEach((dot, i) => {
        const active = i === next;
        dot.classList.toggle('is-active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });

      if (currentEl) currentEl.textContent = String(next + 1).padStart(2, '0');

      const data = slideData[next];
      if (cta && data) {
        cta.dataset.service = data.service;
        cta.setAttribute('aria-label', `Хочу так же: ${data.title}`);
      }

      if (statusEl && data) {
        statusEl.textContent = `Слайд ${next + 1} из ${total}: ${data.title}`;
      }

      if (!shouldPause()) startTimer();
    }

    slides.forEach((slide, i) => slide.setAttribute('aria-hidden', i === 0 ? 'false' : 'true'));

    dots.forEach((dot) => {
      dot.addEventListener('click', () => goTo(Number(dot.dataset.go)));
    });

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

    carousel.addEventListener('mouseenter', () => {
      hovered = true;
      syncAutoplay();
    });

    carousel.addEventListener('mouseleave', () => {
      hovered = false;
      syncAutoplay(true);
    });

    carousel.addEventListener('focusin', (event) => {
      if (isKeyboardFocus(event.target)) {
        focused = true;
        syncAutoplay();
      }
    });

    carousel.addEventListener('focusout', (event) => {
      focused = Boolean(
        event.relatedTarget &&
        carousel.contains(event.relatedTarget) &&
        isKeyboardFocus(event.relatedTarget)
      );
      syncAutoplay(true);
    });

    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(current - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(current + 1);
      }
    });

    if (viewport) {
      viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        pointerDown = true;
        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
        try {
          viewport.setPointerCapture(event.pointerId);
        } catch (error) {
          /* pointer capture is optional */
        }
      });

      viewport.addEventListener('pointerup', (event) => {
        if (!pointerDown) return;
        pointerDown = false;

        const dx = event.clientX - pointerStartX;
        const dy = event.clientY - pointerStartY;

        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          goTo(current + (dx < 0 ? 1 : -1));
        }
      });

      viewport.addEventListener('pointercancel', () => {
        pointerDown = false;
      });
    }

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) {
        stopTimer();
        carousel.classList.add('is-paused');
      } else {
        syncAutoplay(true);
      }
    });

    const onMotionPreferenceChange = () => {
      if (reduceMotion.matches) {
        stopTimer();
        carousel.classList.add('is-paused');
      } else {
        syncAutoplay(true);
      }
    };

    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', onMotionPreferenceChange);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(onMotionPreferenceChange);
    }

    if (shouldPause()) carousel.classList.add('is-paused');
    else startTimer();
  }

  /* ------------------------------------------------------------------------
     Contact form (placeholder submit → console.log + success state)
     ------------------------------------------------------------------------ */
  const form = $('#contact-form');

  if (form) {
    const nameInput = $('#name');
    const phoneInput = $('#phone');
    const carInput = $('#car');
    const messageInput = $('#message');
    const consentInput = $('#consent');
    const successBox = $('#form-success');
    const successName = $('#success-name');
    const successPhone = $('#success-phone');
    const resetBtn = $('#form-reset');

    let attempted = false;

    const digitsOf = (value) => value.replace(/\D/g, '');

    const formatPhone = (raw) => {
      let digits = digitsOf(raw);
      if (!digits) return '';
      if (digits[0] === '8') digits = `7${digits.slice(1)}`;
      if (digits[0] !== '7') digits = `7${digits}`;
      digits = digits.slice(0, 11);

      let out = '+7';
      if (digits.length > 1) out += ` (${digits.slice(1, 4)}`;
      if (digits.length >= 4) out += ')';
      if (digits.length > 4) out += ` ${digits.slice(4, 7)}`;
      if (digits.length > 7) out += `-${digits.slice(7, 9)}`;
      if (digits.length > 9) out += `-${digits.slice(9, 11)}`;
      return out;
    };

    const validators = {
      name: () => {
        const value = nameInput.value.trim().replace(/\s+/g, ' ');
        if (!value) return 'Напишите, как к вам обращаться';
        if (value.length < 2) return 'Слишком короткое имя — хотя бы 2 буквы';
        if (!/[A-Za-zА-Яа-яЁё]/.test(value)) return 'В имени должны быть буквы';
        return '';
      },
      phone: () => {
        const digits = digitsOf(phoneInput.value);
        if (!digits) return 'Укажите телефон для связи';
        if (digits.length !== 11) return 'Введите номер полностью: +7 (___) ___-__-__';
        return '';
      },
      consent: () => (consentInput.checked ? '' : 'Нужно согласие на обработку данных'),
    };

    const setFieldError = (input, message) => {
      const field = input.closest('.field');
      const errorEl = doc.getElementById(input.getAttribute('aria-describedby') || '');
      if (field) field.classList.toggle('has-error', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errorEl) errorEl.textContent = message;
    };

    const validateField = (input) => {
      const validator = validators[input.name];
      const message = validator ? validator() : '';
      setFieldError(input, message);
      return !message;
    };

    const clearFieldError = (input) => setFieldError(input, '');

    const revalidateOnEdit = (input) => {
      if (attempted) validateField(input);
      else clearFieldError(input);
    };

    nameInput.addEventListener('input', () => revalidateOnEdit(nameInput));
    nameInput.addEventListener('blur', () => {
      if (attempted || nameInput.value.trim()) validateField(nameInput);
    });

    phoneInput.addEventListener('input', () => {
      const formatted = formatPhone(phoneInput.value);
      if (phoneInput.value !== formatted) phoneInput.value = formatted;
      revalidateOnEdit(phoneInput);
    });
    phoneInput.addEventListener('blur', () => {
      if (attempted || digitsOf(phoneInput.value)) validateField(phoneInput);
    });

    consentInput.addEventListener('change', () => revalidateOnEdit(consentInput));

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      attempted = true;

      const requiredFields = [nameInput, phoneInput, consentInput];
      let firstInvalid = null;

      requiredFields.forEach((input) => {
        if (!validateField(input) && !firstInvalid) firstInvalid = input;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const payload = {
        name: nameInput.value.trim().replace(/\s+/g, ' '),
        phone: phoneInput.value,
        car: carInput.value.trim(),
        service: serviceSelect && serviceSelect.value ? serviceSelect.value : 'Не выбрана',
        message: messageInput.value.trim(),
        consent: true,
        source: 'website',
        createdAt: new Date().toISOString(),
      };

      // Placeholder submit: the data is only logged to the console.
      console.log('[МОНОЛИТ] Новая заявка с сайта (demo, без отправки на сервер):', payload);

      if (successName) successName.textContent = payload.name.split(/\s+/)[0];
      if (successPhone) successPhone.textContent = payload.phone;

      form.hidden = true;
      if (successBox) {
        successBox.hidden = false;
        successBox.focus({ preventScroll: true });
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        attempted = false;
        [nameInput, phoneInput, consentInput].forEach(clearFieldError);
        if (successBox) successBox.hidden = true;
        form.hidden = false;
        if (formWrap) formWrap.classList.remove('is-prefilled');
        nameInput.focus({ preventScroll: true });
      });
    }
  }
})();
