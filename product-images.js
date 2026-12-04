window.ARMarketProductImages = (() => {
  const photoIds = {
    apparel: ['photo-1521572163474-6864f9cf17ab', 'photo-1490481651871-ab68de25d43d', 'photo-1473966968600-fa801b869a1a'],
    audio: ['photo-1606220945770-b5b6c2c55bf1', 'photo-1484704849700-f032a568e944', 'photo-1590658268037-6bf12165a8df'],
    automotive: ['photo-1492144534655-ae79c964c9d7', 'photo-1503376780353-7e6692767b70', 'photo-1503736334956-4c8f8e92946d'],
    beauty: ['photo-1596462502278-27bfdc403348', 'photo-1608248543803-ba4f8c70ae0b', 'photo-1601049541289-9b1b7bbbfe19'],
    books: ['photo-1512820790803-83ca734da794', 'photo-1544947950-fa07a98d237f', 'photo-1507842217343-583bb7270b66', 'photo-1495446815901-a7297e633e8d'],
    computers: ['photo-1496181133206-80ce9b88a853', 'photo-1517336714731-489689fd1ca8', 'photo-1593642632823-8f785ba67e45', 'photo-1588872657578-7efd1f1555ed'],
    furniture: ['photo-1555041469-a586c61ea9bc', 'photo-1600210492486-724fe5c67fb0', 'photo-1550581190-9c1c48d21d6c'],
    grocery: ['photo-1542838132-92c53300491e', 'photo-1540420773420-3366772f4999', 'photo-1512621776951-a57141f2eefd'],
    kitchen: ['photo-1556911220-e15b29be8c8f', 'photo-1556912172-45b7abe8b7e1', 'photo-1600585154340-be6161a56a0c', 'photo-1600607687939-ce8a6c25118c', 'photo-1600566753086-00f18fb6b3ea', 'photo-1600585154526-990dced4db0d', 'photo-1584622650111-993a426fbf0a'],
    phones: ['photo-1511707171634-5f897ff02aa9'],
    shoes: ['photo-1525966222134-fcfa99b8ae77'],
    sports: ['photo-1461896836934-ffe607ba8211', 'photo-1517649763962-0c623066013b', 'photo-1517836357463-d25dfeac3438'],
    stationery: ['photo-1455390582262-044cdead277a', 'photo-1516979187457-637abb4f9353', 'photo-1456324504439-367cee3b3c32'],
    toys: ['photo-1596461404969-9ae70f2830c1', 'photo-1558060370-d644479cb6f7', 'photo-1599623560574-39d485900c95'],
    travel: ['photo-1488646953014-85cb44e25828', 'photo-1436491865332-7a61a109cc05', 'photo-1530789253388-582c481c54b0'],
    watches: ['photo-1523275335684-37898b6baf30', 'photo-1524592094714-0f0654e20314'],
    bags: ['photo-1548036328-c9fa89d128fa'],
    accessories: ['photo-1511499767150-a48a237f0083']
  };

  function groupFor(product) {
    const category = String(product && product.category || '').toLowerCase();
    const name = String(product && product.name || '').toLowerCase();
    if (/home & kitchen/.test(category) || /\b(kettle|rice cooker|microwave|cooktop|pressure cooker)\b/.test(name)) return 'kitchen';
    if (/furniture/.test(category) || /\b(sofa|chair|table|bed|wardrobe)\b/.test(name)) return 'furniture';
    if (/automotive/.test(category) || /\b(car|bike|tyre|tire|helmet)\b/.test(name)) return 'automotive';
    if (/books/.test(category) || /\b(book|novel|textbook)\b/.test(name)) return 'books';
    if (/grocery/.test(category) || /\b(food|fruit|vegetable|snack|rice|oil|tea|coffee)\b/.test(name)) return 'grocery';
    if (/beauty|health & personal care/.test(category) || /\b(skincare|skin care|cosmetic|makeup|shampoo|conditioner)\b/.test(name)) return 'beauty';
    if (/sports/.test(category) || /\b(fitness|gym|cricket|football|basketball|yoga)\b/.test(name)) return 'sports';
    if (/stationery/.test(category) || /\b(notebook|pen|pencil|paper)\b/.test(name)) return 'stationery';
    if (/toys/.test(category) || /\b(toy|game set|building blocks|puzzle)\b/.test(name)) return 'toys';
    if (/travel/.test(category) || /\b(luggage|suitcase|trolley)\b/.test(name)) return 'travel';
    if (/\b(laptop|computer|keyboard|mouse|webcam|ethernet|hard drive|ssd|monitor|usb|printer)\b/.test(name)) return 'computers';
    if (/\b(headphone|earbud|speaker|headset|audio)\b/.test(name)) return 'audio';
    if (/\b(phone|mobile|tablet|ipad)\b/.test(name)) return 'phones';
    if (/\b(watch|tracker|fitness band)\b/.test(name)) return 'watches';
    if (/\b(shoe|sneaker|boot|sandal)\b/.test(name)) return 'shoes';
    if (/\b(bag|backpack|tote|purse)\b/.test(name)) return 'bags';
    if (/\b(accessory|sunglass|wallet|belt|jewelry)\b/.test(name)) return 'accessories';
    if (/fashion|clothing|men's|women's/.test(category)) return 'apparel';
    if (/computer|laptop/.test(category)) return 'computers';
    if (/electronics|gaming|mobile accessories/.test(category)) return 'computers';
    return 'accessories';
  }

  function fallback(product) {
    const identity = product && (product.id || product.product_id || product.name) || 'product';
    const photos = photoIds[groupFor(product)] || photoIds.accessories;
    const seed = String(identity).toLowerCase();
    const hash = [...seed].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0);
    return `https://images.unsplash.com/${photos[hash % photos.length]}?auto=format&fit=crop&w=720&q=80`;
  }

  function source(product) {
    const candidate = product && (product.image_url || product.image || product.src);
    if (typeof candidate !== 'string' || !candidate.trim()) return fallback(product);

    try {
      const url = new URL(candidate, window.location.href);
      const isHttp = url.protocol === 'https:' ||
        (url.protocol === 'http:' && url.origin === window.location.origin);
      const isPlaceholder = url.hostname === 'placehold.co' ||
        /\/placeholder(?:\/|$)/i.test(url.pathname);
      return isHttp && !isPlaceholder ? url.href : fallback(product);
    } catch {
      return fallback(product);
    }
  }

  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const fallbackUrl = image.dataset.fallbackSrc;
    if (!fallbackUrl || image.dataset.fallbackApplied || image.src === fallbackUrl) return;
    image.dataset.fallbackApplied = 'true';
    image.src = fallbackUrl;
  }, true);

  return { source, fallback };
})();
