import { parseChannels } from '../../shared/channels/parseChannels';
import rawChannels from './channels.json';

/**
 * A sample list for tests and local development: real names, groups and places, made-up
 * links. It is not the site's list, which lives in the Worker's storage (DESIGN.md, section 4).
 */
export const sampleChannels = parseChannels(rawChannels);
