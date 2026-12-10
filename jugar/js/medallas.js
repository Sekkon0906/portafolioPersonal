/* Medallas = cursos y certificaciones (fuente: assets/cv/Certificaciones_Juan_Felipe_Medina.pdf).
   Rareza:
     epic   programa largo o avanzado
     rare   curso técnico intermedio con verificación
     common introductorio
     legend (ninguna todavía: se muestra una ranura bloqueada) */
const CLAUDE = 'Anthropic · Claude Academy';
const GCLOUD = 'Google Cloud Skills Boost';
const GC_URL = 'https://www.skills.google/public_profiles/ca1e6001-8392-4f69-8495-a233333f2fcd';
const NOV26 = { es: 'Nov. 2026', en: 'Nov. 2026' };
const ABR25 = { es: 'Abr. 2025', en: 'Apr. 2025' };

export const MEDALLAS = [
  { t: 'AWS Academy Graduate — Cloud Developing', by: 'Amazon Web Services', coin: 'AWS', r: 'epic', d: NOV26, h: '40 h', url: 'https://www.credly.com/go/V1s0sIQN' },
  { t: 'Building with the Claude API', by: CLAUDE, coin: 'CL', r: 'epic', d: NOV26, h: '8 h', url: 'https://academy.claude.com/verify/f8f9b1deccb86253ac9f57df46d0735f' },
  { t: 'Model Context Protocol: Advanced Topics', by: CLAUDE, coin: 'MCP', r: 'epic', d: NOV26, url: 'https://academy.claude.com/verify/a98f31cc28b581188c8cb5a0ccb30d9e' },

  { t: 'AWS Academy Graduate — Cloud Foundations', by: 'Amazon Web Services', coin: 'AWS', r: 'rare', d: ABR25, h: '20 h', url: 'https://www.credly.com/go/rGBo51yY' },
  { t: 'Introduction to Model Context Protocol', by: CLAUDE, coin: 'MCP', r: 'rare', d: NOV26, url: 'https://academy.claude.com/verify/6a6990dc50accb7c91458c38f4f09d63' },
  { t: 'Claude Code in Action', by: CLAUDE, coin: 'CC', r: 'rare', d: NOV26, url: 'https://academy.claude.com/verify/c9b96be3deedab5885548ce622d01786' },
  { t: 'Claude Platform 101', by: CLAUDE, coin: 'CL', r: 'rare', d: NOV26, url: 'https://academy.claude.com/verify/4c1224ca6fb748c825763951d0f6126c' },

  { t: 'Claude Code 101', by: CLAUDE, coin: 'CC', r: 'common', d: NOV26 },
  { t: 'AI Fluency for Builders', by: CLAUDE, coin: 'AI', r: 'common', d: NOV26 },
  { t: 'Introduction to Claude Cowork', by: CLAUDE, coin: 'CL', r: 'common', d: NOV26 },
  { t: 'Claude 101', by: CLAUDE, coin: 'CL', r: 'common', d: NOV26 },
  { t: 'AWS Cloud Practitioner Essentials', by: 'AWS Skill Builder', coin: 'AWS', r: 'common', d: NOV26 },
  { t: 'Digital Transformation with Google Cloud', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Exploring Data Transformation with Google Cloud', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Innovating with Google Cloud Artificial Intelligence', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Infrastructure and Application Modernization with Google Cloud', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Trust and Security with Google Cloud', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Scaling with Google Cloud Operations', by: GCLOUD, coin: 'GC', r: 'common', d: ABR25, url: GC_URL },
  { t: 'Introduction to Scrum Master Training', by: 'Coursera · LearnQuest', coin: 'SM', r: 'common', d: { es: 'Ago. 2025', en: 'Aug. 2025' }, h: '6 h', url: 'https://coursera.org/verify/EB0KJ675QA3E' },
  { t: 'EF SET — English B1 (44/100)', by: 'EF Standard English Test', coin: 'EF', r: 'common', d: null, url: 'https://cert.efset.org/en/e2ecUq' },
];
