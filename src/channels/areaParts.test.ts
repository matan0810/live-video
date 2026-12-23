import { expect, it } from 'vitest';
import { areaParts } from './areaParts';
import { bundledChannels } from './index';

it('lists the real regional stations by area, each once, those without one last', () => {
  const stations = bundledChannels.filter((channel) => channel.group === 'radio-regional');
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
