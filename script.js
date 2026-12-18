/* PitStop 24 — интерактив: калькулятор стоимости, форма заявки, уведомления */
(function () {
  'use strict';

  /* ========== 1. Данные калькулятора ========== */
  /* Полный комплекс на 4 колеса: снятие, перебортовка, балансировка, установка.
     Базовая цена зависит от радиуса, для кроссовера и микроавтобуса — надбавка. */
  const CAR_TYPES = {
    passenger: { label: 'Легковой', surcharge: 0 },
    crossover: {
      label: 'Кроссовер / Джип',
      surcharge: 1500,
      surchargeLabel: 'Надбавка: кроссовер / джип'
    },
    minivan: {
      label: 'Микроавтобус',
      surcharge: 2500,
      surchargeLabel: 'Надбавка: микроавтобус'
    }
  };

  const RADII = {
    r13: { label: 'R13–R15', base: 7000 },
    r16: { label: 'R16–R17', base: 9000 },
    r18: { label: 'R18–R19', base: 12000 },
    r20: { label: 'R20–R22', base: 15000 }
  };

  /* Доп. услуги: фиксированная цена, не зависит от радиуса и типа авто */
  const EXTRAS = {
    seal: { label: 'Герметизация борта', price: 1000 },
    puncture: { label: 'Ремонт прокола', price: 1500 },
    valves: { label: 'Замена вентилей', price: 1000 },
    bags: { label: 'Пакеты для шин', price: 800 }
  };

  const PHONE_NUMBER = '77771234567';
  const WHATSAPP_TEXT = 'Здравствуйте! Хочу записаться на шиномонтаж в PitStop 24.';

  /* ========== 2. Утилиты ========== */
  const $ = function (id) {
    return document.getElementById(id);
  };

  const formatTenge = function (value) {
    return Math.round(value).toLocaleString('ru-RU') + ' ₸';
  };

  /* ========== 3. Всплывающее уведомление (toast) ========== */
  const toast = $('toast');
  const toastText = $('toastText');
  let toastTimer = null;

  /* type: 'success' — зелёная полоса с галочкой, 'error' — красная с восклицательным знаком */
  function showToast(message, type) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.remove('toast--success', 'toast--error');
    if (type === 'success' || type === 'error') {
      toast.classList.add('toast--' + type);
    }
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 5000);
  }

  /* ========== 4. Ссылки WhatsApp с готовым текстом сообщения ========== */
  const whatsappLinks = document.querySelectorAll('[data-whatsapp]');
  Array.prototype.forEach.call(whatsappLinks, function (link) {
    link.setAttribute(
      'href',
      'https://wa.me/' + PHONE_NUMBER + '?text=' + encodeURIComponent(WHATSAPP_TEXT)
    );
  });

  /* ========== 5. Калькулятор стоимости ========== */
  const calcForm = $('calcForm');
  const calcMeta = $('calcMeta');
  const calcBreakdown = $('calcBreakdown');
  const calcTotal = $('calcTotal');
  const calcSubmit = $('calcSubmit');
  const calcSuccess = $('calcSuccess');

  let lastCalc = null;

  function readCalcState() {
    const carInput = calcForm.querySelector('input[name="car"]:checked');
    const radiusInput = calcForm.querySelector('input[name="radius"]:checked');
    const serviceInputs = Array.prototype.slice.call(
      calcForm.querySelectorAll('input[name="service"]:checked')
    );

    return {
      car: carInput ? carInput.value : 'passenger',
      radius: radiusInput ? radiusInput.value : 'r13',
      services: serviceInputs.map(function (input) {
        return input.value;
      })
    };
  }

  function calculate(state) {
    const car = CAR_TYPES[state.car] || CAR_TYPES.passenger;
    const radius = RADII[state.radius] || RADII.r13;

    const lines = [{
      label: 'Комплекс на 4 колеса (' + radius.label + ')',
      price: radius.base
    }];

    if (car.surcharge > 0) {
      lines.push({ label: car.surchargeLabel, price: car.surcharge });
    }

    state.services
      .filter(function (key) {
        return Boolean(EXTRAS[key]);
      })
      .forEach(function (key) {
        lines.push({ label: EXTRAS[key].label, price: EXTRAS[key].price });
      });

    const total = lines.reduce(function (sum, line) {
      return sum + line.price;
    }, 0);

    return { car: car, radius: radius, lines: lines, total: total };
  }

  function renderCalc() {
    const state = readCalcState();
    const result = calculate(state);
    lastCalc = { state: state, result: result };

    if (calcMeta) {
      calcMeta.textContent = result.car.label + ' · ' + result.radius.label;
    }

    if (calcBreakdown) {
      calcBreakdown.textContent = '';

      result.lines.forEach(function (line) {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = line.label;
        const price = document.createElement('span');
        price.className = 'calc__price';
        price.textContent = formatTenge(line.price);
        item.appendChild(name);
        item.appendChild(price);
        calcBreakdown.appendChild(item);
      });
    }

    if (calcTotal) {
      calcTotal.textContent = formatTenge(result.total);
    }
  }

  if (calcForm) {
    calcForm.addEventListener('change', function () {
      /* После изменения параметров прошлый перенос расчёта в заявку уже не актуален */
      if (calcSuccess) calcSuccess.hidden = true;
      renderCalc();
    });
    renderCalc();
  }
  /* ========== 6. Кнопка «Записаться с этим расчётом» ========== */
  const formSummary = $('formSummary');
  const leadForm = $('leadForm');
  const leadName = $('leadName');
  const leadPhone = $('leadPhone');
  const leadRadius = $('leadRadius');
  const formSuccess = $('formSuccess');
  const formSuccessText = $('formSuccessText');

  function fillFormSummary(calc) {
    if (!formSummary) return;
    formSummary.textContent = '';

    const title = document.createElement('strong');
    title.textContent = 'Расчёт из калькулятора';

    const details = document.createElement('span');
    details.textContent =
      calc.result.car.label + ', ' + calc.result.radius.label + ': ' +
      calc.result.lines.map(function (line) { return line.label; }).join(', ') +
      '. Итого: ' + formatTenge(calc.result.total) + '.';

    formSummary.appendChild(title);
    formSummary.appendChild(details);
    formSummary.hidden = false;
  }

  if (calcSubmit) {
    calcSubmit.addEventListener('click', function () {
      if (!lastCalc) return;

      fillFormSummary(lastCalc);

      if (leadRadius) {
        leadRadius.value = lastCalc.state.radius;
        if (leadRadius.value !== lastCalc.state.radius) {
          leadRadius.value = 'unknown';
        }
      }

      if (calcSuccess) calcSuccess.hidden = false;

      const contacts = $('contacts');
      if (contacts) {
        contacts.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      window.setTimeout(function () {
        if (leadName) leadName.focus({ preventScroll: true });
      }, 450);

      showToast(
        'Расчёт добавлен в заявку. Укажите имя и телефон — перезвоним в течение 5 минут.',
        'success'
      );
    });
  }

  /* ========== 7. Форма быстрой заявки ========== */
  /* Маска телефона: +7 (XXX) XXX-XX-XX. Код страны «+7» фиксирован,
     поэтому после него (или после 8) форматируются 10 цифр номера. */
  function formatPhone(raw) {
    const value = String(raw);
    let digits = value.replace(/\D/g, '');

    if (value.indexOf('+7') === 0) {
      digits = digits.slice(1);
    } else if (digits.charAt(0) === '8') {
      digits = digits.slice(1);
      if (digits === '') return '+7';
    } else if (digits.charAt(0) === '7' && digits.length > 10) {
      digits = digits.slice(1);
    }

    digits = digits.slice(0, 10);
    if (digits === '') return '';

    let out = '+7 (' + digits.slice(0, 3);
    if (digits.length >= 3) out += ')';
    if (digits.length > 3) out += ' ' + digits.slice(3, 6);
    if (digits.length > 6) out += '-' + digits.slice(6, 8);
    if (digits.length > 8) out += '-' + digits.slice(8, 10);
    return out;
  }

  function setFieldInvalid(input, invalid) {
    if (!input) return;
    const field = input.closest('.field');
    if (field) field.classList.toggle('is-invalid', invalid);
    if (invalid) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
  }

  if (leadPhone) {
    leadPhone.addEventListener('input', function () {
      leadPhone.value = formatPhone(leadPhone.value);
      setFieldInvalid(leadPhone, false);
    });
  }

  if (leadName) {
    leadName.addEventListener('input', function () {
      setFieldInvalid(leadName, false);
    });
  }

  if (leadForm) {
    leadForm.addEventListener('input', function () {
      /* Пользователь начал вводить новые данные — прячем прошлое сообщение об успехе */
      if (formSuccess) formSuccess.hidden = true;
    });
  }

  if (leadForm) {
    leadForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const name = leadName ? leadName.value.trim() : '';
      const digits = leadPhone ? leadPhone.value.replace(/\D/g, '') : '';
      const nameOk = name.length >= 2;
      const phoneOk = digits.length === 11 && digits.charAt(0) === '7';

      setFieldInvalid(leadName, !nameOk);
      setFieldInvalid(leadPhone, !phoneOk);

      if (!nameOk || !phoneOk) {
        if (!nameOk) {
          showToast('Укажите имя — минимум 2 символа.', 'error');
          if (leadName) leadName.focus();
        } else {
          showToast('Введите номер телефона полностью: +7 (777) 123-45-67.', 'error');
          if (leadPhone) leadPhone.focus();
        }
        return;
      }

      const radiusLabel = leadRadius && leadRadius.selectedIndex >= 0
        ? leadRadius.options[leadRadius.selectedIndex].textContent
        : 'не указан';

      /* Демо-режим: данные никуда не отправляются — показываем сообщение об успехе.
         Для реального сайта здесь будет запрос к форме/CRM. */
      if (formSuccessText) {
        formSuccessText.textContent =
          name + ', заявка принята! Радиус колёс: ' + radiusLabel +
          '. Мастер перезвонит в течение 5 минут.';
      }
      if (formSuccess) formSuccess.hidden = false;

      showToast('Заявка отправлена. Мастер перезвонит в течение 5 минут.', 'success');

      leadForm.reset();
      setFieldInvalid(leadName, false);
      setFieldInvalid(leadPhone, false);

      if (formSummary) {
        formSummary.hidden = true;
        formSummary.textContent = '';
      }
      if (calcSuccess) calcSuccess.hidden = true;
    });
  }

  /* ========== 8. Актуальный год в подвале ========== */
  const yearEl = $('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
