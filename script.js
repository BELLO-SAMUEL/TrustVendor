'use strict';

// Change this value if the advertised store discount changes.
const DISCOUNT_PERCENT = 20;
// Use the international WhatsApp number format without +, spaces or punctuation.
const WHATSAPP_NUMBER = '2349137349200';
const CURRENCY = 'USD';

const menuToggle = document.getElementById('menuToggle');
const primaryNav = document.getElementById('primaryNav');
const searchInput = document.getElementById('siteSearch');
const clearSearchButton = document.getElementById('clearSearch');
const searchStatus = document.getElementById('searchStatus');
const filterButtons = [...document.querySelectorAll('[data-category-filter]')];
const productCards = [...document.querySelectorAll('.product-card')];
const productShelves = [...document.querySelectorAll('[data-shelf]')];
const serviceChips = [...document.querySelectorAll('.service-chip')];
const noProductsMessage = document.getElementById('noProducts');
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

let activeCategory = 'all';

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.%$+\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatMoney(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

function applyDiscountPrices() {
  productCards.forEach((card) => {
    const originalPrice = Number(card.dataset.price);
    if (!Number.isFinite(originalPrice) || originalPrice < 0) return;

    const salePrice = originalPrice * (1 - DISCOUNT_PERCENT / 100);
    const saleElement = card.querySelector('[data-sale-price]');
    const originalElement = card.querySelector('[data-original-price]');
    const badge = card.querySelector('.discount-pill');

    if (saleElement) saleElement.textContent = formatMoney(salePrice);
    if (originalElement) originalElement.textContent = formatMoney(originalPrice);
    if (badge) badge.textContent = `−${DISCOUNT_PERCENT}%`;
  });

  const discountNumber = document.querySelector('.offer-discount');
  const offerDescription = document.querySelector('.offer-description');
  if (discountNumber) discountNumber.setAttribute('aria-label', `${DISCOUNT_PERCENT} percent off`);
  if (offerDescription) {
    offerDescription.textContent = `Enjoy ${DISCOUNT_PERCENT}% off the listed items. Ask us to confirm availability and your final price when ordering.`;
  }
}

function productMatchesSearch(card, searchTokens) {
  if (searchTokens.length === 0) return true;
  // Search the actual card copy and extra aliases in data-search (e.g. Wi-Fi/wireless, USB/flash drive).
  const searchableText = normalizeText(`${card.dataset.search || ''} ${card.textContent || ''} ${card.dataset.price || ''}`);
  return searchTokens.every((token) => searchableText.includes(token));
}

function serviceMatchesSearch(chip, searchTokens) {
  if (searchTokens.length === 0) return true;
  const searchableText = normalizeText(`${chip.dataset.serviceSearch || ''} ${chip.textContent || ''}`);
  return searchTokens.every((token) => searchableText.includes(token));
}

function updateSearchAndFilters() {
  const rawQuery = searchInput.value.trim();
  const query = normalizeText(rawQuery);
  const searchTokens = query ? query.split(' ').filter(Boolean) : [];
  let visibleProductCount = 0;
  let visibleServiceCount = 0;

  productCards.forEach((card) => {
    const categoryMatches = activeCategory === 'all' || card.dataset.category === activeCategory;
    const textMatches = productMatchesSearch(card, searchTokens);
    const isVisible = categoryMatches && textMatches;
    card.hidden = !isVisible;
    if (isVisible) visibleProductCount += 1;
  });

  productShelves.forEach((shelf) => {
    const hasVisibleCard = [...shelf.querySelectorAll('.product-card')].some((card) => !card.hidden);
    shelf.hidden = !hasVisibleCard;
  });

  serviceChips.forEach((chip) => {
    const isVisible = serviceMatchesSearch(chip, searchTokens);
    chip.hidden = !isVisible;
    if (isVisible) visibleServiceCount += 1;
  });

  clearSearchButton.hidden = rawQuery.length === 0;
  noProductsMessage.hidden = visibleProductCount > 0 || searchTokens.length === 0;

  if (searchTokens.length === 0 && activeCategory === 'all') {
    searchStatus.textContent = `Browse ${productCards.length} gadgets and ${serviceChips.length} services. Swipe each product row to see more.`;
  } else if (searchTokens.length === 0) {
    const categoryName = activeCategory === 'desktops' ? 'desktops' : activeCategory === 'laptops' ? 'laptops' : 'accessories';
    searchStatus.textContent = `Showing ${visibleProductCount} ${categoryName} product${visibleProductCount === 1 ? '' : 's'}.`;
  } else {
    const quotedQuery = `“${rawQuery}”`;
    if (visibleProductCount === 0 && visibleServiceCount === 0) {
      searchStatus.textContent = `No products or services found for ${quotedQuery}. Try another product name, feature or category.`;
    } else {
      searchStatus.textContent = `For ${quotedQuery}: ${visibleProductCount} product${visibleProductCount === 1 ? '' : 's'} and ${visibleServiceCount} service${visibleServiceCount === 1 ? '' : 's'} found.`;
    }
  }
}

// Mobile menu: the text character is intentionally used instead of an icon library.
menuToggle.addEventListener('click', () => {
  const isOpen = primaryNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  menuToggle.querySelector('span').textContent = isOpen ? '×' : '☰';
});

primaryNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    primaryNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation menu');
    menuToggle.querySelector('span').textContent = '☰';
  });
});

// Live search: matches partial words in product names, category, descriptions, specs, aliases and services.
searchInput.addEventListener('input', updateSearchAndFilters);
clearSearchButton.addEventListener('click', () => {
  searchInput.value = '';
  updateSearchAndFilters();
  searchInput.focus();
});

// Category chips work together with the live search.
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeCategory = button.dataset.categoryFilter || 'all';
    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle('is-active', isActive);
      item.setAttribute('aria-pressed', String(isActive));
    });
    updateSearchAndFilters();
  });
});

// Horizontal carousel arrows. Touch users can also swipe/scroll each product row.
document.querySelectorAll('[data-scroll-target][data-scroll-direction]').forEach((button) => {
  button.addEventListener('click', () => {
    const track = document.getElementById(button.dataset.scrollTarget);
    if (!track) return;
    const direction = Number(button.dataset.scrollDirection) || 1;
    track.scrollBy({ left: direction * Math.max(230, track.clientWidth * 0.78), behavior: 'smooth' });
  });
});

// Lightweight wishlist interaction; this is visual only and is not saved to a server.
document.querySelectorAll('.wishlist-button').forEach((button) => {
  button.addEventListener('click', () => {
    const isSaved = button.getAttribute('aria-pressed') === 'true';
    const nextState = !isSaved;
    button.setAttribute('aria-pressed', String(nextState));
    button.textContent = nextState ? '♥' : '♡';
    const productName = button.closest('.product-card')?.querySelector('h4')?.textContent?.trim() || 'product';
    button.setAttribute('aria-label', `${nextState ? 'Remove' : 'Add'} ${productName} ${nextState ? 'from' : 'to'} wishlist`);
  });
});

// Each order button opens WhatsApp with the selected product, listed price and promotional price.
document.querySelectorAll('[data-order-button]').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.product-card');
    if (!card) return;
    const name = card.querySelector('h4')?.textContent?.trim() || 'a product';
    const originalPrice = Number(card.dataset.price);
    const salePrice = originalPrice * (1 - DISCOUNT_PERCENT / 100);
    const message = [
      'Hello TrustVendor, I would like to enquire about this item:',
      `Product: ${name}`,
      `Listed price: ${formatMoney(originalPrice)}`,
      `Price with the ${DISCOUNT_PERCENT}% offer: ${formatMoney(salePrice)}`,
      'Please confirm availability and the final price. Thank you.'
    ].join('\n');
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
});

// No backend is included, so the contact form prepares a message in WhatsApp rather than pretending to send/store it.
contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const name = document.getElementById('customerName').value.trim();
  const email = document.getElementById('customerEmail').value.trim();
  const subject = document.getElementById('customerSubject').value;
  const messageBody = document.getElementById('customerMessage').value.trim();
  const message = [
    'Hello TrustVendor,',
    '',
    `My name is ${name}.`,
    `Email: ${email}`,
    `Enquiry: ${subject}`,
    '',
    messageBody
  ].join('\n');
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  formStatus.textContent = 'WhatsApp is opening with your prepared message. Please review it and tap Send to deliver it.';
  window.open(url, '_blank', 'noopener,noreferrer');
});

// Keep the copyright year current automatically.
const currentYearElement = document.getElementById('currentYear');
if (currentYearElement) currentYearElement.textContent = new Date().getFullYear();

// Initialize prices and result counts on page load.
applyDiscountPrices();
updateSearchAndFilters();
