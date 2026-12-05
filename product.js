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
  const categoryMatches = catalog
    .filter((item) => item.id !== product.id && item.category === product.category);
  if (product.category.toLowerCase() !== 'electronics') return categoryMatches.slice(0, 4);

  const family = getProductFamily(product);
  const familyMatches = categoryMatches.filter((item) => getProductFamily(item) === family);
  return (familyMatches.length ? familyMatches : categoryMatches).slice(0, 4);
}

function getProductFamily(product) {
  if (product.category.toLowerCase() !== 'electronics') return product.category.toLowerCase();
  const name = product.name.toLowerCase();
  if (/iphone|pixel|smartphone|galaxy [szamf]\d|nord|redmi note|poco|reno|find x|vivo x|realme \d|nothing phone/.test(name)) return 'phones';
  if (/ipad|tablet|galaxy tab|\btab [a-z0-9]|pad \d/.test(name)) return 'tablets';
  if (/macbook|laptop|xps|thinkpad|thinkbook|zenbook|vivobook|chromebook|surface laptop|galaxy book|gram \d|blade \d/.test(name)) return 'computers';
  if (/airpods|buds|earbuds|headphones|headset|speaker|neckband|tune \d/.test(name)) return 'audio';
  if (/playstation|xbox|nintendo switch|gaming|rog |legion /.test(name)) return 'gaming';
  if (/camera|eos |osmo/.test(name)) return 'cameras';
  return 'electronics';
}

function getProductManufacturer(product) {
  if (product.brand) return product.brand;
  if (product.category.toLowerCase() !== 'electronics') return '';
  const brands = ['AR Tech', 'Apple', 'Samsung', 'Microsoft', 'Google', 'OnePlus', 'Xiaomi', 'OPPO', 'vivo', 'realme', 'Nothing', 'Dell', 'HP', 'Lenovo', 'ASUS', 'Acer', 'MSI', 'Sony', 'JBL', 'Bose', 'Nintendo', 'Canon', 'DJI', 'Logitech'];
  return brands.find((brand) => product.name.toLowerCase().startsWith(brand.toLowerCase())) || '';
}

function getElectronicsType(product) {
  const family = getProductFamily(product);
  return ({ phones: 'Smartphone', tablets: 'Tablet', computers: 'Computer', audio: 'Audio', gaming: 'Gaming', cameras: 'Camera' })[family] || '';
}

function getProductSpecifications(product) {
  const listingSpecifications = [
    { label: 'Product or model', value: product.name },
    { label: 'Category', value: product.category },
    { label: 'Description', value: product.description },
    { label: 'Current price', value: money(product.price) },
    ...(product.brand ? [{ label: 'Brand', value: product.brand }] : []),
    ...(product.originalPrice > product.price ? [{ label: 'Reference price', value: money(product.originalPrice) }] : []),
    ...(product.sizes.length ? [{ label: 'Available sizes or variants', value: product.sizes.join(', ') }] : []),
    ...(product.colors.length ? [{ label: 'Available colors', value: product.colors.join(', ') }] : []),
    ...(Number.isInteger(product.stock) ? [{ label: 'Stock', value: String(product.stock) }] : [])
  ];
  const specificationStatus = product.sourceUrl
    ? { label: 'Specification source', value: `Verified using ${product.brand} manufacturer information for this model.` }
    : {
      label: 'Manufacturer technical specifications',
      value: product.specifications.length
        ? 'Listed above, but not verified against a manufacturer source.'
      : 'No additional manufacturer specifications are available.'
    };

  return [...product.specifications, ...listingSpecifications, specificationStatus];
}

function productDetailHref(product) {
  return `product.html?id=${encodeURIComponent(product.id)}`;
}

function renderProduct(product, relatedProducts) {
  const discount = product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;
  const hasRating = Number.isFinite(product.rating) && product.reviews > 0;
  const isOutOfStock = Number.isInteger(product.stock) && product.stock <= 0;
  const isElectronics = product.category.toLowerCase() === 'electronics';
  const manufacturer = getProductManufacturer(product);
  const electronicsType = isElectronics ? getElectronicsType(product) : '';
  document.querySelector('#product-content').classList.toggle('is-electronics', isElectronics);
  const label = product.tag
    ? `<span class="product-detail-tag">${escapeHtml(product.tag)}</span>`
    : '';
  const galleryThumbnails = product.galleryImages.length > 1
    ? `<div class="product-gallery-thumbnails" role="group" aria-label="Product image thumbnails">
        ${product.galleryImages.map((view, index) => `
          <button class="product-gallery-thumbnail${index === 0 ? ' is-active' : ''}" type="button" data-gallery-image="${index}" aria-label="${escapeHtml(view.label)}" aria-pressed="${index === 0}">
            <img src="${escapeHtml(view.src)}" data-fallback-src="${escapeHtml(ARMarketProductImages.fallback(product))}" alt="" loading="lazy">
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
          <img src="${escapeHtml(ARMarketProductImages.source(item))}" data-fallback-src="${escapeHtml(ARMarketProductImages.fallback(item))}" alt="${escapeHtml(item.alt)}" loading="lazy">
          <span class="related-product-copy">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${money(item.price)}</span>
          </span>
        </a>`;
    }).join('');
  const relatedSection = relatedItems
    ? `<section class="related-products" aria-labelledby="related-products-title">
        <div class="related-products-heading"><span class="section-kicker">COMPLETE YOUR EDIT</span>
        <h2 id="related-products-title">Related products</h2>
        </div>
        <div class="related-product-grid">${relatedItems}</div>
      </section>`
    : '';
  const reviewDistribution = [5, 4, 3, 2, 1].map((rating) => `
    <div class="review-distribution-row">
      <span>${rating} star${rating === 1 ? '' : 's'}</span>
      <span class="review-distribution-track"><i id="review-bar-${rating}"></i></span>
      <span id="review-distribution-${rating}">0</span>
    </div>`).join('');
  const reviewSection = `
    <section class="customer-reviews" id="customer-reviews" aria-labelledby="customer-reviews-title">
      <header class="customer-reviews-header">
        <div><span class="section-kicker">COMMUNITY REVIEWS</span><h2 id="customer-reviews-title">Customer reviews</h2></div>
        <span class="reviews-total-label" id="reviews-total-label">Loading reviews…</span>
      </header>
      <div class="customer-reviews-overview">
        <div class="customer-review-score">
          <strong id="review-average">—</strong>
          <span class="review-stars" id="review-average-stars" aria-label="No ratings yet">☆☆☆☆☆</span>
          <small id="review-count-label">No ratings yet</small>
        </div>
        <div class="review-distribution">${reviewDistribution}</div>
        <a class="write-review-jump" href="#review-form">Write a review <span aria-hidden="true">↗</span></a>
      </div>
      <div class="customer-reviews-body">
        <div class="customer-review-list-wrap">
          <div class="customer-review-list" id="customer-review-list" aria-live="polite"><p class="reviews-loading">Loading community reviews…</p></div>
          <button class="review-load-more" id="review-load-more" type="button" hidden>Load more reviews <span aria-hidden="true">↓</span></button>
        </div>
        <aside class="review-write-panel">
          <span class="section-kicker">YOUR EXPERIENCE MATTERS</span>
          <h3>Share your thoughts</h3>
          <p>Tell other shoppers what you think about this product.</p>
          <form id="review-form" class="review-form" hidden>
            <label for="review-rating">Your rating</label>
            <select id="review-rating" name="rating" required>
              <option value="">Choose a rating</option>
              <option value="5">★★★★★ — Excellent</option>
              <option value="4">★★★★☆ — Very good</option>
              <option value="3">★★★☆☆ — Good</option>
              <option value="2">★★☆☆☆ — Fair</option>
              <option value="1">★☆☆☆☆ — Poor</option>
            </select>
            <label for="review-title">Review title</label>
            <input id="review-title" name="title" type="text" minlength="3" maxlength="120" placeholder="Sum it up in a few words" required>
            <label for="review-body">Your review</label>
            <textarea id="review-body" name="body" minlength="10" maxlength="2000" rows="4" placeholder="What should other shoppers know?" required></textarea>
            <p class="review-form-message" id="review-form-message" role="status" aria-live="polite"></p>
            <button class="review-submit" id="review-submit" type="submit">Submit review <span aria-hidden="true">→</span></button>
          </form>
          <div class="review-signin" id="review-signin"><a href="login.html">Sign in</a> to write a review. One review is allowed per product.</div>
        </aside>
      </div>
    </section>`;
  const originalPrice = product.originalPrice > product.price
    ? `<span class="price-original" id="product-original-price">${money(product.originalPrice)}</span><span class="price-off" id="product-discount">${discount}% off</span>`
    : '';
  const variants = product.sizes.length && product.colors.length
    ? `<div class="product-variant-fields">
        <label for="product-size">Size<select id="product-size">${product.sizes.map((size) => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('')}</select></label>
        <label for="product-color"><span class="product-color-label">Colour<span class="product-color-swatch" id="product-color-swatch" aria-label="Selected colour"></span></span><select id="product-color">${product.colors.map((color) => `<option value="${escapeHtml(color)}">${escapeHtml(color)}</option>`).join('')}</select></label>
      </div>`
    : '';
  const ratingMarkup = hasRating
    ? `<div class="product-detail-rating"><span class="product-rating">★ ${product.rating.toFixed(1)}</span><span>${product.reviews.toLocaleString('en-IN')} reviews</span></div>`
    : `<a class="product-detail-rating product-rating-summary" id="product-rating-summary" href="#customer-reviews" hidden>
        <span class="product-rating"><span id="product-rating-summary-score"></span> ★</span>
        <span id="product-rating-summary-count"></span>
      </a>`;
  const specificationRows = product.specifications.map((specification) => `
    <div><dt>${escapeHtml(specification.label)}</dt><dd>${escapeHtml(specification.value)}</dd></div>`).join('');
  const productHighlights = product.sourceUrl ? product.specifications.slice(0, 3) : [];
  const highlightsSection = productHighlights.length
    ? `<section class="product-highlights" aria-labelledby="product-highlights-title">
        <h2 id="product-highlights-title">At a glance</h2>
        <ul>${productHighlights.map((item) => `<li><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.value)}</span></li>`).join('')}</ul>
      </section>`
    : '';
  const sourceLink = product.sourceUrl
    ? `<a class="product-source-link" href="${escapeHtml(product.sourceUrl)}" target="_blank" rel="noopener noreferrer">View manufacturer specifications <span aria-hidden="true">↗</span></a>`
    : '';
  const specificationsSection = specificationRows
    ? `<details class="product-specifications">
        <summary>Full specifications <span aria-hidden="true">＋</span></summary>
        <dl>${specificationRows}</dl>
        ${sourceLink}
      </details>`
    : '';
  const availability = Number.isInteger(product.stock)
    ? isOutOfStock
      ? '<span class="product-stock-pill is-sold-out"><i aria-hidden="true"></i> Out of stock</span>'
      : `<span class="product-stock-pill"><i aria-hidden="true"></i> ${product.stock} in stock</span>`
    : '';
  const quantityLimit = Number.isInteger(product.stock) && product.stock > 0
    ? Math.min(product.stock, 10)
    : 1;
  const quantityOptions = Array.from({ length: quantityLimit }, (_, index) => (
    `<option value="${index + 1}">${index + 1}</option>`
  )).join('');

  document.title = `${product.name} — AR Market`;
  document.querySelector('#product-content').innerHTML = `
    <nav class="product-breadcrumb" aria-label="Breadcrumb"><a href="index.html#home">Home</a><span>/</span><a href="index.html#shop">Shop</a><span>/</span><span>${escapeHtml(product.category)}</span></nav>
    <section class="product-gallery-panel" aria-label="Product images">
      <figure class="product-gallery-feature" id="product-gallery-feature">
        <img id="product-gallery-main" src="${escapeHtml(product.galleryImages[0].src)}" data-fallback-src="${escapeHtml(ARMarketProductImages.fallback(product))}" alt="${escapeHtml(product.galleryImages[0].alt)}">
        <figcaption id="product-gallery-caption">${escapeHtml(product.galleryImages[0].label)}</figcaption>
      </figure>
      ${galleryThumbnails}
    </section>

    <section class="product-detail-info" aria-labelledby="product-name">
      <div class="product-detail-label-row">
        <span class="product-detail-brand">${escapeHtml(manufacturer || product.category)}</span>
        ${electronicsType ? `<span class="product-detail-type">${escapeHtml(electronicsType)}</span>` : ''}
      </div>
      <h1 id="product-name">${escapeHtml(product.name)}</h1>
      ${ratingMarkup}
      ${label}
      <p class="product-detail-description">${escapeHtml(product.description)}</p>
      ${highlightsSection}
      ${variants}
      <aside class="product-buy-box" aria-label="Purchase options">
        <div class="product-buy-box-heading">Purchase options</div>
        <div class="product-detail-price"><span class="price-current" id="product-current-price">${money(product.price)}</span>${originalPrice}</div>
        ${availability}
        <p class="product-buy-box-delivery">Delivery options are confirmed during checkout.</p>
        <div class="product-quantity-row">
          <label for="product-quantity">Quantity</label>
          <select id="product-quantity" aria-label="Quantity">${quantityOptions}</select>
        </div>
        <p class="product-buy-box-seller">Sold by <strong>AR Market</strong></p>
        <button class="primary-button product-add-button" id="product-add-button" type="button"${isOutOfStock ? ' disabled' : ''}>${isOutOfStock ? 'Out of stock' : 'Add to cart'} <span aria-hidden="true">→</span></button>
        <p class="product-cart-message" id="product-cart-message" role="status" aria-live="polite"></p>
      </aside>
      ${specificationsSection}
    </section>
    ${reviewSection}
    ${relatedSection}
  `;
}

let activeReviewProductId = '';
let currentReviewPage = 1;
let totalProductReviews = 0;

function renderReviewItems(reviews, append = false) {
  const list = document.querySelector('#customer-review-list');
  if (!append) list.replaceChildren();
  if (!reviews.length && !append) {
    list.innerHTML = '<div class="reviews-empty"><span aria-hidden="true">✳</span><h3>No reviews yet</h3><p>Be the first to share an honest review of this product.</p></div>';
    return;
  }
  const markup = reviews.map((review) => {
    const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
    const date = new Date(review.created_at);
    const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
    return `<article class="customer-review-card">
      <div class="customer-review-card-top"><strong>${escapeHtml(review.reviewer_name)}</strong><time datetime="${escapeHtml(review.created_at)}">${escapeHtml(dateLabel)}</time></div>
      <span class="review-card-stars" aria-label="${review.rating} out of 5 stars">${stars}</span>
      <h3>${escapeHtml(review.title)}</h3>
      <p>${escapeHtml(review.body)}</p>
    </article>`;
  }).join('');
  list.insertAdjacentHTML('beforeend', markup);
}

function updateReviewSummary(data) {
  const average = data.average_rating;
  const productRatingSummary = document.querySelector('#product-rating-summary');
  document.querySelector('#reviews-total-label').textContent = `${data.total} ${data.total === 1 ? 'review' : 'reviews'}`;
  document.querySelector('#review-count-label').textContent = data.total
    ? `Based on ${data.total} ${data.total === 1 ? 'review' : 'reviews'}`
    : 'No ratings yet';
  document.querySelector('#review-average').textContent = average === null ? '—' : Number(average).toFixed(1);
  const roundedRating = average === null ? 0 : Math.round(Number(average));
  document.querySelector('#review-average-stars').textContent = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating);
  document.querySelector('#review-average-stars').setAttribute('aria-label', average === null ? 'No ratings yet' : `${Number(average).toFixed(1)} out of 5 stars`);
  if (productRatingSummary) {
    productRatingSummary.hidden = average === null || data.total === 0;
    if (!productRatingSummary.hidden) {
      document.querySelector('#product-rating-summary-score').textContent = Number(average).toFixed(1);
      document.querySelector('#product-rating-summary-count').textContent = `${data.total} ${data.total === 1 ? 'review' : 'reviews'}`;
    }
  }
  for (let rating = 1; rating <= 5; rating += 1) {
    const count = Number(data.rating_distribution[String(rating)] || 0);
    const percent = data.total ? (count / data.total) * 100 : 0;
    document.querySelector(`#review-distribution-${rating}`).textContent = String(count);
    document.querySelector(`#review-bar-${rating}`).style.width = `${percent}%`;
  }
}

async function loadProductReviews(productId, append = false) {
  const nextPage = append ? currentReviewPage + 1 : 1;
  const response = await ARMarketAPI.get(`/api/reviews?product_id=${encodeURIComponent(productId)}&page=${nextPage}&limit=5`);
  if (!response || !Array.isArray(response.items) || !response.rating_distribution) {
    throw new Error('The review service returned an invalid response.');
  }
  if (!append) {
    currentReviewPage = 1;
    totalProductReviews = response.total;
    updateReviewSummary(response);
    renderReviewItems(response.items);
  } else {
    currentReviewPage = nextPage;
    renderReviewItems(response.items, true);
  }
  document.querySelector('#review-load-more').hidden = currentReviewPage * 5 >= totalProductReviews;
}

function setupProductReviews(productId) {
  activeReviewProductId = productId;
  const reviewForm = document.querySelector('#review-form');
  const signInPrompt = document.querySelector('#review-signin');
  const signedIn = Boolean(ARMarketAPI.getToken());
  reviewForm.hidden = !signedIn;
  signInPrompt.hidden = signedIn;

  document.querySelector('#review-load-more').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await loadProductReviews(productId, true);
    } catch (error) {
      document.querySelector('#customer-review-list').insertAdjacentHTML('beforeend', `<p class="reviews-error">${escapeHtml(error.message || 'Could not load more reviews.')}</p>`);
    } finally {
      button.disabled = false;
    }
  });

  reviewForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = document.querySelector('#review-form-message');
    const submit = document.querySelector('#review-submit');
    submit.disabled = true;
    submit.textContent = 'Submitting…';
    message.textContent = '';
    try {
      await ARMarketAPI.post('/api/reviews', {
        product_id: activeReviewProductId,
        rating: Number(document.querySelector('#review-rating').value),
        title: document.querySelector('#review-title').value.trim(),
        body: document.querySelector('#review-body').value.trim()
      });
      reviewForm.reset();
      message.textContent = 'Thank you—your review has been published.';
      await loadProductReviews(activeReviewProductId);
    } catch (error) {
      message.textContent = error.message || 'Your review could not be submitted.';
    } finally {
      submit.disabled = false;
      submit.innerHTML = 'Submit review <span aria-hidden="true">→</span>';
    }
  });

  loadProductReviews(productId).catch((error) => {
    document.querySelector('#reviews-total-label').textContent = 'Reviews unavailable';
    document.querySelector('#review-count-label').textContent = error.message || 'Could not load reviews';
    document.querySelector('#customer-review-list').innerHTML = '<p class="reviews-error">Reviews could not be loaded right now. Please try again later.</p>';
  });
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
    if (originalPrice) originalPrice.textContent = money(original);
    if (discountLabel) discountLabel.textContent = `${Math.max(0, Math.round((1 - price / original) * 100))}% off`;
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
  const addButton = document.querySelector('#product-add-button');
  if (product.stock <= 0) return;
  addButton.addEventListener('click', async () => {
    if (!ARMarketAPI.getToken()) {
      message.textContent = 'Sign in before adding products to your cart.';
      window.setTimeout(() => window.location.assign('login.html'), 500);
      return;
    }
    try {
      const quantity = Number(document.querySelector('#product-quantity')?.value || 1);
      await ARMarketAPI.post('/api/cart', { product_id: product.id, quantity });
      message.textContent = `${quantity} ${product.name} added to your cart.`;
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
  const loading = document.querySelector('#product-loading');
  if (!productId) {
    loading.hidden = true;
    document.querySelector('#product-unavailable').hidden = false;
    return;
  }
  try {
    const pageSize = 500;
    const catalog = [];
    for (let page = 1; ; page += 1) {
      const pageProducts = await ARMarketAPI.get(`/api/products?page=${page}&limit=${pageSize}`);
      if (!Array.isArray(pageProducts)) throw new Error('The product API returned an invalid response.');
      catalog.push(...pageProducts);
      if (pageProducts.length < pageSize) break;
    }
    const serverProduct = catalog.find((item) => item.id === productId);
    if (!serverProduct) throw new Error('Product not found.');
    const localProductDetails = readProductCatalog().find((item) => (
      item.id === serverProduct.id || item.name.trim().toLowerCase() === serverProduct.name.trim().toLowerCase()
    ));
    const product = {
      id: serverProduct.id,
      name: serverProduct.name,
      category: serverProduct.category,
      price: Number(serverProduct.price),
      originalPrice: Number(serverProduct.price),
      rating: null,
      reviews: 0,
      brand: localProductDetails?.brand || getProductManufacturer({ ...serverProduct, brand: '' }),
      tag: '',
      description: serverProduct.description,
      image: ARMarketProductImages.source(serverProduct),
      alt: `${serverProduct.name} product photograph`,
      sizes: [],
      colors: [],
      stock: serverProduct.stock,
      specifications: localProductDetails?.sourceUrl ? localProductDetails.specifications : [],
      sourceUrl: localProductDetails?.sourceUrl || '',
      galleryImages: [{ src: ARMarketProductImages.source(serverProduct), alt: `${serverProduct.name} product photograph`, label: 'Product image' }]
    };
    const productCatalog = catalog.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      price: Number(item.price),
      originalPrice: Number(item.price),
      rating: null,
      reviews: 0,
      brand: '',
      tag: '',
      description: item.description,
      image: ARMarketProductImages.source(item),
      alt: `${item.name} product photograph`,
      sizes: [],
      colors: [],
      stock: item.stock,
      specifications: [],
      sourceUrl: '',
      galleryImages: [{ src: ARMarketProductImages.source(item), alt: `${item.name} product photograph`, label: 'Product image' }]
    }));
    const relatedProducts = readRelatedProducts(product, productCatalog);
    const productContent = document.querySelector('#product-content');
    loading.hidden = true;
    productContent.hidden = false;
    renderProduct(product, relatedProducts);
    enableGallery(product);
    if (product.sizes.length && product.colors.length) enableVariants(product);
    enableCart(product);
    setupProductReviews(product.id);
  } catch (error) {
    loading.hidden = true;
    document.querySelector('#product-unavailable').hidden = false;
  }
}

initializeProductPage();
