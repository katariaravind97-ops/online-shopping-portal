const ordersList = document.querySelector('#orders-list');
const ordersEmpty = document.querySelector('#orders-empty');
const ordersError = document.querySelector('#orders-error');
const ordersSummary = document.querySelector('#orders-summary');

const money = (amount) => `₹${Math.round(amount).toLocaleString('en-IN')}`;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

function isSafeProductImage(value) {
  try {
    const url = new URL(value, window.location.href);
    return ['https:', 'http:'].includes(url.protocol) &&
      (url.origin === window.location.origin || (url.protocol === 'https:' && url.hostname === 'images.unsplash.com'));
  } catch {
    return false;
  }
}

function isValidTracking(tracking) {
  return Boolean(
    tracking &&
    typeof tracking === 'object' &&
    /^ARTRK-[A-Z0-9]+$/.test(tracking.number) &&
    Array.isArray(tracking.events) &&
    tracking.events.length === 5 &&
    tracking.events.every((event) => (
      event &&
      typeof event.label === 'string' &&
      (event.at === null || (typeof event.at === 'string' && Number.isFinite(Date.parse(event.at))))
    ))
  );
}

function isValidOrder(order) {
  return Boolean(
    order &&
    typeof order === 'object' &&
    /^AR-[A-Z0-9]+$/.test(order.id) &&
    typeof order.placedAt === 'string' &&
    Number.isFinite(Date.parse(order.placedAt)) &&
    ['Demo order placed', 'Delayed', 'Order received'].includes(order.status) &&
    (order.estimatedDeliveryAt === undefined || (
      typeof order.estimatedDeliveryAt === 'string' &&
      Number.isFinite(Date.parse(order.estimatedDeliveryAt))
    )) &&
    (order.receivedAt === undefined || (
      typeof order.receivedAt === 'string' &&
      Number.isFinite(Date.parse(order.receivedAt))
    )) &&
    (order.customer === undefined || (
      order.customer &&
      typeof order.customer === 'object' &&
      (order.customer.name === undefined || typeof order.customer.name === 'string') &&
      (order.customer.phone === undefined || typeof order.customer.phone === 'string')
    )) &&
    Number.isInteger(order.subtotal) &&
    order.subtotal >= 0 &&
    Number.isInteger(order.discount) &&
    order.discount >= 0 &&
    order.discount <= order.subtotal &&
    Number.isInteger(order.total) &&
    order.total === order.subtotal - order.discount &&
    (order.payment === undefined || (
      order.payment &&
      typeof order.payment === 'object' &&
      ['cod', 'upi', 'card'].includes(order.payment.method) &&
      typeof order.payment.status === 'string' &&
      order.payment.status.length <= 120
    )) &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    order.items.every((item) => (
      item &&
      typeof item === 'object' &&
      /^[a-z0-9-]+$/.test(item.id) &&
      typeof item.name === 'string' &&
      typeof item.size === 'string' &&
      typeof item.color === 'string' &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0 &&
      Number.isInteger(item.unitPrice) &&
      item.unitPrice > 0 &&
      (item.brand === undefined || typeof item.brand === 'string') &&
      (item.category === undefined || typeof item.category === 'string') &&
      (item.description === undefined || typeof item.description === 'string') &&
      (item.image === undefined || isSafeProductImage(item.image))
    )) &&
    (order.tracking === undefined || isValidTracking(order.tracking))
  );
}

function demoTrackingFor(order) {
  return order.tracking || {
    number: `ARTRK-${order.id.slice(3)}`,
    events: [
      { label: 'Order placed', at: order.placedAt },
      { label: 'Preparing order', at: null },
      { label: 'Handed to carrier', at: null },
      { label: 'Out for delivery', at: null },
      { label: 'Delivered', at: null }
    ]
  };
}

function estimatedDeliveryFor(order) {
  return order.estimatedDeliveryAt ||
    new Date(Date.parse(order.placedAt) + 5 * 24 * 60 * 60 * 1000).toISOString();
}

function whatsappLink(order, message) {
  const phone = order.customer && order.customer.phone
    ? order.customer.phone.replace(/\D/g, '')
    : '';
  if (phone.length < 8 || phone.length > 15) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function renderOrder(order, index) {
  const date = new Date(order.placedAt);
  const tracking = demoTrackingFor(order);
  const estimatedDeliveryAt = estimatedDeliveryFor(order);
  const estimatedDeliveryDate = new Date(estimatedDeliveryAt);
  const received = Boolean(order.receivedAt);
  const delayed = !received && Date.now() > Date.parse(estimatedDeliveryAt);
  const status = received ? 'Order received' : delayed ? 'Delayed' : 'Demo order placed';
  const nextStep = tracking.events.findIndex((event) => event.at === null);
  const activeStep = received
    ? tracking.events.length - 1
    : nextStep === -1 ? tracking.events.length - 1 : Math.max(0, nextStep - 1);
  const orderItems = order.items.map((item) => `
    <li class="order-item">
      ${item.image ? `<img class="order-item-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">` : ''}
      <span class="order-item-details">
        <strong>${escapeHtml(item.name)}</strong>
        <small>${escapeHtml([item.brand, item.category].filter(Boolean).join(' · '))}</small>
        ${item.description ? `<small>${escapeHtml(item.description)}</small>` : ''}
        <small>${escapeHtml(item.color)} · Size ${escapeHtml(item.size)} · Qty ${item.quantity}</small>
      </span>
      <strong>${money(item.unitPrice * item.quantity)}</strong>
    </li>`).join('');
  const trackingSteps = tracking.events.map((event, stepIndex) => {
    const complete = event.at !== null;
    const current = stepIndex === activeStep;
    const timestamp = complete
      ? `<time datetime="${escapeHtml(event.at)}">${new Date(event.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time>`
      : '<small>Awaiting demo update</small>';
    return `<li class="tracking-step${complete ? ' is-complete' : ''}${current ? ' is-current' : ''}"${current ? ' aria-current="step"' : ''}>
      <span class="tracking-marker">${complete ? '✓' : stepIndex + 1}</span>
      <strong>${escapeHtml(event.label)}</strong>
      ${timestamp}
    </li>`;
  }).join('');
  const discountLine = order.discount
    ? `<div class="order-discount"><span>Coupon savings</span><strong>−${money(order.discount)}</strong></div>`
    : '';
  const paymentLabels = { cod: 'Cash on delivery', upi: 'UPI', card: 'Credit card' };
  const paymentLine = order.payment
    ? `<div class="order-payment"><span>Payment · ${escapeHtml(paymentLabels[order.payment.method])}</span><strong>${escapeHtml(order.payment.status)}</strong></div>`
    : '';
  const deliveryMessage = delayed
    ? `Hello ${order.customer && order.customer.name ? order.customer.name : 'there'}, order ${order.id} is delayed. Its estimated delivery date was ${estimatedDeliveryDate.toLocaleDateString('en-IN')}. We are sorry for the delay.`
    : '';
  const deliveryWhatsApp = delayed ? whatsappLink(order, deliveryMessage) : '';
  const receivedItems = order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ');
  const receiptMessage = `Hello ${order.customer && order.customer.name ? order.customer.name : 'there'}, receipt confirmation for order ${order.id}: your order was marked received on ${new Date(order.receivedAt || '').toLocaleDateString('en-IN')}.`;
  const receiptWhatsApp = received ? whatsappLink(order, receiptMessage) : '';
  const receipt = received ? `
    <section class="order-receipt" aria-label="Order received receipt">
      <div class="order-receipt-copy">
        <strong>✓ Order received</strong>
        <span>Receipt ${escapeHtml(`ARR-${order.id.slice(3)}`)} · ${new Date(order.receivedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
        <span>Received: ${escapeHtml(receivedItems)}</span>
      </div>
      <div class="order-receipt-actions">
        <button type="button" data-print-receipt="${escapeHtml(order.id)}">Print receipt</button>
        ${receiptWhatsApp ? `<a href="${escapeHtml(receiptWhatsApp)}" target="_blank" rel="noopener noreferrer">WhatsApp update</a>` : ''}
      </div>
    </section>` : '<p class="order-receive-button">Order fulfillment is managed by the store.</p>';

  return `
    <article class="order-card" aria-labelledby="order-${index}-id">
      <header class="order-card-header">
        <div>
          <small>Order reference</small>
          <h2 id="order-${index}-id">${escapeHtml(order.id)}</h2>
          <time datetime="${escapeHtml(order.placedAt)}">${date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
        </div>
        <span class="order-status${delayed ? ' is-delayed' : ''}${received ? ' is-received' : ''}">${escapeHtml(status)}</span>
      </header>
      <div class="order-card-body">
        <ul class="order-items">${orderItems}</ul>
        <div class="order-totals">
          <div><span>Subtotal</span><strong>${money(order.subtotal)}</strong></div>
          ${discountLine}
          <div><span>Delivery</span><strong>Free</strong></div>
          ${paymentLine}
          <div class="order-total"><strong>Total</strong><strong>${money(order.total)}</strong></div>
        </div>
      </div>
      <div class="order-delivery-notice${delayed ? ' is-delayed' : ''}">
        <span>${delayed ? 'Delivery is past its estimated date.' : 'Estimated delivery'} <span class="order-delivery-date">${estimatedDeliveryDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</span>${delayed && !deliveryWhatsApp ? ' · Add a phone with country code at checkout to prepare a WhatsApp update.' : ''}</span>
        ${deliveryWhatsApp ? `<a class="order-whatsapp-link" href="${escapeHtml(deliveryWhatsApp)}" target="_blank" rel="noopener noreferrer">WhatsApp update</a>` : ''}
      </div>
      ${receipt}
      <section class="order-tracking" aria-label="Demo order tracking">
        <div class="order-tracking-heading">
          <div><h3>Tracking timeline</h3><p>Reference: <strong>${escapeHtml(tracking.number)}</strong></p></div>
          <span>Demo · Not live</span>
        </div>
        <ol class="tracking-steps">${trackingSteps}</ol>
      </section>
    </article>`;
}

let orders = [];

function renderOrders() {
  ordersList.innerHTML = orders.map(renderOrder).join('');
  ordersList.setAttribute('aria-busy', 'false');
  ordersEmpty.hidden = orders.length > 0;
  ordersSummary.textContent = orders.length
    ? `${orders.length} ${orders.length === 1 ? 'demo order' : 'demo orders'} saved in this browser.`
    : 'Your demo orders are saved in this browser.';
}

function showOrdersError(message) {
  ordersList.replaceChildren();
  ordersList.setAttribute('aria-busy', 'false');
  ordersError.hidden = false;
  ordersError.textContent = message;
}

async function initializeOrders() {
  if (!ARMarketAPI.getToken()) {
    showOrdersError('Sign in to view your orders.');
    return;
  }
  try {
    const serverOrders = await ARMarketAPI.get('/api/orders');
    orders = serverOrders.map((order) => ({
      id: `AR-${String(order.id).padStart(5, '0')}`,
      placedAt: order.created_at,
      status: order.status,
      subtotal: Math.round(order.total_amount),
      discount: 0,
      total: Math.round(order.total_amount),
      items: order.items.map((item) => ({
        id: item.product_id,
        name: item.product_name,
        size: 'One size',
        color: 'Standard',
        quantity: item.quantity,
        unitPrice: Math.round(item.price)
      }))
    }));
    renderOrders();
  } catch (error) {
    showOrdersError(error.message || 'Your order history could not be loaded.');
  }
}

initializeOrders();

document.addEventListener('click', (event) => {
  const receiveButton = event.target.closest('[data-received]');
  if (receiveButton) {
    const orderId = receiveButton.dataset.received;
    const receivedAt = new Date().toISOString();
    const updatedOrders = orders.map((order) => {
      if (order.id !== orderId || order.receivedAt) return order;
      const tracking = demoTrackingFor(order);
      return {
        ...order,
        status: 'Order received',
        receivedAt,
        tracking: {
          ...tracking,
          events: tracking.events.map((trackingEvent, eventIndex) => (
            eventIndex === tracking.events.length - 1
              ? { ...trackingEvent, at: receivedAt }
              : trackingEvent
          ))
        }
      };
    });
    try {
      localStorage.setItem('ar-shop-orders', JSON.stringify(updatedOrders));
      orders = updatedOrders;
      renderOrders();
    } catch {
      showOrdersError('The receipt could not be saved in this browser. Please check browser storage and try again.');
    }
    return;
  }

  const printButton = event.target.closest('[data-print-receipt]');
  if (printButton) {
    const receiptCard = printButton.closest('.order-card');
    receiptCard.classList.add('is-print-target');
    document.body.classList.add('printing-receipt');
    window.print();
    receiptCard.classList.remove('is-print-target');
    document.body.classList.remove('printing-receipt');
  }
});