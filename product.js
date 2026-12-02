const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

const money = (amount) => `₹${Math.round(amount).toLocaleString('en-IN')}`;
const sizePriceStep = 100;
const officialSourceDomains = [
  'apple.com', 'samsung.com', 'oppo.com', 'oneplus.com', 'google.com', 'mi.com',
  'xiaomi.com', 'vivo.com', 'realme.com', 'dell.com', 'hp.com', 'lenovo.com',
  'asus.com', 'acer.com', 'msi.com', 'garmin.com', 'fitbit.com', 'sony.com',
  'jbl.com', 'bose.com', 'nintendo.com', 'canon.com', 'dji.com', 'logitech.com',
  'microsoft.com', 'amazon.com'
];

function normalizeSpecifications(candidate) {
  if (!Array.isArray(candidate)) return [];
  return candidate.slice(0, 80).flatMap((entry) => {
    if (
      !entry ||
      typeof entry !== 'object' ||
      typeof entry.label !== 'string' ||
      typeof entry.value !== 'string' ||
      !entry.label.trim() ||
      !entry.value.trim()
    ) return [];
    return [{ label: entry.label.trim().slice(0, 80), value: entry.value.trim().slice(0, 400) }];
  });
}

function normalizeOfficialSource(candidate) {
  if (typeof candidate !== 'string') return '';
  try {
    const url = new URL(candidate);
    const isOfficial = url.protocol === 'https:' && officialSourceDomains.some((domain) => (
      url.hostname === domain || url.hostname.endsWith(`.${domain}`)
    ));
    return isOfficial ? url.href : '';
  } catch {
    return '';
  }
}

function normalizeProduct(candidate) {
  try {
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !/^[a-z0-9-]+$/.test(candidate.id) ||
      ![candidate.name, candidate.category, candidate.brand, candidate.description, candidate.alt].every((value) => typeof value === 'string') ||
      !Number.isFinite(candidate.price) ||
      !Number.isFinite(candidate.originalPrice) ||
      candidate.price <= 0 ||
      candidate.originalPrice <= 0 ||
      !Number.isFinite(candidate.rating) ||
      !Number.isInteger(candidate.reviews) ||
      !Array.isArray(candidate.sizes) ||
      !candidate.sizes.length ||
      !candidate.sizes.every((size) => typeof size === 'string') ||
      !Array.isArray(candidate.colors) ||
      !candidate.colors.length ||
      !candidate.colors.every((color) => typeof color === 'string')
    ) return null;

    const imageUrl = new URL(candidate.image);
    if (imageUrl.protocol !== 'https:' || imageUrl.hostname !== 'images.unsplash.com') return null;
    const galleryImages = Array.isArray(candidate.galleryImages)
      ? candidate.galleryImages.slice(0, 8).flatMap((entry) => {
        try {
          if (
            !entry ||
            typeof entry !== 'object' ||
            typeof entry.label !== 'string' ||
            typeof entry.alt !== 'string' ||
            /illustrative/i.test(entry.label) ||
            /illustrative/i.test(entry.alt)
          ) return [];
          const source = new URL(entry.src, window.location.href);
          const allowed = ['https:', 'http:'].includes(source.protocol) &&
            (source.origin === window.location.origin || (source.protocol === 'https:' && source.hostname === 'images.unsplash.com'));
          if (!allowed) return [];
          return [{ src: source.href, alt: entry.alt, label: entry.label }];
        } catch {
          return [];
        }
      })
      : [];

    return {
      ...candidate,
      image: imageUrl.href,
      tag: typeof candidate.tag === 'string' ? candidate.tag : '',
      specifications: normalizeSpecifications(candidate.specifications),
      sourceUrl: normalizeOfficialSource(candidate.sourceUrl),
      galleryImages: galleryImages.length ? galleryImages : [{ src: imageUrl.href, alt: candidate.alt, label: 'Main view' }]
    };
  } catch {
    return null;
  }
}

function readProductCatalog() {
  try {
    const serializedProducts = localStorage.getItem('ar-shop-products');
    if (!serializedProducts) return [];
    const candidates = JSON.parse(serializedProducts);
    return Array.isArray(candidates) ? candidates.map(normalizeProduct).filter(Boolean) : [];
  } catch (error) {
    console.error('Could not load the product catalog from browser storage.', error);
    return [];
  }
}

function readProduct(catalog) {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  if (productId) return catalog.find((item) => item.id === productId) || null;

  const serializedProduct = params.get('product');
  if (!serializedProduct) return null;
  try {
    return normalizeProduct(JSON.parse(serializedProduct));
  } catch {
    return null;
  }
}

function readRelatedProducts(product, catalog) {
  return catalog
    .filter((item) => item.id !== product.id && item.category === product.category)
    .slice(0, 8);
}

function getProductSpecifications(product) {
  const listingSpecifications = [
    { label: 'Product or model', value: product.name },
    { label: 'Brand', value: product.brand },
    { label: 'Category', value: product.category },
    { label: 'Description', value: product.description },
    { label: 'Current price', value: `${money(product.price)} (demo listing)` },
    { label: 'Reference price', value: `${money(product.originalPrice)} (demo listing)` },
    { label: 'Available sizes or variants', value: product.sizes.join(', ') },
    { label: 'Available colors', value: product.colors.join(', ') }
  ];
  const specificationStatus = product.sourceUrl
    ? { label: 'Specification source', value: `Verified using ${product.brand} manufacturer information for this model.` }
    : {
      label: 'Manufacturer technical specifications',
      value: product.specifications.length
        ? 'Listed above, but not verified against a manufacturer source.'
        : 'Not provided in this demo catalog.'
    };

  return [...product.specifications, ...listingSpecifications, specificationStatus];
}

const reviewNames = [
  'Aarav', 'Priya', 'Rohan', 'Meera', 'Kabir', 'Isha', 'Dev', 'Ananya',
  'Nikhil', 'Sana', 'Vikram', 'Neha', 'Arjun', 'Kavya', 'Rahul', 'Tanya'
];
const reviewTitles = [
  'Exactly as expected',
  'Good everyday choice',
  'Comfortable and well made',
  'Worth the price',
  'Would buy it again',
  'Very happy with this',
  'Nice quality',
  'Works perfectly for daily use'
];
const reviewBodies = [
  'The quality feels good and the fit is comfortable. It has already become one of my regular picks.',
  'Arrived neatly packed and looked just like the product photos. I am happy with the overall finish.',
  'Useful for everyday use, with a comfortable feel and a clean look. Delivery was on time too.',
  'I liked the material and attention to detail. It feels practical and is easy to style.',
  'The size was accurate and the colour was close to the photos. A dependable purchase.',
  'It feels better than I expected at this price. I would recommend it to friends and family.',
  'Comfortable from the first use, with no issues so far. It also looks good for regular wear.',
  'A solid purchase with neat finishing. I have been using it often and it has held up well.'
];

function deterministicNumber(seed, multiplier) {
  let value = 2166136261 ^ seed;
  value = Math.imul(value ^ multiplier, 16777619);
  value ^= value >>> 13;
  return Math.abs(value);
}

function generateReviews(product) {
  const count = Number.isInteger(product.reviews) ? product.reviews : 120;
  const boundedCount = Math.min(150, Math.max(100, count));
  const seed = [...product.id].reduce((total, character) => total + character.charCodeAt(0), 0);

  return Array.from({ length: boundedCount }, (_, index) => {
    const ratingValue = ((deterministicNumber(seed, index + 1) % 5) + 1);
    const rating = ratingValue >= 4 || index % 6 === 0 ? 5 : ratingValue;
    return {
      name: reviewNames[(seed + index * 3) % reviewNames.length],
      title: reviewTitles[(seed + index) % reviewTitles.length],
      body: reviewBodies[(seed * 2 + index) % reviewBodies.length],
      rating: rating,
      date: `2026-${String(((seed + index) % 11) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`
    };
  });
}

function productDetailHref(product) {
  return `product.html?id=${encodeURIComponent(product.id)}`;
}

function renderProduct(product, relatedProducts) {
  const discount = Math.max(0, Math.round((1 - product.price / product.originalPrice) * 100));
  const label = product.tag
    ? `<span class="product-detail-tag">${escapeHtml(product.tag)}</span>`
    : '';
  const galleryThumbnails = product.galleryImages.length
    ? `<div class="product-gallery-thumbnails" role="group" aria-label="Product image thumbnails">
        ${product.galleryImages.map((view, index) => `
          <button class="product-gallery-thumbnail${index === 0 ? ' is-active' : ''}" type="button" data-gallery-image="${index}" aria-label="${escapeHtml(view.label)}" aria-pressed="${index === 0}">
            <img src="${escapeHtml(view.src)}" alt="" loading="lazy">
            <span>${escapeHtml(view.label)}</span>
          </button>`).join('')}
      </div>`
    : '';
  const relatedItems = relatedProducts
    .filter((item) => item.id !== product.id && item.category === product.category)
    .map((item) => {
      const href = productDetailHref(item);
      return `
        <a class="related-product-card" href="${escapeHtml(href)}">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt)}" loading="lazy">
          <span class="related-product-copy">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${money(item.price)}</span>
          </span>
        </a>`;
    }).join('');
  const relatedSection = relatedItems
    ? `<section class="related-products" aria-labelledby="related-products-title">
        <h2 id="related-products-title">Related products</h2>
        <div class="related-product-grid">${relatedItems}</div>
      </section>`
    : '';
  const reviews = generateReviews(product);
  const reviewCards = reviews.map((review) => `
    <article class="customer-review">
      <div class="customer-review-heading">
        <strong>${escapeHtml(review.name)}</strong>
        <time datetime="${escapeHtml(review.date)}">${escapeHtml(new Date(`${review.date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}</time>
      </div>
      <span class="customer-review-stars" aria-label="${review.rating} out of 5 stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
      <h3>${escapeHtml(review.title)}</h3>
      <p>${escapeHtml(review.body)}</p>
    </article>`).join('');
  const reviewSection = `
    <section class="product-reviews" aria-labelledby="customer-reviews-title">
      <div class="product-reviews-heading">
        <div>
          <span class="section-kicker">CUSTOMER FEEDBACK</span>
          <h2 id="customer-reviews-title">Ratings & reviews</h2>
        </div>
        <div class="review-count-summary"><strong>${product.rating.toFixed(1)}</strong><span>out of 5 · ${reviews.length} reviews</span></div>
      </div>
      <div class="customer-review-list" id="customer-review-list">${reviewCards}</div>
      <button class="load-more-reviews" id="load-more-reviews" type="button">Load more reviews <span>↓</span></button>
    </section>`;
  const specificationRows = getProductSpecifications(product).map((specification) => `
    <div><dt>${escapeHtml(specification.label)}</dt><dd>${escapeHtml(specification.value)}</dd></div>`).join('');
  const specificationsSection = `
    <section class="product-specifications" aria-labelledby="product-specifications-title">
      <h2 id="product-specifications-title">Specifications</h2>
      <details class="product-specification-details">
        <summary>Show all specifications on this page</summary>
        <dl>${specificationRows}</dl>
      </details>
    </section>`;

  document.title = `${product.name} — AR Market`;
  document.querySelector('#product-content').innerHTML = `
    <section class="product-gallery-panel" aria-label="Product images">
      <figure class="product-gallery-feature" id="product-gallery-feature">
        <img id="product-gallery-main" src="${escapeHtml(product.galleryImages[0].src)}" alt="${escapeHtml(product.galleryImages[0].alt)}">
        <figcaption id="product-gallery-caption">${escapeHtml(product.galleryImages[0].label)}</figcaption>
      </figure>
      ${galleryThumbnails}
    </section>

    <section class="product-detail-info" aria-labelledby="product-name">
      <nav class="product-breadcrumb" aria-label="Breadcrumb"><a href="index.html#home">Home</a><span>/</span><a href="index.html#shop">Shop</a><span>/</span><span>${escapeHtml(product.category)}</span></nav>
      <span class="product-detail-brand">${escapeHtml(product.brand)} · ${escapeHtml(product.category)}</span>
      <h1 id="product-name">${escapeHtml(product.name)}</h1>
      <div class="product-detail-rating"><span class="product-rating">${product.rating.toFixed(1)} ★</span><span>${product.reviews.toLocaleString('en-IN')} customer reviews</span></div>
      <div class="product-detail-price"><span class="price-current" id="product-current-price">${money(product.price)}</span><span class="price-original" id="product-original-price">${money(product.originalPrice)}</span><span class="price-off" id="product-discount">${discount}% off</span></div>
      ${label}
      <p class="product-detail-description">${escapeHtml(product.description)}</p>

      <div class="product-variant-fields">
        <label for="product-size">Size<select id="product-size">${product.sizes.map((size) => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('')}</select></label>
        <label for="product-color"><span class="product-color-label">Colour<span class="product-color-swatch" id="product-color-swatch" aria-label="Selected colour"></span></span><select id="product-color">${product.colors.map((color) => `<option value="${escapeHtml(color)}">${escapeHtml(color)}</option>`).join('')}</select></label>
      </div>
      <div class="product-purchase-actions">
        <button class="primary-button product-add-button" id="product-add-button" type="button">Add to cart <span>→</span></button>
        <a class="product-continue-button" href="index.html#shop">Continue shopping</a>
      </div>
      <p class="product-cart-message" id="product-cart-message" role="status" aria-live="polite"></p>

      <section class="product-facts" aria-labelledby="product-facts-title">
        <h2 id="product-facts-title">Product details</h2>
        <dl>
          <div><dt>Product name</dt><dd>${escapeHtml(product.name)}</dd></div>
          <div><dt>Brand</dt><dd>${escapeHtml(product.brand)}</dd></div>
          <div><dt>Category</dt><dd>${escapeHtml(product.category)}</dd></div>
          <div><dt>Description</dt><dd>${escapeHtml(product.description)}</dd></div>
          <div><dt>Price</dt><dd>${money(product.price)} · Demo listing</dd></div>
          <div><dt>Available sizes</dt><dd>${escapeHtml(product.sizes.join(', '))}</dd></div>
          <div><dt>Available colours</dt><dd>${escapeHtml(product.colors.join(', '))}</dd></div>
          <div><dt>Product reference</dt><dd>${escapeHtml(product.id)}</dd></div>
        </dl>
      </section>
      ${specificationsSection}
    </section>
    ${reviewSection}
    ${relatedSection}
  `;
  enableReviewPagination(reviews.length);
}

function enableVariants(product) {
  const sizeSelect = document.querySelector('#product-size');
  const colorSelect = document.querySelector('#product-color');
  const currentPrice = document.querySelector('#product-current-price');
  const originalPrice = document.querySelector('#product-original-price');
  const discountLabel = document.querySelector('#product-discount');
  const colorSwatch = document.querySelector('#product-color-swatch');
  const colorStyles = {
    white: '#f5f2ea',
    black: '#202124',
    navy: '#20365c',
    'sky blue': '#8ec9e8',
    blue: '#3268a8',
    sand: '#d8c29a',
    olive: '#687044',
    charcoal: '#454a50',
    indigo: '#3e4c85',
    'washed blue': '#8ba9c4',
    stone: '#a39c8b',
    silver: '#b8bec4',
    gold: '#d1a947',
    'rose gold': '#c98679',
    tan: '#b17a45',
    tortoise: '#70452a',
    brown: '#68452f'
  };

  const updatePrice = () => {
    const adjustment = Math.max(0, sizeSelect.selectedIndex) * sizePriceStep;
    const price = product.price + adjustment;
    const original = product.originalPrice + adjustment;
    currentPrice.textContent = money(price);
    originalPrice.textContent = money(original);
    discountLabel.textContent = `${Math.max(0, Math.round((1 - price / original) * 100))}% off`;
  };

  const updateColor = () => {
    const colorName = colorSelect.value;
    colorSwatch.style.backgroundColor = colorStyles[colorName.toLowerCase()] || '#8b9094';
    colorSwatch.setAttribute('aria-label', `${colorName} selected`);
  };

  sizeSelect.addEventListener('change', updatePrice);
  colorSelect.addEventListener('change', updateColor);
  updatePrice();
  updateColor();
}

function enableReviewPagination(reviewCount) {
  const reviews = [...document.querySelectorAll('.customer-review')];
  const loadMoreButton = document.querySelector('#load-more-reviews');
  const pageSize = 10;
  let visibleCount = Math.min(pageSize, reviewCount);

  const updateReviews = () => {
    reviews.forEach((review, index) => {
      review.hidden = index >= visibleCount;
    });
    const remaining = reviews.length - visibleCount;
    if (remaining <= 0) {
      loadMoreButton.hidden = true;
    } else {
      loadMoreButton.innerHTML = `Load ${Math.min(pageSize, remaining)} more reviews <span>↓</span>`;
      loadMoreButton.hidden = false;
    }
  };

  loadMoreButton.addEventListener('click', () => {
    visibleCount = Math.min(reviews.length, visibleCount + pageSize);
    updateReviews();
  });
  updateReviews();
}

function enableGallery(product) {
  const mainImage = document.querySelector('#product-gallery-main');
  const caption = document.querySelector('#product-gallery-caption');
  const feature = document.querySelector('#product-gallery-feature');
  document.querySelectorAll('[data-gallery-image]').forEach((button) => {
    button.addEventListener('click', () => {
      const view = product.galleryImages[Number(button.dataset.galleryImage)];
      if (!view) return;
      mainImage.src = view.src;
      mainImage.alt = view.alt;
      caption.textContent = view.label;
      document.querySelectorAll('[data-gallery-image]').forEach((thumbnail) => {
        const selected = thumbnail === button;
        thumbnail.classList.toggle('is-active', selected);
        thumbnail.setAttribute('aria-pressed', String(selected));
      });
    });
  });
  return feature;
}

function enableCart(product) {
  const message = document.querySelector('#product-cart-message');
  document.querySelector('#product-add-button').addEventListener('click', async () => {
    if (!ARMarketAPI.getToken()) {
      message.textContent = 'Sign in before adding products to your cart.';
      window.setTimeout(() => window.location.assign('login.html'), 500);
      return;
    }
    try {
      await ARMarketAPI.post('/api/cart', { product_id: product.id, quantity: 1 });
      message.textContent = `${product.name} added to your cart.`;
    } catch (error) {
      message.textContent = error.message || 'Could not add this product to your cart.';
    }
  });
}

function enableBackNavigation() {
  const backLink = document.querySelector('.product-back-link');
  if (!document.referrer || new URL(document.referrer).origin !== window.location.origin) return;
  backLink.lastChild.textContent = ' Back to previous page';
  backLink.addEventListener('click', (event) => {
    event.preventDefault();
    window.history.back();
  });
}

enableBackNavigation();

async function initializeProductPage() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  if (!productId) {
    document.querySelector('#product-unavailable').hidden = false;
    return;
  }
  try {
    const serverProduct = await ARMarketAPI.get(`/api/products/${encodeURIComponent(productId)}`);
    const product = {
      id: serverProduct.id,
      name: serverProduct.name,
      category: serverProduct.category,
      price: Number(serverProduct.price),
      originalPrice: Math.round(Number(serverProduct.price) * 1.35),
      rating: 4.4,
      reviews: 120,
      brand: 'AR Market',
      tag: '',
      description: serverProduct.description,
      image: serverProduct.image_url,
      alt: `${serverProduct.name} product photograph`,
      sizes: ['One size'],
      colors: ['Standard'],
      specifications: [],
      sourceUrl: '',
      galleryImages: [{ src: serverProduct.image_url, alt: `${serverProduct.name} product photograph`, label: 'Selected product photo' }]
    };
    const catalog = await ARMarketAPI.get('/api/products?limit=500');
    const productCatalog = catalog.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      price: Number(item.price),
      originalPrice: Math.round(Number(item.price) * 1.35),
      rating: 4.4,
      reviews: 120,
      brand: 'AR Market',
      tag: '',
      description: item.description,
      image: item.image_url,
      alt: `${item.name} product photograph`,
      sizes: ['One size'],
      colors: ['Standard'],
      specifications: [],
      sourceUrl: '',
      galleryImages: [{ src: item.image_url, alt: `${item.name} product photograph`, label: 'Selected product photo' }]
    }));
    const relatedProducts = readRelatedProducts(product, productCatalog);
    const productContent = document.querySelector('#product-content');
    productContent.hidden = false;
    renderProduct(product, relatedProducts);
    enableGallery(product);
    enableVariants(product);
    enableCart(product);
  } catch (error) {
    document.querySelector('#product-unavailable').hidden = false;
  }
}

initializeProductPage();
