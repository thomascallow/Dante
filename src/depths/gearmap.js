// which wizard gear pieces were supplied
import { GEAR } from './modelspec.js';
import { hasModel } from './assets.js';
export { GEAR };
export const hasGear = (name) => hasModel(`gear_${name}`);
