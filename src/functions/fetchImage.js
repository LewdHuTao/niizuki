async function getImageUrl(info) {
  if (info.sourceName === "spotify") {
    try {
      const match = info.uri.match(/track\/([a-zA-Z0-9]+)/);
      if (match) {
        const res = await fetch(
          `https://open.spotify.com/oembed?url=${info.uri}`
        );
        const json = await res.json();

        return json.thumbnail_url;
      }
    } catch (error) {
      return null;
    }
  }

  if (info.sourceName === "applemusic") {
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${info.identifier}`
      );

      const response = await res.json();

      return response.results[0].artworkUrl100;
    } catch (error) {
      return null;
    }
  }

  if (info.sourceName === "soundcloud") {
    try {
      const res = await fetch(
        `https://soundcloud.com/oembed?format=json&url=${info.uri}`
      );
      const json = await res.json();
      const thumbnailUrl = json.thumbnail_url;

      return thumbnailUrl;
    } catch (error) {
      return null;
    }
  }

  if (info.sourceName === "youtube") {
    try {
      const thumbnailUrl = `https://img.youtube.com/vi/${info.identifier}/maxresdefault.jpg`;

      return thumbnailUrl;
    } catch {
      return null;
    }
  }
}

module.exports = { getImageUrl };
