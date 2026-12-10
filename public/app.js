import { initialiseAnalyticsConsent, trackSearch } from './analytics.js';

const grid = document.querySelector('#grid');
const empty = document.querySelector('#empty');
const search = document.querySelector('#search');
const status = document.querySelector('#status');
const template = document.querySelector('#card-template');
const loadMore = document.querySelector('#load-more');

let listings = [];
let metadata = { updated_at: null, items_count: 0 };
let visibleCount = 48;
let searchTimer;
let lastTrackedSearch = '';
const pageSize = 48;

const normalized = (value) => String(value ?? '').toLocaleLowerCase('pl-PL').trim();
const formatDate = (value) => value
  ? new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : null;

function render() {
  const query = normalized(search.value);
  const filtered = listings.filter((item) => normalized(item.item_name).includes(query));
  const visibleListings = filtered.slice(0, visibleCount);
  const fragment = document.createDocumentFragment();

  for (const item of visibleListings) {
    const card = template.content.cloneNode(true);
    card.querySelector('.item-name').textContent = item.item_name;
    card.querySelector('.price').textContent = item.price;
    const image = card.querySelector('.listing-image');
    const imageFallback = card.querySelector('.card-mark');
    if (item.image_url) {
      image.alt = item.item_name;
      image.hidden = false;
      imageFallback.hidden = false;
      image.addEventListener('load', () => {
        imageFallback.hidden = true;
      }, { once: true });
      image.addEventListener('error', () => {
        image.hidden = true;
        imageFallback.hidden = false;
      }, { once: true });
      image.src = item.image_url;
    } else {
      image.hidden = true;
      imageFallback.hidden = false;
    }
    const link = card.querySelector('.vinted-link');
    link.href = item.url;
    link.setAttribute('aria-label', 'Otwórz ogłoszenie „' + item.item_name + '” na Vinted');
    fragment.append(card);
  }

  grid.replaceChildren(fragment);
  empty.hidden = filtered.length > 0 || listings.length === 0;
  loadMore.hidden = visibleListings.length >= filtered.length;
  loadMore.textContent = 'Pokaż więcej (' + (filtered.length - visibleListings.length) + ' pozostało)';
  const updated = formatDate(metadata.updated_at);
  status.textContent = query
    ? 'Znaleziono: ' + filtered.length + ' z ' + listings.length + ' · wyświetlono ' + visibleListings.length
    : listings.length + ' dostępnych ogłoszeń · wyświetlono ' + visibleListings.length + (updated ? ' · aktualizacja ' + updated : '');
}

function queueSearchTracking() {
  window.clearTimeout(searchTimer);
  const query = normalized(search.value);
  if (!query) {
    lastTrackedSearch = '';
    return;
  }
  if (query.length < 2 || query === lastTrackedSearch || listings.length === 0) return;

  searchTimer = window.setTimeout(() => {
    const resultCount = listings.filter((item) => normalized(item.item_name).includes(query)).length;
    trackSearch(query, resultCount);
    lastTrackedSearch = query;
  }, 800);
}

async function loadListings() {
  try {
    const [itemsResponse, metaResponse] = await Promise.all([
      fetch('./data/vinted-items.json', { cache: 'no-store' }),
      fetch('./data/vinted-meta.json', { cache: 'no-store' }),
    ]);
    if (!itemsResponse.ok) throw new Error('Nie udało się pobrać danych (' + itemsResponse.status + ').');
    listings = await itemsResponse.json();
    if (!Array.isArray(listings)) throw new Error('Plik danych nie ma poprawnego formatu.');
    if (metaResponse.ok) metadata = await metaResponse.json();

    if (listings.length === 0) {
      status.textContent = 'Brak danych — uruchom ręcznie workflow „Refresh Vinted data” w GitHub Actions.';
      empty.hidden = false;
      empty.querySelector('h2').textContent = 'Lista jeszcze nie została pobrana';
      empty.querySelector('p').textContent = 'Po pierwszym ręcznym odświeżeniu ogłoszenia pojawią się tutaj automatycznie.';
      return;
    }
    render();
  } catch (error) {
    status.textContent = 'Nie udało się wczytać listy ogłoszeń.';
    empty.hidden = false;
    empty.querySelector('h2').textContent = 'Błąd wczytywania danych';
    empty.querySelector('p').textContent = error.message;
  }
}

search.addEventListener('input', () => {
  visibleCount = pageSize;
  render();
  queueSearchTracking();
});
loadMore.addEventListener('click', () => {
  visibleCount += pageSize;
  render();
});
initialiseAnalyticsConsent();
loadListings();
