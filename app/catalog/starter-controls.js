// A starter library of common controls, each mapped to the requirements it helps meet in every bundled
// framework ("do it once, count it everywhere"). The mappings are Trustboard's own suggestions, a starting
// point to review, not an official crosswalk.

export const STARTER_CONTROLS = [
  {
    code: 'GOV-01',
    name: 'Security policies, approved and reviewed',
    description: 'A written set of security policies, approved by leadership, shared with staff and reviewed at least once a year.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.PO-01', 'GV.PO-02'],
      soc2: ['CC1.1', 'CC5.3'],
      iso27001: ['5.2', 'A.5.1'],
      gdpr: ['Art. 24'],
      hipaa: ['164.316(a)', '164.316(b)(2)(iii)'],
    },
  },
  {
    code: 'GOV-02',
    name: 'Named security roles and responsibilities',
    description: 'A named person leads security, and who does what (including for privacy) is written down and known.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.RR-01', 'GV.RR-02'],
      soc2: ['CC1.3'],
      iso27001: ['5.1', '5.3', 'A.5.2'],
      hipaa: ['164.308(a)(2)'],
    },
  },
  {
    code: 'GOV-03',
    name: 'Internal audit and management review',
    description: 'Security is checked against the plan at set times, and leadership reviews the results and agrees improvements.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.OV-01', 'GV.OV-02', 'ID.IM-01', 'ID.IM-02'],
      soc2: ['CC1.2', 'CC4.1', 'CC4.2'],
      iso27001: ['9.1', '9.2', '9.3', '10.1', '10.2'],
      hipaa: ['164.308(a)(8)'],
    },
  },
  {
    code: 'RSK-01',
    name: 'Yearly risk assessment',
    description: 'Threats, weaknesses and their likely impact are assessed at least yearly and whenever something big changes.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.RM-01', 'ID.RA-03', 'ID.RA-04', 'ID.RA-05'],
      soc2: ['CC3.1', 'CC3.2', 'CC3.4'],
      iso27001: ['6.1.1', '6.1.2', '8.2'],
      gdpr: ['Art. 32'],
      hipaa: ['164.308(a)(1)(ii)(A)'],
    },
  },
  {
    code: 'RSK-02',
    name: 'Risk treatment plan',
    description: 'Each significant risk has an owner and a decision (reduce, accept, transfer or avoid), tracked to completion.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['ID.RA-06', 'GV.RM-04'],
      soc2: ['CC3.2', 'CC9.1'],
      iso27001: ['6.1.3', '8.3'],
      hipaa: ['164.308(a)(1)(ii)(B)'],
    },
  },
  {
    code: 'AST-01',
    name: 'Inventory of systems, devices and data',
    description: 'An up-to-date list of hardware, software, cloud services and the important data they hold, each with an owner.',
    frequency: 'half-yearly',
    maps: {
      'nist-csf-2': ['ID.AM-01', 'ID.AM-02', 'ID.AM-07'],
      soc2: ['CC6.1'],
      iso27001: ['A.5.9'],
      hipaa: ['164.310(d)(1)'],
    },
  },
  {
    code: 'HR-01',
    name: 'Security awareness training',
    description: 'Everyone gets security and privacy training when they join and at least once a year, including phishing.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['PR.AT-01', 'PR.AT-02'],
      soc2: ['CC1.4', 'CC2.2'],
      iso27001: ['7.2', '7.3', 'A.6.3'],
      hipaa: ['164.308(a)(5)', '164.308(a)(5)(ii)(A)'],
    },
  },
  {
    code: 'HR-02',
    name: 'Screening, joining and leaving',
    description: 'Background checks where the law allows, signed confidentiality terms, and a checklist when people join, move or leave.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.RR-04'],
      soc2: ['CC1.4'],
      iso27001: ['A.6.1', 'A.6.2', 'A.6.5', 'A.6.6'],
      hipaa: ['164.308(a)(3)(ii)(B)', '164.308(a)(3)(ii)(C)'],
    },
  },
  {
    code: 'IAM-01',
    name: 'Multi-factor sign-in',
    description: 'Multi-factor authentication is required for email, cloud consoles, remote access and every admin account.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.AA-03'],
      soc2: ['CC6.1'],
      iso27001: ['A.8.5'],
      hipaa: ['164.312(d)'],
    },
  },
  {
    code: 'IAM-02',
    name: 'Access approval and regular access reviews',
    description: 'Access is approved before it is given, kept to what each role needs, and reviewed by owners every quarter.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.AA-01', 'PR.AA-05'],
      soc2: ['CC6.2', 'CC6.3'],
      iso27001: ['A.5.15', 'A.5.18', 'A.8.2'],
      hipaa: ['164.308(a)(4)(ii)(B)', '164.308(a)(4)(ii)(C)', '164.312(a)(1)'],
    },
  },
  {
    code: 'IAM-03',
    name: 'Same-day removal of leavers’ access',
    description: 'When someone leaves, their accounts, keys and devices are removed or recovered on their last day.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.AA-05'],
      soc2: ['CC6.2'],
      iso27001: ['A.5.18', 'A.5.11'],
      hipaa: ['164.308(a)(3)(ii)(C)'],
    },
  },
  {
    code: 'DAT-01',
    name: 'Encryption at rest and in transit',
    description: 'Laptops, databases and backups are encrypted, and data crossing networks uses current TLS.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['PR.DS-01', 'PR.DS-02'],
      soc2: ['CC6.1', 'CC6.7'],
      iso27001: ['A.8.24'],
      gdpr: ['Art. 32'],
      hipaa: ['164.312(a)(2)(iv)', '164.312(e)(2)(ii)'],
    },
  },
  {
    code: 'DAT-02',
    name: 'Data classification, retention and deletion',
    description: 'Data is labelled by sensitivity, kept only as long as needed, and deleted or destroyed securely.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['PR.DS-01'],
      soc2: ['C1.1', 'C1.2'],
      iso27001: ['A.5.12', 'A.8.10'],
      gdpr: ['Art. 5(1)'],
      hipaa: ['164.310(d)(2)(i)', '164.310(d)(2)(ii)'],
    },
  },
  {
    code: 'DAT-03',
    name: 'Backups, tested by restoring',
    description: 'Important systems are backed up automatically, a copy is kept apart from production, and restores are tested.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.DS-11'],
      soc2: ['A1.2', 'A1.3'],
      iso27001: ['A.8.13'],
      hipaa: ['164.308(a)(7)(ii)(A)'],
    },
  },
  {
    code: 'OPS-01',
    name: 'Vulnerability scanning and patching',
    description: 'Systems are scanned for known weaknesses and patched within set times (for example 14 days for critical issues).',
    frequency: 'monthly',
    maps: {
      'nist-csf-2': ['ID.RA-01', 'PR.PS-02'],
      soc2: ['CC7.1'],
      iso27001: ['A.8.8'],
      hipaa: ['164.308(a)(1)(ii)(B)'],
    },
  },
  {
    code: 'OPS-02',
    name: 'Malware protection on every device',
    description: 'Laptops and servers run managed anti-malware with automatic updates, and alerts reach someone who acts on them.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['DE.CM-09'],
      soc2: ['CC6.8'],
      iso27001: ['A.8.1', 'A.8.7'],
      hipaa: ['164.308(a)(5)(ii)(B)'],
    },
  },
  {
    code: 'OPS-03',
    name: 'Logging, monitoring and alerting',
    description: 'Security-relevant logs are collected centrally, kept for a set time, and watched for suspicious activity.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.PS-04', 'DE.CM-01', 'DE.CM-03', 'DE.AE-02'],
      soc2: ['CC7.2'],
      iso27001: ['A.8.15', 'A.8.16'],
      hipaa: ['164.312(b)', '164.308(a)(1)(ii)(D)'],
    },
  },
  {
    code: 'OPS-04',
    name: 'Change management',
    description: 'Changes to production are reviewed, tested and approved before release, and can be rolled back.',
    frequency: 'quarterly',
    maps: {
      'nist-csf-2': ['PR.PS-01', 'ID.RA-07'],
      soc2: ['CC8.1'],
      iso27001: ['A.8.9', 'A.8.32'],
    },
  },
  {
    code: 'DEV-01',
    name: 'Secure development',
    description: 'Code is peer-reviewed, dependencies are checked for known flaws, and secrets never live in source code.',
    frequency: 'half-yearly',
    maps: {
      'nist-csf-2': ['PR.PS-06'],
      soc2: ['CC8.1'],
      iso27001: ['A.8.25', 'A.8.28', 'A.8.29'],
      gdpr: ['Art. 25'],
    },
  },
  {
    code: 'NET-01',
    name: 'Network protection',
    description: 'Firewalls, segmentation and secure remote access keep untrusted traffic away from internal systems.',
    frequency: 'half-yearly',
    maps: {
      'nist-csf-2': ['PR.IR-01'],
      soc2: ['CC6.6'],
      iso27001: ['A.8.20', 'A.8.22'],
      hipaa: ['164.312(e)(1)'],
    },
  },
  {
    code: 'PHY-01',
    name: 'Physical access to offices and equipment',
    description: 'Offices, server rooms and equipment are locked, visitors are signed in, and access is removed when no longer needed.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['PR.AA-06'],
      soc2: ['CC6.4'],
      iso27001: ['A.7.1', 'A.7.2'],
      hipaa: ['164.310(a)(1)'],
    },
  },
  {
    code: 'INC-01',
    name: 'Incident response plan, practised',
    description: 'A written plan for spotting, handling and reporting incidents, with contacts and deadlines, practised at least yearly.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['RS.MA-01', 'RS.MA-02', 'RS.CO-02', 'RS.CO-03'],
      soc2: ['CC7.3', 'CC7.4', 'CC7.5'],
      iso27001: ['A.5.24', 'A.5.25', 'A.5.26', 'A.5.27'],
      gdpr: ['Art. 33', 'Art. 33(5)', 'Art. 34'],
      hipaa: ['164.308(a)(6)', '164.308(a)(6)(ii)'],
    },
  },
  {
    code: 'BCP-01',
    name: 'Business continuity and disaster recovery',
    description: 'Plans to keep critical services running and restore them within agreed times, tested at least once a year.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['RC.RP-01', 'RC.RP-03'],
      soc2: ['A1.2', 'A1.3', 'CC9.1'],
      iso27001: ['A.5.29', 'A.5.30', 'A.8.14'],
      hipaa: ['164.308(a)(7)', '164.308(a)(7)(ii)(B)', '164.308(a)(7)(ii)(C)', '164.308(a)(7)(ii)(D)'],
    },
  },
  {
    code: 'VEN-01',
    name: 'Supplier checks and contracts',
    description: 'Suppliers that handle your data are checked before signing, bound by security and data-protection terms, and reviewed yearly.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['GV.SC-01', 'GV.SC-05', 'GV.SC-06', 'GV.SC-07'],
      soc2: ['CC9.2'],
      iso27001: ['A.5.19', 'A.5.20', 'A.5.21', 'A.5.22'],
      gdpr: ['Art. 28'],
      hipaa: ['164.308(b)(1)', '164.308(b)(3)', '164.314(a)(1)'],
    },
  },
  {
    code: 'PRV-01',
    name: 'Record of processing activities',
    description: 'A data map of what personal data you hold, why, where it lives, who it is shared with and how long it is kept.',
    frequency: 'yearly',
    maps: {
      'nist-csf-2': ['ID.AM-07'],
      iso27001: ['A.5.34'],
      gdpr: ['Art. 30'],
    },
  },
  {
    code: 'PRV-02',
    name: 'Privacy notices and lawful basis',
    description: 'Each use of personal data has a lawful basis, and people are told clearly what happens to their data.',
    frequency: 'yearly',
    maps: {
      soc2: ['P1.1', 'P2.1'],
      iso27001: ['A.5.34'],
      gdpr: ['Art. 6', 'Art. 13', 'Art. 14'],
    },
  },
  {
    code: 'PRV-03',
    name: 'Handling people’s data requests',
    description: 'Requests to see, correct, delete or move personal data are logged and answered within the legal deadline.',
    frequency: 'half-yearly',
    maps: {
      soc2: ['P5.1', 'P5.2'],
      iso27001: ['A.5.34'],
      gdpr: ['Art. 15', 'Art. 16', 'Art. 17', 'Art. 20'],
    },
  },
  {
    code: 'PRV-04',
    name: 'Privacy impact assessments',
    description: 'New projects that use personal data in risky ways get a data protection impact assessment before they start.',
    frequency: 'yearly',
    maps: {
      iso27001: ['A.5.34'],
      gdpr: ['Art. 25', 'Art. 35'],
    },
  },
];

/**
 * Turns the library into controls for the given frameworks, keeping only requirement ids that exist there.
 * Returns plain objects ready for normalizeControl().
 */
export function starterControls(frameworks, now = Date.now()) {
  const known = new Map(frameworks.map((f) => [f.id, new Set(f.requirements.map((r) => r.id))]));
  return STARTER_CONTROLS.map((s) => {
    const maps = [];
    for (const [fid, ids] of Object.entries(s.maps)) {
      const have = known.get(fid);
      if (!have) continue;
      for (const id of ids) if (have.has(id)) maps.push(`${fid}:${id}`);
    }
    return {
      code: s.code,
      name: s.name,
      description: s.description,
      frequency: s.frequency,
      status: 'planned',
      maps,
      createdAt: now,
      updatedAt: now,
    };
  });
}
