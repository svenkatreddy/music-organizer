import { fetchFromMusicBrainz } from './musicbrainz.js';
import { fetchFromLastFM } from './lastfm.js';
import { fetchFromSpotify } from './spotify.js';

const defaultProviders = {
  musicBrainz: fetchFromMusicBrainz,
  spotify: fetchFromSpotify,
  lastFm: fetchFromLastFM,
};

export async function fetchFromProviders({ artist, title, original }, options = {}, providers = defaultProviders) {
  // The Spotify and Last.fm fallbacks used to receive an undefined
  // variable here, so they always failed silently. Build the query
  // from the artist and title, or fall back to the file name.
  const query = [artist, title].filter(Boolean).join(' ') || original || '';

  try {
    const mb = await providers.musicBrainz({ artist, title, original });
    if (mb && mb.title && mb.artist) return mb;
  } catch {}

  try {
    const sp = await providers.spotify(query, options.spotifyClientId, options.spotifyClientSecret);
    if (sp && sp.title && sp.artist) return sp;
  } catch {}

  try {
    const lf = await providers.lastFm(query, options.lastfmKey);
    return lf || {};
  } catch {
    return {};
  }
}
