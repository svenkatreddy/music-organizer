import assert from 'node:assert';
import { sanitize, applyFormat, parseFilename } from '../utils/organizer.js';
import { fetchFromProviders } from '../utils/providers/index.js';

describe('sanitize()', () => {
  it('should remove special characters', () => {
    assert.strictEqual(sanitize('My/Song:Title*?'), 'MySongTitle');
  });

  it('should preserve valid characters', () => {
    assert.strictEqual(sanitize('Track 01 - Hello World'), 'Track 01 - Hello World');
  });
});

describe('applyFormat()', () => {
  const tags = {
    title: 'Track Title',
    artist: 'Test Artist',
    album: 'Test Album',
    track: '01',
    year: '2023',
    genre: 'Pop',
    disc: '1'
  };

  it('should generate correct formatted path', () => {
    const format = '{year}/{album}/{track} - {title}';
    assert.strictEqual(applyFormat(format, tags, 'original'), '2023/Test Album/01 - Track Title');
  });

  it('should handle unknown tokens gracefully', () => {
    const format = '{unknown}/{title}';
    assert.strictEqual(applyFormat(format, tags, 'original'), 'Unknown/Track Title');
  });

  it('should support {original}', () => {
    assert.strictEqual(applyFormat('{original}', tags, 'OriginalName'), 'OriginalName');
  });
});

describe('parseFilename()', () => {
  it('splits artist and title', () => {
    assert.deepStrictEqual(parseFilename('Some Artist - Some Title.mp3'), {
      artist: 'Some Artist',
      title: 'Some Title',
    });
  });

  it('keeps a plain name as the title', () => {
    assert.deepStrictEqual(parseFilename('Just A Title.flac'), {
      artist: '',
      title: 'Just A Title',
    });
  });
});

describe('fetchFromProviders()', () => {
  it('passes a real query to the Spotify fallback', async () => {
    let spotifyQuery;
    const result = await fetchFromProviders(
      { artist: 'Some Artist', title: 'Some Title', original: 'Some Artist - Some Title' },
      { spotifyClientId: 'id', spotifyClientSecret: 'secret' },
      {
        musicBrainz: async () => { throw new Error('down'); },
        spotify: async (query) => {
          spotifyQuery = query;
          return { title: 'Some Title', artist: 'Some Artist' };
        },
        lastFm: async () => ({}),
      }
    );
    assert.strictEqual(spotifyQuery, 'Some Artist Some Title');
    assert.strictEqual(result.artist, 'Some Artist');
  });

  it('falls through to Last.fm with the file name when artist is missing', async () => {
    let lastFmQuery;
    const result = await fetchFromProviders(
      { artist: '', title: 'Only Title', original: 'Only Title' },
      {},
      {
        musicBrainz: async () => ({}),
        spotify: async () => { throw new Error('down'); },
        lastFm: async (query) => {
          lastFmQuery = query;
          return { title: 'Only Title', artist: 'Found Artist' };
        },
      }
    );
    assert.strictEqual(lastFmQuery, 'Only Title');
    assert.strictEqual(result.artist, 'Found Artist');
  });

  it('returns an empty object when every provider fails', async () => {
    const result = await fetchFromProviders(
      { artist: 'A', title: 'T', original: 'A - T' },
      {},
      {
        musicBrainz: async () => { throw new Error('down'); },
        spotify: async () => { throw new Error('down'); },
        lastFm: async () => { throw new Error('down'); },
      }
    );
    assert.deepStrictEqual(result, {});
  });
});
