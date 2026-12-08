// Exact 54 canonical skills from skill-list_9f78f182.csv
export const APPROVED_TAXONOMY: readonly string[] = [
  'AWS',
  'Accounting',
  'Blockchain',
  'C++',
  'CSS',
  'Canva',
  'Content Writing',
  'Copy Editing',
  'Copywriting',
  'Customer Support',
  'Data Cleaning',
  'Design Systems',
  'Docker',
  'Email Marketing',
  'Figma',
  'Financial Modelling',
  'GST',
  'Git',
  'Google Analytics',
  'HR Operations',
  'HTML',
  'Interviewing',
  'Java',
  'JavaScript',
  'Jira',
  'Kubernetes',
  'Looker',
  'Machine Learning',
  'Microsoft Excel',
  'Node.js',
  'Pandas',
  'PostgreSQL',
  'Power BI',
  'Prototyping',
  'PyTorch',
  'Python',
  'R',
  'REST APIs',
  'React',
  'Recruiting',
  'Research',
  'SAP',
  'SEO',
  'SQL',
  'Social Media Marketing',
  'Statistics',
  'Tableau',
  'Tally',
  'TypeScript',
  'User Research',
  'Wireframing',
  'WordPress',
  'Written English',
  'Zendesk',
] as const;

export const APPROVED_TAXONOMY_SET = new Set<string>(APPROVED_TAXONOMY);

// Strictly approved unconditional alias normalizations (Rule 4)
export const APPROVED_ALIAS_MAP: Record<string, { canonical: string; rationale: string }> = {
  Node: {
    canonical: 'Node.js',
    rationale: 'Approved alias normalization (Rule 4): "Node" -> "Node.js".',
  },
  Postgres: {
    canonical: 'PostgreSQL',
    rationale: 'Approved alias normalization (Rule 4): "Postgres" -> "PostgreSQL".',
  },
  Excel: {
    canonical: 'Microsoft Excel',
    rationale: 'Approved alias normalization (Rule 4): "Excel" -> "Microsoft Excel".',
  },
  JS: {
    canonical: 'JavaScript',
    rationale: 'Approved alias normalization (Rule 4): "JS" -> "JavaScript".',
  },
  ML: {
    canonical: 'Machine Learning',
    rationale: 'Approved alias normalization (Rule 4): "ML" -> "Machine Learning".',
  },
  'Financial Modeling': {
    canonical: 'Financial Modelling',
    rationale:
      'Approved spelling normalization (Rule 4): "Financial Modeling" -> "Financial Modelling".',
  },
};

// Generic soft-skill phrases excluded unless present in taxonomy (Rule 5)
export const GENERIC_SOFT_SKILLS = new Set<string>([
  'Communication',
  'Leadership',
  'Problem Solving',
  'Teamwork',
  'Time Management',
]);
