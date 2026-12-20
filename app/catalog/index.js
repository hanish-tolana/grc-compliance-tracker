// The bundled frameworks, in the order they are offered.
import nist from './nist-csf-2.js';
import soc2 from './soc2.js';
import iso27001 from './iso27001.js';
import gdpr from './gdpr.js';
import hipaa from './hipaa.js';

export const BUILT_IN = [nist, soc2, iso27001, gdpr, hipaa];
export const BUILT_IN_IDS = BUILT_IN.map((f) => f.id);

/** Plain-language tag line for each bundled framework, used on the picker. */
export const BLURB = {
  'nist-csf-2': 'A widely used way to organize cybersecurity, from governance to recovery.',
  soc2: 'What auditors check for a SOC 2 report on security, availability and privacy.',
  iso27001: 'The international standard for an information security management system.',
  gdpr: 'The EU and UK law on personal data: lawful use, rights, security and breaches.',
  hipaa: 'The US rule for protecting electronic health information.',
};

/** Every framework the user can see: the bundled ones plus their own. */
export function allFrameworks(state) {
  return [...BUILT_IN, ...(state?.custom || [])];
}

export function frameworkById(state, id) {
  return allFrameworks(state).find((f) => f.id === id) || null;
}
