// The bundled frameworks, in the order they are offered, with the picker metadata for each.
// Generated from the catalog folder; edit the catalog files and the meta side files, not this list.
import c_nist_csf_2 from './nist-csf-2.js';
import c_soc2 from './soc2.js';
import c_iso27001 from './iso27001.js';
import c_gdpr from './gdpr.js';
import c_hipaa from './hipaa.js';
import c_cis_controls_8 from './cis-controls-8.js';
import c_nis2 from './nis2.js';
import c_nist_800_171 from './nist-800-171.js';
import c_ccpa_cpra from './ccpa-cpra.js';
import c_coppa from './coppa.js';
import c_in_dpdp from './in-dpdp.js';
import c_iso27018 from './iso27018.js';
import c_iso27701 from './iso27701.js';
import c_lgpd from './lgpd.js';
import c_nist_privacy from './nist-privacy.js';
import c_sg_pdpa from './sg-pdpa.js';
import c_pipeda from './pipeda.js';
import c_pipl from './pipl.js';
import c_csa_ccm_4 from './csa-ccm-4.js';
import c_iso27017 from './iso27017.js';
import c_dora from './dora.js';
import c_iso13485 from './iso13485.js';
import c_iso22000 from './iso22000.js';
import c_pci_dss_4 from './pci-dss-4.js';
import c_tpn_mpa from './tpn-mpa.js';
import c_au_essential_eight from './au-essential-eight.js';
import c_bizsafe from './bizsafe.js';
import c_in_cert_in from './in-cert-in.js';
import c_uk_cyber_essentials from './uk-cyber-essentials.js';
import c_sg_cyber_essentials from './sg-cyber-essentials.js';
import c_sg_cyber_trust from './sg-cyber-trust.js';
import c_glba_safeguards from './glba-safeguards.js';
import c_sox_itgc from './sox-itgc.js';
import c_cobit_2019 from './cobit-2019.js';
import c_iso14001 from './iso14001.js';
import c_iso37001 from './iso37001.js';
import c_iso37301 from './iso37301.js';
import c_iso45001 from './iso45001.js';
import c_iso50001 from './iso50001.js';
import c_iso20000_1 from './iso20000-1.js';
import c_cmmi_3 from './cmmi-3.js';
import c_iso9001 from './iso9001.js';
import c_iso22301 from './iso22301.js';
import c_eu_ai_act from './eu-ai-act.js';
import c_iso42001 from './iso42001.js';
import c_wcag_2_2 from './wcag-2-2.js';

export const BUILT_IN = [c_nist_csf_2, c_soc2, c_iso27001, c_gdpr, c_hipaa, c_cis_controls_8, c_nis2, c_nist_800_171, c_ccpa_cpra, c_coppa, c_in_dpdp, c_iso27018, c_iso27701, c_lgpd, c_nist_privacy, c_sg_pdpa, c_pipeda, c_pipl, c_csa_ccm_4, c_iso27017, c_dora, c_iso13485, c_iso22000, c_pci_dss_4, c_tpn_mpa, c_au_essential_eight, c_bizsafe, c_in_cert_in, c_uk_cyber_essentials, c_sg_cyber_essentials, c_sg_cyber_trust, c_glba_safeguards, c_sox_itgc, c_cobit_2019, c_iso14001, c_iso37001, c_iso37301, c_iso45001, c_iso50001, c_iso20000_1, c_cmmi_3, c_iso9001, c_iso22301, c_eu_ai_act, c_iso42001, c_wcag_2_2];
export const BUILT_IN_IDS = BUILT_IN.map((f) => f.id);

/** Picker groups, in display order. */
export const CATEGORIES = [
  { id: 'security', name: 'Security', description: 'Information and cyber security frameworks and control sets.' },
  { id: 'privacy', name: 'Privacy and data protection', description: 'Laws and frameworks about personal data.' },
  { id: 'cloud', name: 'Cloud', description: 'Controls specific to cloud services and their customers.' },
  { id: 'industry', name: 'Industry', description: 'Rules for payments, media, finance, food, medical devices and other sectors.' },
  { id: 'regional', name: 'Country-specific', description: 'National schemes, marks and directions.' },
  { id: 'management', name: 'Management systems', description: 'Governance, service, compliance and anti-bribery management.' },
  { id: 'quality', name: 'Quality and maturity', description: 'Quality management and process maturity.' },
  { id: 'continuity', name: 'Continuity and resilience', description: 'Keeping the organization running through disruption.' },
  { id: 'ai', name: 'AI', description: 'Managing and regulating artificial intelligence.' },
  { id: 'accessibility', name: 'Accessibility', description: 'Making digital products usable by everyone.' },
];

/** Picker metadata per bundled framework: category, region, whether a third party can certify or attest it, and a one-line blurb. */
export const META = {
  'nist-csf-2': { category: 'security', region: 'US', certifiable: false, popular: true, blurb: 'A widely used way to organize cybersecurity, from governance to recovery.' },
  'soc2': { category: 'security', region: 'US', certifiable: true, popular: true, blurb: 'What auditors check for a SOC 2 report on security, availability and privacy.' },
  'iso27001': { category: 'security', region: 'Global', certifiable: true, popular: true, blurb: 'The international standard for an information security management system.' },
  'gdpr': { category: 'privacy', region: 'EU', certifiable: false, popular: true, blurb: 'The EU and UK law on personal data: lawful use, rights, security and breaches.' },
  'hipaa': { category: 'privacy', region: 'US', certifiable: false, popular: true, blurb: 'The US rule for protecting electronic health information.' },
  'cis-controls-8': { category: 'security', region: 'Global', certifiable: false, popular: true, blurb: 'The 18 CIS controls with the IG1 essential cyber hygiene safeguards; a practical baseline for any team.' },
  'nis2': { category: 'security', region: 'EU', certifiable: false, popular: false, blurb: 'The EU cybersecurity law for essential and important entities: measures, 24/72-hour reporting, fines.' },
  'nist-800-171': { category: 'security', region: 'US', certifiable: true, popular: false, blurb: 'For contractors handling controlled unclassified information for US agencies; the basis of CMMC Level 2.' },
  'ccpa-cpra': { category: 'privacy', region: 'US', certifiable: false, popular: false, blurb: 'California\'s consumer privacy law and CPPA rules: rights, opt-outs, risk assessments, cyber audits.' },
  'coppa': { category: 'privacy', region: 'US', certifiable: false, popular: false, blurb: 'US rule for online services collecting data from children under 13: notice, parental consent, security.' },
  'in-dpdp': { category: 'privacy', region: 'India', certifiable: false, popular: false, blurb: 'India\'s data protection law and 2025 Rules: notice, consent, security, breach reporting, children and rights.' },
  'iso27018': { category: 'privacy', region: 'Global', certifiable: true, popular: false, blurb: 'Privacy controls for cloud providers that process personal data on behalf of their customers.' },
  'iso27701': { category: 'privacy', region: 'Global', certifiable: true, popular: false, blurb: 'Privacy information management system for controllers and processors, certifiable on its own since 2025.' },
  'lgpd': { category: 'privacy', region: 'Brazil', certifiable: false, popular: false, blurb: 'Brazil\'s general data protection law: legal bases, rights, the encarregado, security and ANPD reporting.' },
  'nist-privacy': { category: 'privacy', region: 'US', certifiable: false, popular: false, blurb: 'NIST\'s voluntary privacy risk framework: identify, govern, control, communicate and protect.' },
  'sg-pdpa': { category: 'privacy', region: 'Singapore', certifiable: false, popular: false, blurb: 'Singapore\'s data protection law: consent, notification, access, protection, breach notification and DNC rules.' },
  'pipeda': { category: 'privacy', region: 'Canada', certifiable: false, popular: false, blurb: 'Canada\'s federal private-sector privacy law: the ten fair information principles and breach reporting.' },
  'pipl': { category: 'privacy', region: 'China', certifiable: false, popular: false, blurb: 'China\'s personal information law: consent, sensitive data, cross-border transfer routes, audits and rights.' },
  'csa-ccm-4': { category: 'cloud', region: 'Global', certifiable: true, popular: false, blurb: 'For cloud providers and their customers; the 197 controls behind CSA STAR self-assessment and certification.' },
  'iso27017': { category: 'cloud', region: 'Global', certifiable: true, popular: false, blurb: 'Cloud-specific security controls for cloud providers and their customers, built on ISO 27001/27002.' },
  'dora': { category: 'industry', region: 'EU', certifiable: false, popular: false, blurb: 'EU rules for banks, insurers and other financial firms on ICT risk, incidents, testing and providers.' },
  'iso13485': { category: 'industry', region: 'Global', certifiable: true, popular: false, blurb: 'Quality management for medical device makers and their suppliers, aligned with device regulations worldwide.' },
  'iso22000': { category: 'industry', region: 'Global', certifiable: true, popular: false, blurb: 'Certifiable food safety system with HACCP for any organization in the food chain.' },
  'pci-dss-4': { category: 'industry', region: 'Global', certifiable: true, popular: true, blurb: 'For any business that stores, processes or transmits payment card data, and its service providers.' },
  'tpn-mpa': { category: 'industry', region: 'Global', certifiable: true, popular: false, blurb: 'For media and entertainment vendors handling studio content: post, VFX, dubbing, localization and cloud.' },
  'au-essential-eight': { category: 'regional', region: 'Australia', certifiable: false, popular: false, blurb: 'Australia\'s eight baseline mitigations, tracked at Maturity Levels One to Three.' },
  'bizsafe': { category: 'regional', region: 'Singapore', certifiable: true, popular: false, blurb: 'Singapore WSH Council\'s five-level safety recognition, from top-management training to a certified WSHMS.' },
  'in-cert-in': { category: 'regional', region: 'India', certifiable: false, popular: false, blurb: 'India\'s CERT-In 6-hour incident reporting, 180-day log and KYC directions, plus IT Act s.43A and SPDI Rules.' },
  'uk-cyber-essentials': { category: 'regional', region: 'UK', certifiable: true, popular: false, blurb: 'The UK government-backed baseline: five technical controls, self-assessed or audited for Plus.' },
  'sg-cyber-essentials': { category: 'regional', region: 'Singapore', certifiable: true, popular: false, blurb: 'CSA\'s baseline cyber hygiene mark for Singapore SMEs: assets, protection, updates, backup and response.' },
  'sg-cyber-trust': { category: 'regional', region: 'Singapore', certifiable: true, popular: false, blurb: 'CSA\'s tiered mark for Singapore organizations: 22 domains across Supporter to Advocate tiers.' },
  'glba-safeguards': { category: 'regional', region: 'US', certifiable: false, popular: false, blurb: 'For non-bank financial firms under FTC oversight: the security program the Safeguards Rule requires.' },
  'sox-itgc': { category: 'regional', region: 'US', certifiable: false, popular: false, blurb: 'For US-listed companies: officer certifications, 404 internal control and the ITGCs auditors test.' },
  'cobit-2019': { category: 'management', region: 'Global', certifiable: false, popular: false, blurb: 'For boards, CIOs and IT leaders governing and managing enterprise information and technology.' },
  'iso14001': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Environmental management for any organization that wants to control its impacts and meet environmental laws.' },
  'iso37001': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Certifiable anti-bribery program: due diligence, gifts rules, speak-up channels and investigations.' },
  'iso37301': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Certifiable framework for running an organization-wide compliance program and culture.' },
  'iso45001': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Occupational health and safety management for employers that want to prevent work-related injury and illness.' },
  'iso50001': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Energy management for organizations that want to cut energy use and costs and prove the improvement.' },
  'iso20000-1': { category: 'management', region: 'Global', certifiable: true, popular: false, blurb: 'Service management system for IT and managed service providers that run services against agreed levels.' },
  'cmmi-3': { category: 'quality', region: 'Global', certifiable: true, popular: false, blurb: 'For software, services and engineering organizations improving process maturity toward an appraisal.' },
  'iso9001': { category: 'quality', region: 'Global', certifiable: true, popular: true, blurb: 'The world\'s most used quality management standard, for any organization that wants consistent products.' },
  'iso22301': { category: 'continuity', region: 'Global', certifiable: true, popular: false, blurb: 'Business continuity management system for any organization that must keep operating through disruption.' },
  'eu-ai-act': { category: 'ai', region: 'EU', certifiable: false, popular: false, blurb: 'EU law for anyone who builds, sells or uses AI in the EU: bans, high-risk duties, transparency, GPAI.' },
  'iso42001': { category: 'ai', region: 'Global', certifiable: true, popular: false, blurb: 'Certifiable management system for organizations that build or use AI responsibly.' },
  'wcag-2-2': { category: 'accessibility', region: 'Global', certifiable: false, popular: false, blurb: 'For websites, web apps and digital products that must be usable by people with disabilities.' },
};

/** Plain-language tag line for each bundled framework, used on the picker. */
export const BLURB = Object.fromEntries(Object.entries(META).map(([id, m]) => [id, m.blurb]));

/** Quick picks: common combinations, so a company can start from a sensible set and adjust. */
export const BUNDLES = [
  { id: 'saas', name: 'SaaS or software company', description: 'Selling software to businesses, often asked for SOC 2 and ISO 27001.', frameworks: ['soc2', 'iso27001', 'gdpr', 'nist-csf-2'] },
  { id: 'payments', name: 'Handles card payments', description: 'Stores, processes or transmits cardholder data.', frameworks: ['pci-dss-4', 'soc2', 'iso27001'] },
  { id: 'media', name: 'Media and entertainment vendor', description: 'Works with studio and streaming content, assessed through TPN.', frameworks: ['tpn-mpa', 'iso27001', 'soc2'] },
  { id: 'health-us', name: 'US healthcare', description: 'Handles protected health information.', frameworks: ['hipaa', 'soc2', 'nist-csf-2'] },
  { id: 'singapore', name: 'Singapore business', description: 'Local marks and the PDPA.', frameworks: ['sg-cyber-essentials', 'bizsafe', 'sg-pdpa', 'iso27001'] },
  { id: 'india', name: 'India business', description: 'The DPDP Act, CERT-In directions and ISO 27001.', frameworks: ['in-dpdp', 'in-cert-in', 'iso27001'] },
  { id: 'eu-regulated', name: 'EU regulated entity', description: 'NIS2 or DORA plus the GDPR.', frameworks: ['nis2', 'dora', 'gdpr', 'iso27001'] },
  { id: 'ai', name: 'Builds or deploys AI', description: 'The EU AI Act and the AI management standard.', frameworks: ['eu-ai-act', 'iso42001', 'iso27001'] },
  { id: 'quality', name: 'Quality, environment, safety', description: 'The classic integrated management system trio.', frameworks: ['iso9001', 'iso14001', 'iso45001'] },
  { id: 'cloud', name: 'Cloud provider', description: 'Cloud-specific security and privacy controls.', frameworks: ['iso27017', 'iso27018', 'csa-ccm-4', 'soc2'] },
];

/** Every framework the user can see: the bundled ones plus their own. */
export function allFrameworks(state) {
  return [...BUILT_IN, ...(state?.custom || [])];
}

export function frameworkById(state, id) {
  return allFrameworks(state).find((f) => f.id === id) || null;
}

/** Picker metadata for any framework, with a fallback for custom ones. */
export function metaFor(f) {
  return META[f.id] || { category: 'custom', region: '', certifiable: false, popular: false, blurb: 'A framework you added.' };
}
