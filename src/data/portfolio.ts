import carrotStandings from '../assets/carrot-standings.png';
import helixScreenshot from '../assets/helix.png';
import messPortalPlaceholder from '../assets/mess-portal.png';
import type { ImageMetadata } from 'astro';

export interface FeaturedProject {
  title: string;
  description: string;
  tags: string[];
  github: string;
  website?: string;
  image: ImageMetadata;
  imageAlt: string;
}

export interface OtherProject {
  title: string;
  description: string;
  tags: string[];
  github: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface Achievement {
  label: string;
  detail?: string;
  url?: string;
}

export const PROFILE = {
  name: 'Akshay Kumar',
  tagline: 'Backend and systems developer · B.Tech CSB, IIIT Lucknow, 2027',
  about:
    'I build backend systems and developer tools. I enjoy problems around caching, concurrency and data, and I practise competitive programming.',
  github: 'https://github.com/algoAkshay',
  linkedin: 'https://www.linkedin.com/in/akshay-k-65429b282',
  email: 'algoakshay07@gmail.com',
  resumePath: '/resume.pdf',
} as const;

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    title: 'Carrot on Cloud',
    description:
      'Codeforces rating predictions, computed on a server and shared with everyone.',
    tags: ['Node.js', 'Express', 'Redis', 'MySQL', 'Chrome Extension'],
    github: 'https://github.com/algoAkshay/Carrot-on-Cloud',
    website: 'https://carrot-on-cloud.algoakshay.workers.dev/',
    image: carrotStandings,
    imageAlt: 'Carrot on Cloud standings and rating prediction view',
  },
  {
    title: 'Helix',
    description: 'A local-first shared memory for AI coding agents.',
    tags: ['Python', 'SQLite', 'MCP'],
    github: 'https://github.com/algoAkshay/helix',
    website: 'https://helix-site.algoakshay.workers.dev/',
    image: helixScreenshot,
    imageAlt: 'Helix website showing local-first shared memory for AI coding agents',
  },
  {
    title: 'IIITL Mess Portal',
    description: 'Meal coupons, payments and QR check-ins for a college mess.',
    tags: ['React', 'Node.js', 'MongoDB', 'Razorpay'],
    github: 'https://github.com/algoAkshay/IIITL-Mess-Portal',
    image: messPortalPlaceholder,
    imageAlt: 'IIITL Mess Portal meal coupon and QR check-in interface preview',
  },
];

export const OTHER_PROJECTS: OtherProject[] = [
  {
    title: 'RecallForge',
    description:
      'A research assistant that answers from stored memory or live web search, with citations.',
    tags: ['Python', 'Streamlit', 'Gemini', 'FAISS', 'SQLite'],
    github: 'https://github.com/algoAkshay/RecallForge',
  },
  {
    title: 'BhashaSetu',
    description: 'A Hindi voice and text assistant for finding government schemes.',
    tags: ['Python', 'FastAPI', 'Gemini', 'PostgreSQL', 'Redis'],
    github: 'https://github.com/algoAkshay/BhashaSetu',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: 'Languages',
    items: ['Python', 'JavaScript', 'C++', 'SQL'],
  },
  {
    category: 'Frontend & Backend',
    items: ['React', 'Node.js', 'Express.js', 'REST APIs'],
  },
  {
    category: 'Data',
    items: ['MySQL', 'MongoDB', 'SQLite', 'Redis'],
  },
  {
    category: 'AI',
    items: ['Gemini API', 'embeddings', 'MCP'],
  },
  {
    category: 'Cloud & Tools',
    items: ['AWS EC2', 'Docker', 'Caddy', 'Git'],
  },
];

export const ACHIEVEMENTS: Achievement[] = [
  {
    label: 'LeetCode Knight 1872',
    url: 'https://leetcode.com/u/RecursiveSoul_07/',
  },
  {
    label: 'Codeforces Specialist 1518',
    url: 'https://codeforces.com/profile/camavinga',
  },
  {
    label: 'CodeChef 4-star 1831',
    url: 'https://www.codechef.com/users/akshay_071825',
  },
  {
    label: '1400+ problems solved',
  },
  {
    label: 'Amazon ML Summer School 2025',
    detail: 'top 3,000 nationally',
  },
];

export const EDUCATION = {
  institution: 'IIIT Lucknow',
  degree: 'B.Tech in Computer Science and Business',
  cgpa: 'CGPA 8.06/10',
  period: 'Aug 2023 - Jun 2027 (expected)',
} as const;
