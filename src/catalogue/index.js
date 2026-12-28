import health from './health.js';
import work from './work.js';
import education from './education.js';
import environment from './environment.js';
import housing from './housing.js';
import society from './society.js';
import population from './population.js';
import { VERIFIED } from './verified.js';

export const AREAS = [
  { id: 'health', label: 'Health' },
  { id: 'work', label: 'Work & income' },
  { id: 'education', label: 'Education' },
  { id: 'environment', label: 'Environment & energy' },
  { id: 'housing', label: 'Housing & living' },
  { id: 'society', label: 'Society & opinions' },
  { id: 'population', label: 'Population & demographics' },
];

export const CATALOGUE = {
  areas: AREAS,
  topics: [...health, ...work, ...education, ...environment, ...housing, ...society, ...population],
};

export { VERIFIED };
