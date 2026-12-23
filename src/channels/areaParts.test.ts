import { expect, it } from 'vitest';
import { areaParts } from './areaParts';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';

it('lists the regional stations by area, each once, those without one last', () => {
  const stations = sampleChannels.filter((channel) => channel.group === 'radio-regional');
  const parts = areaParts(stations);
  expect(parts.map(({ area }) => area)).toEqual([
    'center',
    'jerusalem',
    'haifa',
    'north',
    'south',
    null,
  ]);
  expect(parts.flatMap(({ channels }) => channels)).toHaveLength(stations.length);
});
