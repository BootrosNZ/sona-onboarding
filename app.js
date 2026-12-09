// ============================================================
// SONA · CLEAR MONEY MOVES™ — Onboarding Form
// ============================================================
// CONFIGURATION
// Replace this with your Formspree form ID from https://formspree.io
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/PLACEHOLDER';
// ============================================================

(function () {
  'use strict';

  // ======================== STATE ========================
  const TOTAL_STEPS = 20;
  let currentStep = 1;
  let formState = {};
  let isSubmitting = false;

  // Section definitions: [sectionNumber]: { steps: [start, end], label }
  const SECTIONS = {
    1: { steps: [1, 5], label: 'Your Details' },
    2: { steps: [6, 14], label: 'Finances' },
    3: { steps: [15, 19], label: 'KiwiSaver' },
    4: { steps: [20, 20], label: 'Done' },
  };

  // Steps that might be skipped
  // Step 4 (Partner) is skipped if not Married/De facto
  function getVisibleSteps() {
    const steps = [];
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      if (i === 4 && !shouldShowPartnerStep()) continue;
      steps.push(i);
    }
    return steps;
  }

  function shouldShowPartnerStep() {
    const status = formState.relationship_status || '';
    return status === 'Married' || status === 'De facto/Living with partner';
  }

  // ======================== DOM REFS ========================
  const form = document.getElementById('onboarding-form');
  const allSteps = document.querySelectorAll('.step');
  const progressFill = document.getElementById('overall-progress');
  const progressText = document.getElementById('progress-text');
  const sectionEls = document.querySelectorAll('.progress-section');
  const submitBtn = document.getElementById('submit-btn');

  // ======================== DARK MODE ========================
  (function initTheme() {
    const toggle = document.querySelector('[data-theme-toggle]');
    const root = document.documentElement;
    let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.setAttribute('data-theme', theme);
    updateThemeIcon(theme);

    toggle && toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', theme);
      toggle.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
      updateThemeIcon(theme);
    });

    function updateThemeIcon(t) {
      if (!toggle) return;
      toggle.innerHTML = t === 'dark'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  })();

  // ======================== HASH ROUTING ========================
  function readHash() {
    const hash = window.location.hash;
    const match = hash.match(/^#step-(\d+)$/);
    if (match) {
      const step = parseInt(match[1], 10);
      const visible = getVisibleSteps();
      if (visible.includes(step) && step <= TOTAL_STEPS) {
        return step;
      }
    }
    return 1;
  }

  function setHash(step) {
    history.replaceState(null, '', '#step-' + step);
  }

  window.addEventListener('hashchange', () => {
    const step = readHash();
    if (step !== currentStep) {
      goToStep(step, step > currentStep ? 'forward' : 'backward');
    }
  });

  // ======================== NAVIGATION ========================
  function goToStep(step, direction) {
    if (step < 1 || step > TOTAL_STEPS) return;

    const currentEl = document.querySelector(`.step[data-step="${currentStep}"]`);
    const nextEl = document.querySelector(`.step[data-step="${step}"]`);
    if (!nextEl) return;

    // Animate out
    if (currentEl) {
      currentEl.classList.remove('active');
      currentEl.classList.add('exiting');
      setTimeout(() => {
        currentEl.classList.remove('exiting');
      }, 250);
    }

    // Animate in after short delay
    setTimeout(() => {
      currentStep = step;
      setHash(step);
      nextEl.classList.add('active');
      updateProgress();
      // Focus first input of new step
      const firstInput = nextEl.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea');
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
      }
      // Scroll to top of form
      document.querySelector('.form-main').scrollTo({ top: 0, behavior: 'smooth' });
    }, 200);
  }

  function nextStep() {
    const visible = getVisibleSteps();
    const idx = visible.indexOf(currentStep);
    if (idx < visible.length - 1) {
      goToStep(visible[idx + 1], 'forward');
    }
  }

  function prevStep() {
    const visible = getVisibleSteps();
    const idx = visible.indexOf(currentStep);
    if (idx > 0) {
      goToStep(visible[idx - 1], 'backward');
    }
  }

  // ======================== PROGRESS ========================
  function updateProgress() {
    const visible = getVisibleSteps();
    const idx = visible.indexOf(currentStep);
    const pct = Math.round(((idx) / (visible.length - 1)) * 100);
    progressFill.style.width = pct + '%';
    progressText.textContent = pct + '%';

    // Update section indicators
    const currentSection = getSectionForStep(currentStep);
    sectionEls.forEach((el) => {
      const sec = parseInt(el.dataset.section, 10);
      const secData = SECTIONS[sec];
      el.classList.remove('active', 'completed');

      if (sec < currentSection || (currentStep === 20 && sec <= 4)) {
        el.classList.add('completed');
        el.querySelector('.progress-section-fill').style.width = '100%';
      } else if (sec === currentSection) {
        el.classList.add('active');
        // Calculate progress within this section
        const sSteps = visible.filter(s => getSectionForStep(s) === sec);
        const sIdx = sSteps.indexOf(currentStep);
        const sPct = sSteps.length > 1 ? Math.round((sIdx / (sSteps.length - 1)) * 100) : (sIdx === 0 ? 0 : 100);
        el.querySelector('.progress-section-fill').style.width = sPct + '%';
      } else {
        el.querySelector('.progress-section-fill').style.width = '0%';
      }
    });
  }

  function getSectionForStep(step) {
    for (const [sec, data] of Object.entries(SECTIONS)) {
      if (step >= data.steps[0] && step <= data.steps[1]) return parseInt(sec, 10);
    }
    return 1;
  }

  // ======================== VALIDATION ========================
  const VALIDATIONS = {
    1: () => {
      let valid = true;
      valid = validateRequired('preferred_name') && valid;
      valid = validateRequired('full_legal_name') && valid;
      valid = validateRequired('date_of_birth') && valid;
      valid = validateMobile('mobile') && valid;
      valid = validateEmail('email') && valid;
      return valid;
    },
    2: () => {
      let valid = true;
      valid = validateRequired('street_address') && valid;
      valid = validateRequired('city') && valid;
      valid = validateRequired('region') && valid;
      valid = validateRequired('postcode') && valid;
      valid = validateRequired('country') && valid;
      return valid;
    },
    3: () => {
      let valid = true;
      valid = validateRequired('relationship_status') && valid;
      valid = validateRequired('dependents') && valid;
      valid = validateYesNo('nz_citizen') && valid;
      valid = validateYesNo('nz_tax_resident') && valid;
      return valid;
    },
    5: () => {
      const c1 = document.getElementById('consent_collect').checked;
      const c2 = document.getElementById('consent_share').checked;
      const errEl = document.getElementById('consent-error');
      if (!c1 || !c2) {
        errEl.classList.add('visible');
        return false;
      }
      errEl.classList.remove('visible');
      return true;
    },
    6: () => {
      let valid = true;
      valid = validateCurrency('total_savings') && valid;
      valid = validateRequired('main_banks') && valid;
      return valid;
    },
    13: () => {
      let valid = true;
      const empChecked = document.querySelector('input[name="employment_status"]:checked');
      if (!empChecked) {
        showError('employment_status');
        valid = false;
      } else {
        hideError('employment_status');
      }
      valid = validateCurrency('annual_income') && valid;
      return valid;
    },
    14: () => {
      return validateCurrency('monthly_expenses');
    },
    15: () => {
      return validateYesNo('has_kiwisaver');
    },
  };

  function validateRequired(id) {
    const el = document.getElementById(id);
    if (!el) return true;
    const val = el.value.trim();
    if (!val) {
      showError(id);
      el.classList.add('error');
      return false;
    }
    hideError(id);
    el.classList.remove('error');
    return true;
  }

  function validateEmail(id) {
    const el = document.getElementById(id);
    if (!el) return true;
    const val = el.value.trim();
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!val || !re.test(val)) {
      showError(id);
      el.classList.add('error');
      return false;
    }
    hideError(id);
    el.classList.remove('error');
    return true;
  }

  function validateMobile(id) {
    const el = document.getElementById(id);
    if (!el) return true;
    const val = el.value.replace(/[\s\-()]/g, '');
    // Accept NZ format: starts with 0 or +64, 9-13 digits
    const re = /^(\+?64|0)\d{7,11}$/;
    if (!val || !re.test(val)) {
      showError(id);
      el.classList.add('error');
      return false;
    }
    hideError(id);
    el.classList.remove('error');
    return true;
  }

  function validateCurrency(id) {
    const el = document.getElementById(id);
    if (!el) return true;
    const raw = el.value.replace(/[$,\s]/g, '');
    if (!raw || isNaN(Number(raw))) {
      showError(id);
      el.classList.add('error');
      return false;
    }
    hideError(id);
    el.classList.remove('error');
    return true;
  }

  function validateYesNo(fieldName) {
    const el = document.getElementById(fieldName);
    if (!el) return true;
    if (!el.value) {
      showError(fieldName);
      return false;
    }
    hideError(fieldName);
    return true;
  }

  function showError(id) {
    const errEl = document.getElementById(id + '-error');
    if (errEl) errEl.classList.add('visible');
  }

  function hideError(id) {
    const errEl = document.getElementById(id + '-error');
    if (errEl) errEl.classList.remove('visible');
  }

  function validateCurrentStep() {
    const validator = VALIDATIONS[currentStep];
    if (validator) return validator();
    return true;
  }

  // ======================== COLLECT STATE ========================
  function collectFormState() {
    formState = {};
    // All text/email/tel/number/date inputs
    form.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="range"]), select, textarea').forEach(el => {
      if (el.name) {
        let val = el.value.trim();
        if (el.classList.contains('currency-input')) {
          val = val.replace(/[$,\s]/g, '');
        }
        formState[el.name] = val;
      }
    });
    // Hidden fields (yes/no, chips)
    form.querySelectorAll('input[type="hidden"]').forEach(el => {
      if (el.name) formState[el.name] = el.value;
    });
    // Radio buttons
    form.querySelectorAll('input[type="radio"]:checked').forEach(el => {
      formState[el.name] = el.value;
    });
    // Checkboxes
    form.querySelectorAll('input[type="checkbox"]').forEach(el => {
      if (el.name) formState[el.name] = el.checked ? 'Yes' : 'No';
    });
    // Range
    const riskComfort = document.getElementById('risk_comfort');
    if (riskComfort) formState.risk_comfort = riskComfort.value;

    // Repeating groups
    collectRepeatingGroups();
  }

  function collectRepeatingGroups() {
    // Investments
    const invItems = document.querySelectorAll('#investments-group .repeating-item');
    if (invItems.length > 0) {
      const investments = [];
      invItems.forEach((item, i) => {
        investments.push({
          provider: item.querySelector(`[name="inv_provider_${i}"]`)?.value || '',
          type: item.querySelector(`[name="inv_type_${i}"]`)?.value || '',
          value: item.querySelector(`[name="inv_value_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
        });
      });
      formState._investments = JSON.stringify(investments);
    }

    // Properties
    const propItems = document.querySelectorAll('#property-group .repeating-item');
    if (propItems.length > 0) {
      const properties = [];
      propItems.forEach((item, i) => {
        properties.push({
          address: item.querySelector(`[name="prop_address_${i}"]`)?.value || '',
          use: item.querySelector(`[name="prop_use_${i}"]`)?.value || '',
          ownership: item.querySelector(`[name="prop_ownership_${i}"]`)?.value || '',
          value: item.querySelector(`[name="prop_value_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
          weekly_rent: item.querySelector(`[name="prop_rent_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
        });
      });
      formState._properties = JSON.stringify(properties);
    }

    // Mortgages
    const mortItems = document.querySelectorAll('#mortgages-group .repeating-item');
    if (mortItems.length > 0) {
      const mortgages = [];
      mortItems.forEach((item, i) => {
        mortgages.push({
          lender: item.querySelector(`[name="mort_lender_${i}"]`)?.value || '',
          balance: item.querySelector(`[name="mort_balance_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
          rate: item.querySelector(`[name="mort_rate_${i}"]`)?.value || '',
          rate_type: item.querySelector(`[name="mort_rate_type_${i}"]`)?.value || '',
          rate_expiry: item.querySelector(`[name="mort_rate_expiry_${i}"]`)?.value || '',
          limit: item.querySelector(`[name="mort_limit_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
          repayment: item.querySelector(`[name="mort_repayment_${i}"]`)?.value?.replace(/[$,\s]/g, '') || '',
          frequency: item.querySelector(`[name="mort_frequency_${i}"]`)?.value || '',
          purpose: item.querySelector(`[name="mort_purpose_${i}"]`)?.value || '',
        });
      });
      formState._mortgages = JSON.stringify(mortgages);
    }
  }

  // ======================== YES/NO BUTTONS ========================
  document.querySelectorAll('.yesno-group').forEach(group => {
    const fieldName = group.dataset.field;
    const hiddenInput = document.getElementById(fieldName);
    group.querySelectorAll('.yesno-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.yesno-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        if (hiddenInput) hiddenInput.value = btn.dataset.value;
        formState[fieldName] = btn.dataset.value;
        hideError(fieldName);
        updateConditionals();
      });
    });
  });

  // ======================== RADIO OPTIONS — VISUAL ========================
  document.querySelectorAll('.radio-option input[type="radio"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const group = radio.closest('.radio-group');
      group.querySelectorAll('.radio-option').forEach(opt => opt.classList.remove('selected'));
      radio.closest('.radio-option').classList.add('selected');
      hideError(radio.name);
    });
  });

  // ======================== CONSENT CHECKBOXES ========================
  document.querySelectorAll('.consent-option').forEach(opt => {
    const cb = opt.querySelector('input[type="checkbox"]');
    opt.addEventListener('click', (e) => {
      if (e.target !== cb) cb.checked = !cb.checked;
      opt.classList.toggle('selected', cb.checked);
      document.getElementById('consent-error')?.classList.remove('visible');
    });
  });

  // ======================== CHIPS (Multi-Select) ========================
  document.querySelectorAll('.chip-group').forEach(group => {
    const fieldName = group.dataset.field;
    const maxSel = parseInt(group.dataset.max || '99', 10);
    const hiddenInput = document.getElementById(fieldName);
    let selected = [];

    group.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const val = chip.dataset.value;

        if (val === 'None') {
          // Deselect all others
          selected = ['None'];
          group.querySelectorAll('.chip').forEach(c => {
            c.classList.remove('selected', 'disabled');
            if (c.dataset.value === 'None') c.classList.add('selected');
          });
        } else {
          // Remove "None" if selected
          selected = selected.filter(v => v !== 'None');
          group.querySelector('.chip[data-value="None"]')?.classList.remove('selected');

          if (selected.includes(val)) {
            selected = selected.filter(v => v !== val);
            chip.classList.remove('selected');
          } else {
            if (selected.length < maxSel) {
              selected.push(val);
              chip.classList.add('selected');
            }
          }

          // Disable others if at max
          group.querySelectorAll('.chip').forEach(c => {
            if (!selected.includes(c.dataset.value) && c.dataset.value !== 'None') {
              c.classList.toggle('disabled', selected.length >= maxSel);
            }
          });
        }

        if (hiddenInput) hiddenInput.value = selected.join(', ');
        formState[fieldName] = selected.join(', ');
        updateConditionals();
      });
    });
  });

  // ======================== CONDITIONALS ========================
  function updateConditionals() {
    // Dependents ages
    toggleConditional('dependents-ages-field', () => {
      const v = parseInt(document.getElementById('dependents')?.value || '0', 10);
      return v > 0;
    });

    // Tax country
    toggleConditional('tax-country-field', () => formState.nz_tax_resident === 'No');

    // Partner fields
    toggleConditional('partner-fields', () => formState.include_partner === 'Yes');

    // Term deposits
    toggleConditional('term-deposits-fields', () => formState.has_term_deposits === 'Yes');

    // Investments
    toggleConditional('investments-fields', () => {
      if (formState.has_investments === 'Yes') {
        if (document.querySelectorAll('#investments-group .repeating-item').length === 0) {
          addRepeatingItem('investment');
        }
        return true;
      }
      return false;
    });

    // Property
    toggleConditional('property-fields', () => {
      if (formState.has_property === 'Yes') {
        if (document.querySelectorAll('#property-group .repeating-item').length === 0) {
          addRepeatingItem('property');
        }
        return true;
      }
      return false;
    });

    // Vehicles
    toggleConditional('vehicles-fields', () => formState.has_vehicles === 'Yes');

    // Mortgages
    toggleConditional('mortgages-fields', () => {
      if (formState.has_mortgages === 'Yes') {
        if (document.querySelectorAll('#mortgages-group .repeating-item').length === 0) {
          addRepeatingItem('mortgage');
        }
        return true;
      }
      return false;
    });

    // Credit cards
    toggleConditional('credit-card-fields', () => formState.has_credit_cards === 'Yes');

    // Personal loans
    toggleConditional('personal-loan-fields', () => formState.has_personal_loans === 'Yes');

    // Student loan
    toggleConditional('student-loan-fields', () => formState.has_student_loan === 'Yes');

    // Guarantees
    toggleConditional('guarantees-fields', () => formState.has_guarantees === 'Yes');

    // KiwiSaver fields
    toggleConditional('kiwisaver-fields', () => formState.has_kiwisaver === 'Yes');

    // KiwiSaver other provider
    toggleConditional('ks-other-provider-field', () => {
      const sel = document.getElementById('ks_provider');
      return sel && sel.value === 'Other';
    });

    // Big expenses
    toggleConditional('big-expenses-fields', () => formState.has_big_expenses === 'Yes');

    // Investment loss response
    toggleConditional('loss-response-field', () => formState.significant_loss === 'Yes');

    // Other income amount
    toggleConditional('other-income-amount-field', () => {
      const val = formState.other_income_sources || '';
      return val && val !== 'None' && val !== '';
    });

    // Rental income
    toggleConditional('rental-income-field', () => {
      const val = formState.other_income_sources || '';
      return val.includes('Rental income');
    });
  }

  function toggleConditional(id, condition) {
    const el = document.getElementById(id);
    if (!el) return;
    const show = condition();
    el.classList.toggle('visible', show);
  }

  // Watch key fields for conditional updates
  document.getElementById('dependents')?.addEventListener('input', updateConditionals);
  document.getElementById('relationship_status')?.addEventListener('change', updateConditionals);
  document.getElementById('ks_provider')?.addEventListener('change', updateConditionals);

  // ======================== REPEATING GROUPS ========================
  function addRepeatingItem(type) {
    let group, html;
    const idx = Date.now(); // unique index

    if (type === 'investment') {
      group = document.getElementById('investments-group');
      const count = group.querySelectorAll('.repeating-item').length;
      html = `
        <div class="repeating-item" data-type="investment">
          <div class="repeating-item-header">
            <span class="repeating-item-title">Investment ${count + 1}</span>
            ${count > 0 ? '<button type="button" class="remove-item-btn" data-remove>Remove</button>' : ''}
          </div>
          <div class="field-group">
            <div class="field">
              <label>Provider name</label>
              <input type="text" name="inv_provider_${count}" placeholder="e.g. Sharesies">
            </div>
            <div class="field-row">
              <div class="field">
                <label>Type</label>
                <select name="inv_type_${count}">
                  <option value="">Select type</option>
                  <option value="Managed fund">Managed fund</option>
                  <option value="ETF">ETF</option>
                  <option value="Shares">Shares</option>
                  <option value="Term deposit">Term deposit</option>
                  <option value="Crypto">Crypto</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="field">
                <label>Current value</label>
                <div class="currency-field">
                  <span class="currency-prefix">$</span>
                  <input type="text" name="inv_value_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 10,000">
                </div>
              </div>
            </div>
          </div>
        </div>`;
    } else if (type === 'property') {
      group = document.getElementById('property-group');
      const count = group.querySelectorAll('.repeating-item').length;
      html = `
        <div class="repeating-item" data-type="property">
          <div class="repeating-item-header">
            <span class="repeating-item-title">Property ${count + 1}</span>
            ${count > 0 ? '<button type="button" class="remove-item-btn" data-remove>Remove</button>' : ''}
          </div>
          <div class="field-group">
            <div class="field">
              <label>Property address</label>
              <input type="text" name="prop_address_${count}" placeholder="e.g. 10 Smith Street, Ponsonby">
            </div>
            <div class="field-row">
              <div class="field">
                <label>Property use</label>
                <select name="prop_use_${count}" class="prop-use-select">
                  <option value="">Select use</option>
                  <option value="Owner-occupied">Owner-occupied</option>
                  <option value="Rental">Rental</option>
                  <option value="Holiday home">Holiday home</option>
                  <option value="Vacant land">Vacant land</option>
                </select>
              </div>
              <div class="field">
                <label>Ownership</label>
                <select name="prop_ownership_${count}">
                  <option value="">Select</option>
                  <option value="Sole">Sole</option>
                  <option value="Joint">Joint</option>
                  <option value="Trust">Trust</option>
                  <option value="Company">Company</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label>Estimated value</label>
              <div class="currency-field">
                <span class="currency-prefix">$</span>
                <input type="text" name="prop_value_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 850,000">
              </div>
            </div>
            <div class="field conditional prop-rent-field" data-prop-idx="${count}">
              <label>Weekly rent</label>
              <div class="currency-field">
                <span class="currency-prefix">$</span>
                <input type="text" name="prop_rent_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 650">
              </div>
            </div>
          </div>
        </div>`;
    } else if (type === 'mortgage') {
      group = document.getElementById('mortgages-group');
      const count = group.querySelectorAll('.repeating-item').length;
      html = `
        <div class="repeating-item" data-type="mortgage">
          <div class="repeating-item-header">
            <span class="repeating-item-title">Loan Split ${count + 1}</span>
            ${count > 0 ? '<button type="button" class="remove-item-btn" data-remove>Remove</button>' : ''}
          </div>
          <div class="field-group">
            <div class="field">
              <label>Lender</label>
              <input type="text" name="mort_lender_${count}" placeholder="e.g. ANZ">
            </div>
            <div class="field-row-3">
              <div class="field">
                <label>Current balance</label>
                <div class="currency-field">
                  <span class="currency-prefix">$</span>
                  <input type="text" name="mort_balance_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 450,000">
                </div>
              </div>
              <div class="field">
                <label>Interest rate %</label>
                <input type="number" name="mort_rate_${count}" step="0.01" min="0" max="20" placeholder="e.g. 6.49">
              </div>
              <div class="field">
                <label>Rate type</label>
                <select name="mort_rate_type_${count}" class="mort-rate-type-select">
                  <option value="">Select</option>
                  <option value="Fixed">Fixed</option>
                  <option value="Floating">Floating</option>
                  <option value="Offset">Offset</option>
                  <option value="Revolving">Revolving</option>
                </select>
              </div>
            </div>
            <div class="field conditional mort-expiry-field" data-mort-idx="${count}">
              <label>Rate expiry date</label>
              <input type="date" name="mort_rate_expiry_${count}">
            </div>
            <div class="field conditional mort-limit-field" data-mort-idx="${count}">
              <label>Limit</label>
              <div class="currency-field">
                <span class="currency-prefix">$</span>
                <input type="text" name="mort_limit_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 50,000">
              </div>
            </div>
            <div class="field-row-3">
              <div class="field">
                <label>Repayment amount</label>
                <div class="currency-field">
                  <span class="currency-prefix">$</span>
                  <input type="text" name="mort_repayment_${count}" class="currency-input" inputmode="numeric" placeholder="e.g. 2,800">
                </div>
              </div>
              <div class="field">
                <label>Frequency</label>
                <select name="mort_frequency_${count}">
                  <option value="">Select</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Fortnightly">Fortnightly</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
              <div class="field">
                <label>Loan purpose</label>
                <select name="mort_purpose_${count}">
                  <option value="">Select</option>
                  <option value="Owner-occupied">Owner-occupied</option>
                  <option value="Investment property">Investment property</option>
                  <option value="Renovation">Renovation</option>
                  <option value="Debt consolidation">Debt consolidation</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>`;
    }

    if (group && html) {
      group.insertAdjacentHTML('beforeend', html);
      initCurrencyInputs();
      initRepeatingItemEvents(group);
    }
  }

  function initRepeatingItemEvents(group) {
    group.querySelectorAll('.remove-item-btn[data-remove]').forEach(btn => {
      btn.onclick = () => {
        btn.closest('.repeating-item').remove();
        // Re-number titles
        group.querySelectorAll('.repeating-item').forEach((item, i) => {
          const title = item.querySelector('.repeating-item-title');
          if (title) {
            const type = item.dataset.type;
            const label = type === 'mortgage' ? 'Loan Split' : type.charAt(0).toUpperCase() + type.slice(1);
            title.textContent = `${label} ${i + 1}`;
          }
        });
      };
    });

    // Property use → show/hide rent
    group.querySelectorAll('.prop-use-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const item = sel.closest('.repeating-item');
        const rentField = item.querySelector('.prop-rent-field');
        if (rentField) {
          const show = sel.value === 'Rental' || sel.value === 'Holiday home';
          rentField.classList.toggle('visible', show);
        }
      });
    });

    // Mortgage rate type → show/hide expiry or limit
    group.querySelectorAll('.mort-rate-type-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const item = sel.closest('.repeating-item');
        const expiryField = item.querySelector('.mort-expiry-field');
        const limitField = item.querySelector('.mort-limit-field');
        if (expiryField) expiryField.classList.toggle('visible', sel.value === 'Fixed');
        if (limitField) limitField.classList.toggle('visible', sel.value === 'Offset' || sel.value === 'Revolving');
      });
    });
  }

  // Add item buttons
  document.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => addRepeatingItem(btn.dataset.add));
  });

  // ======================== CURRENCY FORMATTING ========================
  function initCurrencyInputs() {
    document.querySelectorAll('.currency-input').forEach(input => {
      if (input.dataset.currencyBound) return;
      input.dataset.currencyBound = 'true';

      input.addEventListener('blur', () => {
        let raw = input.value.replace(/[$,\s]/g, '');
        if (raw && !isNaN(Number(raw))) {
          const num = parseFloat(raw);
          input.value = num.toLocaleString('en-NZ', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        }
      });

      input.addEventListener('focus', () => {
        let raw = input.value.replace(/[$,\s]/g, '');
        input.value = raw;
      });
    });
  }

  initCurrencyInputs();

  // ======================== SLIDER ========================
  const riskSlider = document.getElementById('risk_comfort');
  const riskValue = document.getElementById('risk-comfort-value');
  if (riskSlider && riskValue) {
    riskSlider.addEventListener('input', () => {
      riskValue.textContent = riskSlider.value;
    });
  }

  // ======================== KEYBOARD NAVIGATION ========================
  form.addEventListener('keydown', (e) => {
    if (isSubmitting || e.defaultPrevented || e.isComposing || e.key !== 'Enter') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

    // Keep native keyboard activation for buttons, links, and choice controls.
    if (!e.target.matches('input[type="text"], input[type="email"], input[type="tel"], input[type="number"]')) return;

    const step = e.target.closest('.step.active');
    const action = step?.querySelector('[data-submit], [data-next]');
    if (action) {
      e.preventDefault();
      action.click();
    }
  });

  // ======================== BUTTON EVENT DELEGATION ========================
  form.addEventListener('click', (e) => {
    const nextBtn = e.target.closest('[data-next]');
    const prevBtn = e.target.closest('[data-prev]');
    const submitBtnEl = e.target.closest('[data-submit]');

    if (nextBtn) {
      collectFormState();
      if (validateCurrentStep()) {
        nextStep();
      }
    } else if (prevBtn) {
      collectFormState();
      prevStep();
    } else if (submitBtnEl) {
      collectFormState();
      if (validateCurrentStep()) {
        submitForm();
      }
    }
  });

  // ======================== SUBMISSION ========================
  async function submitForm() {
    if (isSubmitting) return;
    isSubmitting = true;

    const btn = submitBtn;
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span> Submitting…';
    btn.disabled = true;

    collectFormState();

    // Build form data for Formspree
    const data = new FormData();

    // Add a subject line
    data.append('_subject', `SONA Onboarding: ${formState.preferred_name || formState.full_legal_name || 'New client'}`);

    // Section 1: Personal Details
    data.append('--- PERSONAL DETAILS ---', '');
    data.append('Preferred Name', formState.preferred_name || '');
    data.append('Full Legal Name', formState.full_legal_name || '');
    data.append('Date of Birth', formState.date_of_birth || '');
    data.append('Mobile', formState.mobile || '');
    data.append('Email', formState.email || '');
    data.append('IRD Number', formState.ird_number || '');

    data.append('--- ADDRESS ---', '');
    data.append('Street Address', formState.street_address || '');
    data.append('Address Line 2', formState.address_line2 || '');
    data.append('City', formState.city || '');
    data.append('Region', formState.region || '');
    data.append('Post Code', formState.postcode || '');
    data.append('Country', formState.country || '');

    data.append('--- PERSONAL CIRCUMSTANCES ---', '');
    data.append('Relationship Status', formState.relationship_status || '');
    data.append('Number of Dependents', formState.dependents || '0');
    data.append('Ages of Dependents', formState.dependents_ages || '');
    data.append('NZ Citizen/PR', formState.nz_citizen || '');
    data.append('NZ Tax Resident', formState.nz_tax_resident || '');
    data.append('Tax Country', formState.tax_country || '');

    data.append('--- PARTNER ---', '');
    data.append('Include Partner', formState.include_partner || 'No');
    data.append('Partner Name', formState.partner_name || '');
    data.append('Partner DOB', formState.partner_dob || '');
    data.append('Partner Email', formState.partner_email || '');
    data.append('Partner IRD', formState.partner_ird || '');

    data.append('--- CONSENT ---', '');
    data.append('Consent to Collect', formState.consent_collect || '');
    data.append('Consent to Share', formState.consent_share || '');

    // Section 2: Financial Position
    data.append('--- CASH & SAVINGS ---', '');
    data.append('Total Savings NZD', formState.total_savings || '');
    data.append('Main Banks', formState.main_banks || '');

    data.append('--- TERM DEPOSITS ---', '');
    data.append('Has Term Deposits', formState.has_term_deposits || 'No');
    data.append('Term Deposit Value NZD', formState.term_deposit_value || '');

    data.append('--- INVESTMENTS ---', '');
    data.append('Has Investments', formState.has_investments || 'No');
    if (formState._investments) data.append('Investments Detail', formState._investments);

    data.append('--- PROPERTY ---', '');
    data.append('Has Property', formState.has_property || 'No');
    if (formState._properties) data.append('Properties Detail', formState._properties);

    data.append('--- VEHICLES & ASSETS ---', '');
    data.append('Has Vehicles', formState.has_vehicles || 'No');
    data.append('Vehicle Details', formState.vehicle_details || '');
    data.append('Vehicle Value NZD', formState.vehicle_value || '');
    data.append('Other Assets', formState.other_assets || '');

    data.append('--- MORTGAGES ---', '');
    data.append('Has Mortgages', formState.has_mortgages || 'No');
    if (formState._mortgages) data.append('Mortgages Detail', formState._mortgages);

    data.append('--- OTHER DEBTS ---', '');
    data.append('Has Credit Cards', formState.has_credit_cards || 'No');
    data.append('CC Provider', formState.cc_provider || '');
    data.append('CC Limit NZD', formState.cc_limit || '');
    data.append('CC Balance NZD', formState.cc_balance || '');
    data.append('Has Personal Loans', formState.has_personal_loans || 'No');
    data.append('PL Lender', formState.pl_lender || '');
    data.append('PL Purpose', formState.pl_purpose || '');
    data.append('PL Balance NZD', formState.pl_balance || '');
    data.append('PL Repayment NZD', formState.pl_repayment || '');
    data.append('PL Frequency', formState.pl_frequency || '');
    data.append('Has Student Loan', formState.has_student_loan || 'No');
    data.append('Student Loan Balance NZD', formState.student_loan_balance || '');
    data.append('Has Guarantees', formState.has_guarantees || 'No');
    data.append('Guarantee Details', formState.guarantee_details || '');

    data.append('--- INCOME ---', '');
    data.append('Employment Status', formState.employment_status || '');
    data.append('Employer/Role', formState.employer_name || '');
    data.append('Annual Income NZD', formState.annual_income || '');
    data.append('Other Income Sources', formState.other_income_sources || '');
    data.append('Other Income Annual NZD', formState.other_income_annual || '');
    data.append('Weekly Rental Income NZD', formState.weekly_rental_income || '');

    data.append('--- EXPENSES ---', '');
    data.append('Monthly Expenses NZD', formState.monthly_expenses || '');
    data.append('Has Big Expenses', formState.has_big_expenses || 'No');
    data.append('Big Expenses Details', formState.big_expenses_details || '');

    // Section 3: KiwiSaver
    data.append('--- KIWISAVER ---', '');
    data.append('Has KiwiSaver', formState.has_kiwisaver || '');
    data.append('KS Provider', formState.ks_provider || '');
    data.append('KS Provider Other', formState.ks_provider_other || '');
    data.append('KS Fund Name', formState.ks_fund_name || '');
    data.append('KS Balance NZD', formState.ks_balance || '');
    data.append('KS Contribution Rate', formState.ks_contribution_rate || '');
    data.append('KS PIR Rate', formState.ks_pir_rate || '');

    data.append('--- KIWISAVER GOALS ---', '');
    data.append('KS Goal', formState.ks_goal || '');
    data.append('KS Time Horizon', formState.ks_time_horizon || '');
    data.append('KS First Home Used', formState.ks_first_home_used || '');
    data.append('Desired Retirement Age', formState.desired_retirement_age || '');

    data.append('--- INVESTMENT EXPERIENCE ---', '');
    data.append('Investment Experience', formState.investment_experience || '');
    data.append('Significant Loss', formState.significant_loss || '');
    data.append('Loss Response', formState.loss_response || '');

    data.append('--- RISK TOLERANCE ---', '');
    data.append('Risk 15% Drop', formState.risk_15 || '');
    data.append('Risk 40% Drop', formState.risk_40 || '');
    data.append('Absorb 20% Drop', formState.absorb_20_drop || '');
    data.append('Risk Comfort (1-10)', formState.risk_comfort || '');

    data.append('--- INVESTMENT PRIORITIES ---', '');
    data.append('Investment Priorities', formState.investment_priorities || '');

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' },
      });

      if (response.ok) {
        // Success → go to end screen
        showEndScreen();
      } else {
        throw new Error('Submission failed');
      }
    } catch (err) {
      // Even for PLACEHOLDER, show end screen for demo purposes
      if (FORMSPREE_ENDPOINT.includes('PLACEHOLDER')) {
        showEndScreen();
      } else {
        btn.innerHTML = 'Retry Submission';
        btn.disabled = false;
        isSubmitting = false;
        alert('There was an error submitting the form. Please try again.');
      }
    }
  }

  function showEndScreen() {
    const name = formState.preferred_name || 'there';
    document.getElementById('end-name').textContent = name;
    document.getElementById('summary-name').textContent = formState.full_legal_name || formState.preferred_name || '—';
    document.getElementById('summary-email').textContent = formState.email || '—';
    document.getElementById('summary-time').textContent = new Date().toLocaleString('en-NZ', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    isSubmitting = false;
    goToStep(20, 'forward');
  }

  // ======================== INIT ========================
  // Read hash on load
  const initialStep = readHash();
  if (initialStep !== 1) {
    // Directly show the step without animation
    document.querySelector('.step[data-step="1"]').classList.remove('active');
    document.querySelector(`.step[data-step="${initialStep}"]`).classList.add('active');
    currentStep = initialStep;
  }
  setHash(currentStep);
  updateProgress();

  // Clear errors on input
  form.addEventListener('input', (e) => {
    if (e.target.name) {
      hideError(e.target.name);
      e.target.classList.remove('error');
    }
  });
  form.addEventListener('change', (e) => {
    if (e.target.name) {
      hideError(e.target.name);
      e.target.classList.remove('error');
      collectFormState();
      updateConditionals();
    }
  });

})();
