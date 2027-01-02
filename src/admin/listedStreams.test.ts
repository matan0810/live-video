import { describe, expect, it } from 'vitest';
import { createEmptyDraft } from './drafts';
import { listedStreams } from './listedStreams';
import type { DirectoryStream } from './streamDirectory';

const stream = (channel: string, title: string, url: string): DirectoryStream => ({
  channel,
  title,
  url,
  quality: '',
  limits: [],
});
const mine = stream('Kan11.il', 'Kan 11 HD', 'https://a.example/mine.m3u8');
const other = stream('Kan11.il', 'Kan 11 HD', 'https://a.example/other.m3u8');
const byName = stream('BBCNews.uk', 'BBC News', 'https://a.example/bbc.m3u8');
const fresh = stream('', '', 'https://a.example/new.m3u8');

describe('what the list already has', () => {
  const drafts = [
    createEmptyDraft(mine.url, 'כאן'),
    { ...createEmptyDraft('https://b.example/x.m3u8', 'בי-בי-סי'), nameEn: 'BBC News' },
  ];
  const listed = listedStreams(drafts, [mine, other, byName, fresh]);

  it('is known by the link, by another link of the channel, and by the name', () => {
    expect(listed(mine)).toBe('link');
    expect(listed(other)).toBe('channel');
    expect(listed(byName)).toBe('channel');
  });

  it('does not take a stream with no name for a channel with no English name', () => {
    expect(listed(fresh)).toBeNull();
  });
});
