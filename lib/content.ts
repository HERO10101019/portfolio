/**
 * All portfolio content lives here so it can be edited without touching
 * the 3D scene or layout components.
 */

export const profile = {
  name: 'Youssef Ferria',
  role: 'Full-Stack Web Developer',
  tagline: 'Exploring the intersection of code, creativity, and technology.',
  title: 'Computer Science Graduate | Full-Stack Web Developer',
  bio: 'A passionate developer interested in building modern web applications, exploring software engineering, and understanding how technology works beneath the surface.',
  degree: { name: 'Computer Science Licence Degree', year: '2026' },
  focus: [
    'Software Development',
    'Full-Stack Web Development',
    'Problem Solving',
    'Modern Web Technologies',
    'Continuous Learning',
  ],
  telemetry: [
    { key: 'LOCATION', value: 'EARTH' },
    { key: 'SPECIALIZATION', value: 'SOFTWARE ENGINEERING' },
    { key: 'MISSION', value: 'BUILDING DIGITAL EXPERIENCES' },
  ],
}

export type SkillGroup = { code: string; name: string; items: string[] }

export const skillGroups: SkillGroup[] = [
  {
    code: 'FE',
    name: 'Frontend',
    items: ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React.js', 'Next.js', 'Angular', 'Tailwind CSS'],
  },
  {
    code: 'BE',
    name: 'Backend',
    items: ['PHP', 'Laravel', 'Node.js', 'Express.js', 'Python', 'REST APIs'],
  },
  { code: 'DB', name: 'Databases', items: ['MySQL', 'PostgreSQL', 'MongoDB'] },
  {
    code: 'DT',
    name: 'Development Tools',
    items: ['Git', 'GitHub', 'VS Code', 'Linux', 'Docker'],
  },
  {
    code: 'CS',
    name: 'Computer Science',
    items: ['C++', 'Java', 'Python', 'Object-Oriented Programming', 'Data Structures', 'Algorithms'],
  },
  {
    code: 'NS',
    name: 'Networking & Systems',
    items: ['TCP/IP', 'DNS', 'HTTP/HTTPS', 'Linux Networking', 'Network Troubleshooting'],
  },
]

export type Focus = {
  name: string
  description: string
  tags: string[]
}

/** What's next — editable. (Swap in real projects later; see projects-section.tsx.) */
export const projects: Focus[] = [
  {
    name: 'Cybersecurity Foundations',
    description:
      'Building deep fundamentals rather than memorising tools: networking, system security and cryptography, learned from first principles.',
    tags: ['Networking', 'System Security', 'Cryptography'],
  },
  {
    name: 'Ethical Hacking & Defence',
    description:
      'Understanding how systems break so they can be defended: ethical hacking, defensive security and malware analysis.',
    tags: ['Ethical Hacking', 'Defensive Security', 'Malware Analysis'],
  },
  {
    name: 'Full-Stack Craft',
    description:
      'Turning the stack into real products: modern web applications with clean interfaces, solid APIs and careful databases.',
    tags: ['React', 'Next.js', 'Node.js', 'Laravel'],
  },
]

export type ContactLink = { label: string; value: string; href: string | null }

/** Contact details. Each row is a clickable link (mailto:, https:// or wa.me). */
export const contactLinks: ContactLink[] = [
  { label: 'Email', value: 'youssefferria1@gmail.com', href: 'mailto:youssefferria1@gmail.com' },
  { label: 'GitHub', value: 'github.com/HERO10101019', href: 'https://github.com/HERO10101019' },
  { label: 'Instagram', value: 'instagram.com/emperor_7y/', href: 'https://instagram.com/emperor_7y/' },
  { label: 'WhatsApp', value: '+213555765690', href: 'https://wa.me/213555765690' },
]
