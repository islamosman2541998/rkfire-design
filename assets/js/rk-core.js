/* RKFIRE core logic — pure functions shared by main.js and the Node tests. */
(function (root) {
  'use strict';

  var PRODUCTS = [
    'rkfire-edj', 'rkfire-dj', 'rkfire-ej',
    'ebitt-end-suction', 'ebitt-split-case',
    'ulfm-end-suction', 'ulfm-split-case', 'ulfm-vertical-turbine'
  ];

  var MESSAGES = {
    ar: {
      required: 'هذا الحقل مطلوب',
      invalidPhone: 'رقم الجوال غير صحيح (مثال: 05XXXXXXXX)',
      invalidEmail: 'البريد الإلكتروني غير صحيح',
      noResults: 'لا توجد نتائج مطابقة',
      sent: 'تم استلام طلبك، وسنتواصل معك قريبًا',
      next: 'التالي',
      back: 'السابق',
      step: 'الخطوة'
    },
    en: {
      required: 'This field is required',
      invalidPhone: 'Invalid mobile number (e.g. 05XXXXXXXX)',
      invalidEmail: 'Invalid email address',
      noResults: 'No matching results',
      sent: 'Your request has been received. We will contact you shortly.',
      next: 'Next',
      back: 'Back',
      step: 'Step'
    }
  };

  function normalizeDigits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, function (d) {
      var code = d.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }

  function isSaudiMobile(s) {
    // Bidi marks (LRM/RLM/ALM, embeddings, isolates) often ride along with numbers pasted on Arabic devices.
    var v = normalizeDigits(s).replace(/[\s\-()؜‎‏‪-‮⁦-⁩]/g, '');
    return /^(05\d{8}|\+9665\d{8}|009665\d{8}|9665\d{8})$/.test(v);
  }

  function isEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s).trim());
  }

  var RULES = {
    required: function (v) { return v.trim() !== '' ? null : 'required'; },
    phone: function (v) { return isSaudiMobile(v) ? null : 'invalidPhone'; },
    email: function (v) { return isEmail(v) ? null : 'invalidEmail'; }
  };

  function validateFields(fields) {
    var errors = {};
    fields.forEach(function (field) {
      var value = String(field.value == null ? '' : field.value);
      var rules = field.rules || [];
      var required = rules.indexOf('required') !== -1;
      for (var i = 0; i < rules.length; i++) {
        if (rules[i] !== 'required' && !required && value.trim() === '') continue;
        var error = RULES[rules[i]] ? RULES[rules[i]](value) : null;
        if (error) { errors[field.name] = error; break; }
      }
    });
    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  function matchesFilters(item, active) {
    return Object.keys(active).every(function (key) {
      var wanted = active[key];
      if (!wanted || wanted === 'all') return true;
      return String(item[key] || '').split(/\s+/).indexOf(wanted) !== -1;
    });
  }

  function resolveProductParam(search, allowed) {
    var value = new URLSearchParams(String(search || '').split('#')[0]).get('product');
    return value && allowed.indexOf(value) !== -1 ? value : null;
  }

  // What a submit (button or implicit Enter) should do in a multi-step form.
  function wizardSubmitAction(current, total, stepValid) {
    if (!stepValid) return 'stay';
    return current < total - 1 ? 'next' : 'submit';
  }

  function t(lang, key) {
    var dict = MESSAGES[lang] || MESSAGES.en;
    return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  }

  var RK = {
    PRODUCTS: PRODUCTS,
    normalizeDigits: normalizeDigits,
    isSaudiMobile: isSaudiMobile,
    isEmail: isEmail,
    validateFields: validateFields,
    matchesFilters: matchesFilters,
    resolveProductParam: resolveProductParam,
    wizardSubmitAction: wizardSubmitAction,
    t: t
  };

  if (typeof module === 'object' && module.exports) module.exports = RK;
  else root.RK = RK;
})(this);
