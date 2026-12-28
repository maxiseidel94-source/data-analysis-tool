/** Plain-language glossary behind every "i" button. */
export const GLOSSARY = {
  'confidence level': 'How sure you want to be that your result covers the truth. 95% means that if you repeated the survey 100 times, about 95 of the results would capture the true value.',
  'margin of error': '±5% means the true value is probably within 5 percentage points of your result. A smaller margin needs more people.',
  'sample size': 'The number of people (or items) you actually ask or measure. Example: 400 people out of a town of 20,000.',
  'population': 'Everyone or everything you want to learn about. Example: all 20,000 customers, even if you only ask 400.',
  'finite population correction': 'A small adjustment when your sample is a big share of a small population. Asking 90 of 100 people tells you almost everything, so you need fewer than the usual formula says.',
  'confidence interval': 'A range that probably contains the true value. Example: "60% (55%–65%)" means the real share is probably between 55% and 65%.',
  'standard deviation': 'A measure of how spread out the values are. Small means most values are close to the average; large means they vary a lot.',
  'median': 'The middle value when all values are sorted. Half are below it, half above. Example: for 1, 2, 100 the median is 2.',
  'quartile': 'Cut-off points that split sorted values into four equal parts. The first quartile has 25% of values below it, the third has 75% below it.',
  'outlier': 'A value far away from the others, such as an age of 250. It may be a typing error or a real extreme case, so look before removing it.',
  'stratified sample': 'You split the population into groups (like age bands) and sample from each group. This makes sure every group is represented.',
  'response rate': 'The share of people you contacted who actually answered. Example: 120 answers from 400 invitations is 30%.',
  'standardised question': 'A survey question that was written and tested by experts and is used word for word in big surveys. Using the same wording lets you compare your results with theirs.',
  'official statistics': 'Numbers collected and published by public bodies such as Destatis or Eurostat, for example counts from registers or large surveys. You download the tables instead of asking people yourself.',
  'check status': 'Key numbers are calculated twice, by two different methods. ✓ checked means the two calculations agree – it does not check whether the data itself is right (check your data in the Clean step), ⚠ means they differ and the number needs a second look, "not checked" means no second calculation was made.',
  'missing value': 'An empty answer or a placeholder like "n/a" or "-". Missing values are left out of calculations, not counted as zero.',
  'duplicate': 'A row that appears more than once with the same content, for example the same person entered twice. Duplicates can make results look more certain than they are.',
  'recode': 'Replace values with new ones or group them. Example: turn ages into bands like 18–29, 30–49, 50+.',
  'crosstab': 'A table that counts how often two things occur together. Example: how many women and men chose each answer.',
  'cluster sample': 'You pick whole groups (like schools or villages) at random and survey everyone in them. It is cheaper but usually less precise.',
  'simple random sample': 'Everyone in the population has the same chance of being picked, like drawing names from a hat.',
  'census': 'Asking or counting everyone in the population instead of just a sample.',
  'convenience sample': 'People who are easy to reach, such as friends or passers-by. Quick, but the results may not represent the whole population.',
  'privacy/personal data': 'Information that can identify a person, like a name, email or phone number. Remove or hide it before sharing your data.',
  'expected proportion': 'Your best guess of the share of people who will give a certain answer. If you have no idea, keep 50%: it is the safest choice and gives the largest sample.',
  'mean': 'The average: add up all values and divide by how many there are. A few very large values can pull it up a lot.',
  'existing records': 'Data that has already been collected, for example customer lists, school registers or sales files. Using it saves time, but check it fits your question.',
  'z value': 'A number from the normal distribution that belongs to your confidence level, for example 1.96 for 95%. The calculators use it in their formulas.',
  'frequency table': 'A table that counts how often each answer occurs and shows it as a percentage of all answers.',
  'mask': 'Replace each real value (like an email address) with a neutral code such as "Person 1", so people cannot be recognised but rows can still be told apart.',
  'proportional allocation': 'Each group gets a share of the sample that matches its share of the population. A group with 30% of the people gets 30% of the interviews.',
  'equal allocation': 'Every group gets the same number of interviews, whatever its size. Useful when you want to compare small groups with large ones.',
  'filter': 'Keep only the rows that meet a condition, for example only people aged 18 or older. The other rows are set aside (you can undo this).',
  'derived column': 'A new column calculated from existing ones, for example income per person, or ages grouped into bands.',
  'tidy text': 'Removes extra spaces and makes spellings that differ only in capital letters the same, so "nord", "Nord " and "NORD" count as one answer.',
  'data type': 'What kind of values a column holds: numbers (you can calculate with them), text (answers or names) or dates.',
  'small group warning': 'Shown when a group has very few people (for example fewer than 5). Results for tiny groups are unreliable and may reveal who someone is.',
};

/** Case-insensitive lookup with a plain fallback. */
export function explain(term) {
  if (typeof term !== 'string') return 'No explanation yet.';
  const key = term.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(GLOSSARY, key) ? GLOSSARY[key] : 'No explanation yet.';
}
