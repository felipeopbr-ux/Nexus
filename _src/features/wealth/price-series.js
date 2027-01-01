// Apenas cotações públicas em memória. Uma requisição por moeda e período.
const priceSeries = new Map();
const priceRequests = new Map();
const maxSeries = 6;
const seriesLifetime = 120000;

function cachedSeries(key) {
  const now = Date.now();
  for (const [id, entry] of priceSeries) {
    if (now >= entry.expires) priceSeries.delete(id);
  }
  return priceSeries.get(key)?.points;
}

function ohlc(id, days) {
  const key = id + '|' + days;
  const points = cachedSeries(key);
  if (points) return Promise.resolve(points);
  if (priceRequests.has(key)) return priceRequests.get(key);
  const request = fetchSeries(id, days)
    .then((data) => {
      if (priceSeries.size >= maxSeries) priceSeries.delete(priceSeries.keys().next().value);
      priceSeries.set(key, { points: data, expires: Date.now() + seriesLifetime });
      return data;
    })
    .finally(() => priceRequests.delete(key));
  priceRequests.set(key, request);
  return request;
}

function fetchSeries(id, days) {
  return fetch(
    'https://api.coingecko.com/api/v3/coins/' + encodeURIComponent(id) + '/ohlc?vs_currency=usd&days=' + days
  )
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(function (a) {
      if (!Array.isArray(a)) throw new Error('x');
      return a;
    });
}
