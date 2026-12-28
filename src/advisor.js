// Data-source advisor: a few plain questions -> a recommended way to collect data.
// Pure module (no DOM).

const YES_NO = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];

export const QUESTIONS = [
  { id: 'hasList', text: 'Do you have a list of everyone in the group you want to study?', options: YES_NO },
  { id: 'size', text: 'How big is the group?', options: [
    { value: 'small', label: 'Small (fewer than 200 people)' },
    { value: 'large', label: 'Large (200 people or more)' },
  ] },
  { id: 'subgroups', text: 'Do you need to compare groups (for example men and women, or different departments)?', options: YES_NO },
  { id: 'spread', text: 'Are the people spread across many places (for example many schools or towns)?', options: YES_NO },
  { id: 'existingData', text: 'Does the data already exist somewhere (records, files, a database)?', options: YES_NO },
];

const RESULTS = {
  'existing-records': {
    title: 'Use the records you already have',
    why: 'The data already exists, so collecting it again would cost time and bother people for nothing. Check that the records cover the people and period you care about.',
    warnings: ['Existing records were collected for another purpose, so check they really answer your question.'],
  },
  census: {
    title: 'Ask everyone (a census)',
    why: 'Your group is small and you have a list of everyone, so you can simply include all of them. That removes sampling error entirely, because nobody is left out.',
    warnings: [],
  },
  stratified: {
    title: 'Sample each group separately (stratified sample)',
    why: 'You have a list and want to compare groups. Drawing a random sample inside each group makes sure every group is represented with enough people to compare fairly.',
    warnings: ['Make sure each group gets enough people; very small groups give uncertain results.'],
  },
  'simple-random': {
    title: 'Pick people at random from your list (simple random sample)',
    why: 'You have a list of everyone, so you can give each person the same chance of being picked. This is the fairest way to get a sample that reflects the whole group.',
    warnings: [],
  },
  cluster: {
    title: 'Pick some places at random, then include people there (cluster sample)',
    why: 'You have no full list and people are spread out, so visiting everywhere is impractical. Randomly choose some places (such as schools or towns) and collect data from the people in them.',
    warnings: ['Choose several places, not just one or two; people in the same place tend to be alike.'],
  },
  convenience: {
    title: 'Ask whoever you can reach (convenience sample)',
    why: 'Without a list of everyone and without spread-out places to sample from, the practical option is to ask the people you can reach. It is quick, but not everyone had a chance to be included.',
    warnings: ['Results may not represent the whole group'],
  },
};

function pick(a) {
  if (a.existingData === 'yes') return 'existing-records';
  if (a.size === 'small' && a.hasList === 'yes') return 'census';
  if (a.hasList === 'yes' && a.subgroups === 'yes') return 'stratified';
  if (a.hasList === 'yes') return 'simple-random';
  if (a.spread === 'yes') return 'cluster';
  return 'convenience';
}

export function recommend(answers) {
  const a = answers ?? {};
  for (const q of QUESTIONS) {
    if (a[q.id] === undefined || a[q.id] === null || a[q.id] === '') {
      throw new RangeError(`Please answer: ${q.text}`);
    }
    if (!q.options.some(o => o.value === a[q.id])) {
      const allowed = q.options.map(o => `"${o.label}"`).join(' or ');
      throw new RangeError(`"${a[q.id]}" is not a valid answer to: ${q.text} Please choose ${allowed}.`);
    }
  }
  const method = pick(a);
  const r = RESULTS[method];
  return { method, title: r.title, why: r.why, warnings: [...r.warnings] };
}
