const { JSDOM } = require("jsdom");

async function scAutoPlay(url) {
  const res = await fetch(`${url}/recommended`);

  const html = await res.text();

  const dom = new JSDOM(html);
  const document = dom.window.document;

  const secondNoscript = document.querySelectorAll("noscript")[1];
  const sectionElement = secondNoscript.querySelector("section");
  const articleElements = sectionElement.querySelectorAll("article");

  articleElements.forEach((articleElement) => {
    const h2Element = articleElement.querySelector('h2[itemprop="name"]');

    const aElement = h2Element.querySelector('a[itemprop="url"]');
    const href = `https://soundcloud.com${aElement.getAttribute("href")}`;

    return href;
  });
}

async function amAutoPlay(track_id, retries = 3) {
  async function fetchWithRetry(url, options, retries) {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const res = await fetch(url, options);
        return await res.json();
      } catch (error) {
        if (attempt === retries - 1) {
          throw new Error("No track found.");
        }
      }
    }
  }
  const trackData = await fetchWithRetry(
    `https://itunes.apple.com/lookup?id=${track_id}`,
    retries
  );

  if (!trackData.results || trackData.results.length === 0) {
    throw new Error("No track found.");
  }

  const track = trackData.results[0];
  const genreName = track.primaryGenreName;

  const relatedData = await fetchWithRetry(
    `https://itunes.apple.com/search?term=${encodeURIComponent(
      genreName
    )}&entity=song`,
    retries
  );

  if (!relatedData.results || relatedData.results.length === 0) {
    throw new Error("No track found.");
  }

  return relatedData.results.filter(
    (item) => item.wrapperType === "track" && item.trackId !== track_id
  );
}

async function spAutoPlay(track_id, retries = 3) {
  /**
   * At the moment this will do nothing
   * Spotify not letting us access the public token anymore ;-;
   */

  return;
}

async function dzAutoPlay(trackId, retries = 3) {
  async function fetchWithRetryJson(url, options = {}, retriesLeft = 3) {
    for (let attempt = 0; attempt < retriesLeft; attempt++) {
      try {
        const res = await fetch(url, options);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        if (attempt === retriesLeft - 1) throw err;
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
      }
    }
  }

  const trackData = await fetchWithRetryJson(`https://api.deezer.com/track/${trackId}`, {}, retries);
  if (!trackData || trackData.error) throw new Error("Deezer track not found");

  const originalTrackId = String(trackData.id);
  const artistId = trackData.artist?.id ? String(trackData.artist.id) : null;
  const candidates = new Map();

  function addTracksArray(arr) {
    if (!Array.isArray(arr)) return;
    for (const t of arr) {
      if (!t || !t.id) continue;
      const tid = String(t.id);
      if (tid === originalTrackId) continue;
      if (!candidates.has(tid)) candidates.set(tid, t);
    }
  }

  if (artistId) {
    try {
      const topRes = await fetchWithRetryJson(`https://api.deezer.com/artist/${artistId}/top?limit=12`, {}, retries);
      if (topRes?.data) addTracksArray(topRes.data);
    } catch (_) {}
  }

  if (artistId) {
    try {
      const relRes = await fetchWithRetryJson(`https://api.deezer.com/artist/${artistId}/related`, {}, retries);
      const relatedArtists = (relRes && relRes.data) || [];
      const toFetch = relatedArtists.slice(0, 5);

      const topPromises = toFetch.map((ra) =>
        fetchWithRetryJson(`https://api.deezer.com/artist/${ra.id}/top?limit=6`, {}, retries)
          .then((r) => (r?.data ? r.data : []))
          .catch(() => [])
      );

      const topResults = await Promise.all(topPromises);
      topResults.forEach((arr) => addTracksArray(arr));
    } catch (_) {}
  }

  if (candidates.size === 0) {
    try {
      const q = `${encodeURIComponent(trackData.title || "")} ${encodeURIComponent(trackData.artist?.name || "")}`;
      const searchRes = await fetchWithRetryJson(`https://api.deezer.com/search?q=${q}&limit=20`, {}, retries);
      if (searchRes?.data) addTracksArray(searchRes.data);
    } catch (_) {}
  }

  const arr = Array.from(candidates.values());
  if (!arr.length) throw new Error("No Deezer recommendations found");
  const pick = arr[Math.floor(Math.random() * arr.length)];
  return `https://www.deezer.com/track/${pick.id}`;
} 

module.exports = { scAutoPlay, spAutoPlay, amAutoPlay, dzAutoPlay };
