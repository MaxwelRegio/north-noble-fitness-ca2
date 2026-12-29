// MW: Add the current year wherever the footer includes a year placeholder.
const yearElement = document.getElementById('year');
if (yearElement) yearElement.textContent = new Date().getFullYear();

// MW: Set up the theme toggle. The selected theme is remembered in this browser.
const themeToggle = document.getElementById('theme-toggle');
let theme = document.documentElement.dataset.theme || 'light';

// The CSS uses this data attribute to choose the light or dark colour rules.
function applyTheme(nextTheme) {
  document.documentElement.dataset.theme = nextTheme;
  if (!themeToggle) return;

  const isDark = nextTheme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(isDark));
}

applyTheme(theme);

// When the button is clicked, save the new choice so it stays selected after a refresh.
if (themeToggle) {
  themeToggle.addEventListener('click', function () {
    theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('north-noble-theme', theme);
    } catch (error) {
      console.warn('Theme preference could not be saved; it will reset on the next visit.', error);
    }
    applyTheme(theme);
  });
}

// MW: Show whether the fictional Dublin studio is open using its published hours.
// TGS: Recalculated every minute so the live region reflects real changes.
const openStatus = document.getElementById('open-status');
if (openStatus) {
  let lastStatus = '';

  function getDublinStatus(now) {
    const parts = new Intl.DateTimeFormat('en-IE', {
      timeZone: 'Europe/Dublin',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23'
    }).formatToParts(now);

    const nowParts = {};
    parts.forEach(function (part) {
      nowParts[part.type] = part.value;
    });

    const minutes = (Number(nowParts.hour) * 60) + Number(nowParts.minute);
    const weekend = nowParts.weekday === 'Sat' || nowParts.weekday === 'Sun';
    const opening = weekend ? (8 * 60) : (6 * 60 + 30);
    const closing = weekend ? (17 * 60) : (21 * 60);

    if (minutes < opening || minutes >= closing) return 'Closed now';
    return 'Open now · ' + (weekend ? 'until 17:00' : 'until 21:00');
  }

  function renderStatus() {
    const status = getDublinStatus(new Date());
    // Only write when the text changes, so the live region announces real
    // transitions instead of repeating itself every minute.
    if (status !== lastStatus) {
      lastStatus = status;
      openStatus.textContent = status;
    }
  }

  renderStatus();
  setInterval(renderStatus, 60000);
}

// MW: Class filters update visible cards, button state and the live status.
const filterButtons = document.querySelectorAll('.filter-btn');
const classCards = document.querySelectorAll('.class-card');
const filterStatus = document.getElementById('filter-status');

function applyClassFilter(filter) {
  let count = 0;
  classCards.forEach(function (card) {
    const visible = filter === 'all' || card.dataset.category === filter;
    card.classList.toggle('is-hidden', !visible);
    if (visible) count += 1;
  });
  filterButtons.forEach(function (button) {
    const active = button.dataset.filter === filter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  if (filterStatus) {
    const label = filter === 'all' ? 'all' : filter;
    filterStatus.textContent = filter === 'all'
      ? 'Showing all ' + count + ' classes'
      : 'Showing ' + count + ' ' + label + ' classes';
  }
}

// Connect each filter button to the function above.
filterButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    applyClassFilter(button.dataset.filter);
  });
});

// Home-page links can open the timetable with a category already selected in the URL.
const initialFilter = new URLSearchParams(window.location.search).get('type');
if (['strength', 'yoga', 'pilates'].includes(initialFilter)) {
  applyClassFilter(initialFilter);
}

// MW: Calculator estimates four weeks and discounts two or more weekly sessions.
const classSelect = document.getElementById('class-select');
const sessionsSelect = document.getElementById('sessions-select');
const priceOutput = document.getElementById('price-output');
const priceBreakdown = document.getElementById('price-breakdown');
const WEEKS = 4;
const DISCOUNT_RATE = 0.1;

function updatePrice() {
  if (!classSelect || !priceOutput) return;
  const price = Number(classSelect.selectedOptions[0].dataset.price);
  const sessions = sessionsSelect ? Number(sessionsSelect.value) : 1;
  const subtotal = price * sessions * WEEKS;
  const discount = sessions >= 2 ? subtotal * DISCOUNT_RATE : 0;

  priceOutput.textContent = formatEuro(subtotal - discount);
  if (priceBreakdown) {
    priceBreakdown.textContent = formatEuro(price) + ' × ' + sessions + ' per week × ' + WEEKS + ' weeks' +
      (discount ? ' − 10% multi-session saving' : '');
  }
  const bookLink = document.getElementById('book-link');
  if (bookLink) {
    bookLink.href = 'contact.html?class=' + encodeURIComponent(classSelect.value) + '#booking';
  }
}

function formatEuro(amount) {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(amount);
}

if (classSelect) {
  classSelect.addEventListener('change', updatePrice);
  if (sessionsSelect) sessionsSelect.addEventListener('change', updatePrice);
  updatePrice();
}

// MW: Choose class selects its named option and moves focus to the calculator.
document.querySelectorAll('[data-class]').forEach(function (button) {
  button.addEventListener('click', function () {
    if (!classSelect) return;
    classSelect.value = button.dataset.class;
    updatePrice();
    const bookingStrip = document.querySelector('.booking-strip');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (bookingStrip) bookingStrip.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    classSelect.focus({ preventScroll: true });
  });
});

// Only the contact page has this form, so the checks are added only when it is present.
const form = document.getElementById('booking-form');
if (form) {
  const fields = {
    name: { control: document.getElementById('name'), message: 'Please enter at least 2 characters.' },
    email: { control: document.getElementById('email'), message: 'Please enter a valid email address.' },
    phone: { control: document.getElementById('phone'), message: 'Please enter a valid phone number.' },
    interest: { control: document.getElementById('interest'), message: 'Please choose a class.' },
    date: { control: document.getElementById('date'), message: 'Please choose today or a future date.' },
    consent: { control: document.getElementById('consent'), message: 'Please confirm that we may contact you.' }
  };

  // Keep the minimum date aligned with the studio's Dublin time zone.
  const dateParts = new Intl.DateTimeFormat('en-IE', {
    timeZone: 'Europe/Dublin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const dublinDate = {};
  dateParts.forEach(function (part) {
    dublinDate[part.type] = part.value;
  });
  fields.date.control.min = dublinDate.year + '-' + dublinDate.month + '-' + dublinDate.day;

  // Preselect a class passed from the classes page, if it matches an available option.
  const requestedClass = new URLSearchParams(window.location.search).get('class');
  const interestSelect = fields.interest.control;
  if (requestedClass && Array.from(interestSelect.options).some(function (option) {
    return option.value === requestedClass;
  })) {
    interestSelect.value = requestedClass;
  }

  // Check the browser's required-field rules, plus the extra name, email and phone checks for this form.
  function validateField(key) {
    const item = fields[key];
    const control = item.control;
    let valid = control.checkValidity();
    if (key === 'name' && control.value.trim().length < 2) valid = false;
    if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(control.value.trim())) valid = false;
    if (key === 'phone') {
      const phone = control.value.trim();
      const digitCount = phone.replace(/\D/g, '').length;
      if (!/^[0-9+() -]{7,}$/.test(phone) || digitCount < 7) valid = false;
    }

    const error = document.getElementById(key + '-error');
    control.classList.toggle('is-invalid', !valid);
    control.setAttribute('aria-invalid', String(!valid));
    if (error) error.textContent = valid ? '' : item.message;
    return valid;
  }

  Object.keys(fields).forEach(function (key) {
    fields[key].control.addEventListener(key === 'consent' ? 'change' : 'blur', function () {
      validateField(key);
    });
    fields[key].control.addEventListener('input', function () {
      if (fields[key].control.classList.contains('is-invalid')) validateField(key);
    });
  });

  // Keep the visitor informed about how much of the optional message limit they have used.
  const message = document.getElementById('message');
  const messageCount = document.getElementById('message-count');

  function updateMessageCount() {
    messageCount.textContent = message.value.length + ' / 500 characters';
  }

  message.addEventListener('input', updateMessageCount);
  updateMessageCount(); // TGS: Sync the counter with any text the browser restored

  // Stop the normal page submission so the form can show its own validation and confirmation message.
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    let valid = true;
    Object.keys(fields).forEach(function (key) {
      if (!validateField(key)) valid = false;
    });
    const success = document.getElementById('form-success');
    if (valid) {
      success.hidden = false;
      // TGS: Guard against no radio being selected, which would throw on .value
      const preferredTime = form.querySelector('input[name="time"]:checked');
      const timeLabel = preferredTime && preferredTime.value === 'evening' ? 'evening' : 'morning';
      success.textContent = 'Thank you, ' + fields.name.control.value.trim() + '. Your request for ' +
        fields.interest.control.value + ' on ' + fields.date.control.value + ' in the ' + timeLabel +
        ' has been received. We will be in touch soon.';
      success.focus();
      form.reset();
      updateMessageCount();
      Object.keys(fields).forEach(function (key) {
        fields[key].control.classList.remove('is-invalid');
        fields[key].control.setAttribute('aria-invalid', 'false');
      });
    } else {
      success.hidden = true;
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
    }
  });
}

//Thiago starting now test 
