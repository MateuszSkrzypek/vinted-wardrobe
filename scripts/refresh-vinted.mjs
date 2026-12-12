import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import https from 'node:https';

const args = process.argv.slice(2);
const optionValue = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
};
const outputFile = optionValue('--output') ?? 'public/data/vinted-items.json';
const metaOutputFile = optionValue('--meta-output') ?? 'public/data/vinted-meta.json';
const localCurlFile = optionValue('--curl-file');
const rawCurl = process.env.VINTED_CURL ?? (localCurlFile ? await readFile(localCurlFile, 'utf8') : null);
const credentialsLocation = process.env.VINTED_CURL ? 'sekret VINTED_CURL' : 'lokalny plik cURL';

if (!rawCurl) {
  throw new Error('Ustaw sekret VINTED_CURL albo podaj lokalny plik przez --curl-file.');
}

const matchValue = (pattern) => {
  const match = rawCurl.match(pattern);
  return match?.[1] ?? match?.[2] ?? null;
};
const sourceUrl = matchValue(/--url\s+(?:'([^']*)'|"([^"]*)")/s)
  ?? matchValue(/curl(?:\.exe)?\s+(?:'([^']*)'|"([^"]*)")/s);
if (!sourceUrl?.startsWith('https://')) {
  throw new Error('W źródle cURL nie znaleziono adresu HTTPS.');
}

const headers = {};
for (const match of rawCurl.matchAll(/(?:-H|--header)\s+(?:'([^']*)'|"([^"]*)")/gs)) {
  const header = match[1] ?? match[2];
  const separator = header.indexOf(':');
  if (separator > 0) headers[header.slice(0, separator).trim()] = header.slice(separator + 1).trim();
}

// Keeping only authentication and anti-bot cookies avoids sending unrelated analytics cookies.
const acceptedCookieNames = new Set([
  'v_udt', 'access_token_web', 'cf_clearance', '__cf_bm',
  'anon_id', 'v_sid', '_vinted_fr_session', 'datadome',
]);
const rawCookie = matchValue(/(?:-b|--cookie)\s+(?:'([^']*)'|"([^"]*)")/s) ?? '';
const cookie = rawCookie
  .split(/;\s*/)
  .filter((entry) => acceptedCookieNames.has(entry.slice(0, entry.indexOf('=')).trim()))
  .join('; ');
if (!cookie) throw new Error('W źródle cURL nie znaleziono użytecznych ciasteczek uwierzytelniających.');
headers.Cookie = cookie;

const perPage = 96;
const sleep = (milliseconds) => new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds));

function pageUrl(page) {
  const url = new URL(sourceUrl);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(perPage));
  return url;
}

function fetchJsonOnce(url) {
  return new Promise((resolveJson, reject) => {
    const request = https.get(url, { headers }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          const hint = response.statusCode === 401
            ? ' Odśwież ' + credentialsLocation + '.'
            : response.statusCode === 403
              ? ' Dostęp anonimowy jest zablokowany; użyj aktualnego cURL z własnej sesji Vinted.'
              : '';
          const error = new Error('Vinted zwrócił HTTP ' + response.statusCode + '.' + hint);
          error.statusCode = response.statusCode;
          reject(error);
          return;
        }
        try { resolveJson(JSON.parse(body)); }
        catch (error) { reject(new Error('Vinted zwrócił nieprawidłowy JSON: ' + error.message)); }
      });
    });
    request.setTimeout(30_000, () => request.destroy(new Error('Zapytanie do Vinted przekroczyło 30 sekund.')));
    request.on('error', reject);
  });
}

async function fetchJson(url) {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fetchJsonOnce(url);
    } catch (error) {
      const retryableStatus = error.statusCode == null || error.statusCode === 429 || error.statusCode >= 500;
      if (!retryableStatus || attempt === maxAttempts) throw error;

      const retryDelay = Math.floor(Math.random() * 10) + 1;
      console.warn('Request failed (' + error.message + '). Retrying in ' + retryDelay + ' seconds (' + attempt + '/' + maxAttempts + ')…');
      await sleep(retryDelay * 1_000);
    }
  }
}

function getListings(payload) {
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data?.items)) return payload.data.items;
  throw new Error('Odpowiedź Vinted nie zawiera tablicy items.');
}

function priceFor(item) {
  const price = item.price ?? item.total_item_price;
  if (price == null) return null;
  if (typeof price !== 'object') return String(price);
  const amount = price.amount == null ? String(price) : String(price.amount);
  const currency = price.currency_code ?? price.currency;
  return currency ? amount + ' ' + currency : amount;
}

function imageFor(item) {
  if (!Array.isArray(item.photos) || item.photos.length === 0) return null;
  const mainPhoto = item.photos.find((photo) => photo?.is_main) ?? item.photos[0];
  return mainPhoto?.url ?? mainPhoto?.full_size_url ?? null;
}

function isActive(item) {
  return !(
    item.is_closed === true
    || item.is_hidden === true
    || item.is_draft === true
    || item.is_processing === true
    || item.is_reserved === true
    || item.is_deleted === true
    || item.is_available === false
    || item.is_visible === false
    || item.transaction_permitted === false
  );
}

const records = [];
const seen = new Set();
for (let page = 1; ; page += 1) {
  const listings = getListings(await fetchJson(pageUrl(page)));
  if (listings.length === 0) {
    console.log('Page ' + page + ': no listings');
    break;
  }

  const recordsBeforePage = records.length;
  const seenBeforePage = seen.size;
  for (const item of listings) {
    const url = item.url ?? (item.id == null ? null : 'https://www.vinted.pl/items/' + item.id);
    const uniqueKey = url ?? String(item.id ?? (page + '/' + records.length));
    if (seen.has(uniqueKey)) continue;
    seen.add(uniqueKey);

    if (!isActive(item)) continue;

    records.push({
      item_name: item.title ?? item.item_name ?? null,
      price: priceFor(item),
      url,
      image_url: imageFor(item),
      is_active: true,
    });
  }

  const newRecords = records.length - recordsBeforePage;
  const newListings = seen.size - seenBeforePage;
  console.log('Page ' + page + ': ' + listings.length + ' listings, ' + newRecords + ' new active');
  if (newListings === 0) {
    console.log('Page ' + page + ' repeats previously collected listings; stopping.');
    break;
  }

  const delay = Math.floor(Math.random() * 10) + 1;
  console.log('Waiting ' + delay + ' seconds before the next page…');
  await sleep(delay * 1_000);
}

const resolvedOutput = resolve(outputFile);
const resolvedMetaOutput = resolve(metaOutputFile);
await mkdir(dirname(resolvedOutput), { recursive: true });
await mkdir(dirname(resolvedMetaOutput), { recursive: true });
await writeFile(resolvedOutput, JSON.stringify(records, null, 2) + '\n', 'utf8');
await writeFile(resolvedMetaOutput, JSON.stringify({
  updated_at: new Date().toISOString(),
  items_count: records.length,
}, null, 2) + '\n', 'utf8');
console.log('Saved ' + records.length + ' listings.');
