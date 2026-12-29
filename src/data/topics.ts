import { TopicInfo, CommandWord } from '../types/dojo';

export const UNIT_META = {
  title: 'BTEC Level 1/2 First Award in ICT',
  unit: 'Unit 2: Technology Systems',
  issue: 'Issue 7',
  department: "Cadbury Sixth Form College · Young People's Academy · Digital Department",
  affiliation: 'Proud to be part of THE SANDWELL COLLEGES',
  slogan: 'SERVING THE CITY OF BIRMINGHAM',
  disclaimer:
    'College practice materials — not exam board products. Written by the Digital Department for learning and revision.',
  minutesPerMark: 1.2,
  defaultTeacherPin: '2026',
};

export const LEARNING_AIMS = {
  A: { id: 'A', title: 'Learning Aim A: How hardware, software and systems work together' },
  B: { id: 'B', title: 'Learning Aim B: Computer networks and data transfer' },
  C: { id: 'C', title: 'Learning Aim C: Security, legislation, data and safe working' },
} as const;

export const TOPICS: TopicInfo[] = [
  {
    id: 'hardware',
    learningAim: 'A',
    title: 'Hardware Components & Devices',
    shortTitle: 'Hardware',
    keyFacts: [
      'A technology system combines hardware (physical parts), software (programs) and data.',
      'Input devices put data in (keyboard, microphone, barcode scanner). Output devices show results (monitor, printer, speakers).',
      'RAM is fast, temporary (volatile) memory used by open apps. When power goes off, RAM is wiped.',
      'ROM is permanent (non-volatile) memory that stores the startup instructions (BIOS/UEFI).',
      'Secondary storage (SSD, HDD, USB flash) keeps files long-term when power is off.',
    ],
    commonMistake: 'Many learners confuse RAM with storage. Saying "RAM saves your work permanently" scores 0 marks.',
    workedTwoMark: {
      question: 'Explain why a college laptop benefits from using an SSD instead of a hard disk drive (HDD). (2 marks)',
      point: 'An SSD has no moving parts and uses flash memory to read data faster.',
      reason: 'This means the laptop starts up quickly and is less likely to break if dropped in a bag.',
      full: 'An SSD has no moving parts and reads data faster (1 mark), so the laptop boots quickly and resists shock if carried around college (1 mark).',
    },
  },
  {
    id: 'cpu',
    learningAim: 'A',
    title: 'Inside the CPU & Performance',
    shortTitle: 'CPU',
    keyFacts: [
      'The CPU fetches, decodes and executes instructions in a continuous cycle.',
      'The Control Unit (CU) directs data flow and manages the timing of instructions.',
      'The ALU (Arithmetic Logic Unit) does maths (+, -) and logic checks (>, <, =).',
      'Registers are tiny, super-fast memory spaces inside the CPU holding the current instruction or result.',
      'Clock speed (GHz), number of cores and cache size all affect how quickly a CPU works.',
    ],
    commonMistake: 'Naming two CPU parts without explaining what the chosen part does loses the second mark.',
    workedTwoMark: {
      question: 'Explain one reason why increasing cache memory helps a CPU work faster. (2 marks)',
      point: 'Cache stores frequently used instructions right inside the CPU.',
      reason: 'Therefore the CPU does not have to wait as long to fetch them from slower RAM.',
      full: 'Cache keeps commonly used instructions close to the CPU (1 mark), so the CPU spends less time waiting for data from slower main RAM (1 mark).',
    },
  },
  {
    id: 'software',
    learningAim: 'A',
    title: 'Operating Systems, Apps & Utilities',
    shortTitle: 'Software',
    keyFacts: [
      'System software runs the computer: operating systems (Windows, macOS, Linux, Android, iOS) and utility software.',
      'An operating system manages memory, hardware drivers, files, user accounts and the interface.',
      'Utility software maintains the system: antivirus, firewall, backup tools, compression and disk cleanup.',
      'Application software helps the user do a task (word processor, spreadsheet, browser, CAD).',
      'Open-source software shares its source code for free editing. Proprietary software keeps its code locked.',
    ],
    commonMistake: 'Calling Microsoft Word or Google Chrome "an operating system" is a very common error.',
    workedTwoMark: {
      question: 'Explain why a college uses file compression software before emailing a large folder. (2 marks)',
      point: 'Compression shrinks the total file size by removing redundant data.',
      reason: 'This allows the folder to upload faster and stay under the email attachment limit.',
      full: 'Compression reduces the size of the files (1 mark), which means the email sends faster and fits within attachment limits (1 mark).',
    },
  },
  {
    id: 'programming',
    learningAim: 'A',
    title: 'Flowcharts, Code & Testing',
    shortTitle: 'Flowcharts & Code',
    keyFacts: [
      'Flowchart shapes: Oval = Start/Stop, Rectangle = Process, Diamond = Decision (Yes/No), Parallelogram = Input/Output.',
      'A variable stores a value that can change while a program runs (for example: score = 0).',
      'Selection uses IF / ELSE to pick a path. Iteration uses loops (FOR / WHILE) to repeat steps.',
      'Testing checks normal data, boundary data (at the edge) and invalid/erroneous data.',
      'A syntax error breaks the language rules (missing bracket). A logic error runs but gives the wrong answer.',
    ],
    commonMistake: 'Using a rectangle instead of a diamond for an IF / Yes-No question in a flowchart.',
    workedTwoMark: {
      question: 'Explain why developers test a login box with boundary and invalid data. (2 marks)',
      point: 'Invalid data checks how the program handles wrong inputs such as letters in an age box.',
      reason: 'This prevents crashes and gives the user a clear error message instead.',
      full: 'Testing invalid data checks how the program handles unexpected inputs (1 mark), so the app shows a helpful message rather than crashing (1 mark).',
    },
  },
  {
    id: 'networks',
    learningAim: 'B',
    title: 'Networks, Topologies & Hardware',
    shortTitle: 'Networks',
    keyFacts: [
      'A LAN (Local Area Network) covers one site like a college building. A WAN connects LANs across cities or countries (the internet is the largest WAN).',
      'A PAN (Personal Area Network) connects devices close to one person, such as Bluetooth headphones to a phone.',
      'Star topology connects every device to a central switch. If one cable breaks, the rest stay online.',
      'A switch sends data only to the right device inside a LAN. A router connects a LAN to the internet (WAN).',
      'Fibre optic cables use pulses of light for very fast speeds over long distances without electrical interference.',
    ],
    commonMistake: 'Mixing up a switch and a router, or saying a wireless access point replaces an ISP.',
    workedTwoMark: {
      question: 'Explain one advantage of a star topology for a Sixth Form computer room. (2 marks)',
      point: 'Each computer has its own separate cable back to the central switch.',
      reason: 'So if one cable is unplugged or damaged, all other computers keep working.',
      full: 'Each PC connects on its own cable to the switch (1 mark), so a single broken cable does not stop the rest of the room from working (1 mark).',
    },
  },
  {
    id: 'data-transfer',
    learningAim: 'B',
    title: 'Binary, Units & Data Transfer',
    shortTitle: 'Binary & Data',
    keyFacts: [
      'Computers store everything in binary: 1s and 0s (bits).',
      '8 bits = 1 byte. 1 kilobyte (KB) ≈ 1,000 bytes (SI decimal used in BTEC exams; check question wording!).',
      '8-bit binary column weights: 128, 64, 32, 16, 8, 4, 2, 1.',
      'Example: 00101010 = 32 + 8 + 2 = 42.',
      'Modern mobile networks use 4G and 5G. Wi-Fi 6 (802.11ax) improves wireless speed in busy buildings.',
      'Bandwidth is how much data can pass in a second (Mbps/Gbps). Latency is the delay before data starts arriving.',
    ],
    commonMistake: 'Forgetting to add the exact column weights (128, 64, 32, 16, 8, 4, 2, 1) and writing 0 as 1.',
    workedTwoMark: {
      question: 'Explain why a 5G connection helps a media student upload video away from college. (2 marks)',
      point: '5G provides much higher bandwidth and lower latency than older 4G links.',
      reason: 'This means large video files finish uploading far faster with less buffering.',
      full: '5G offers higher bandwidth than older mobile networks (1 mark), so large video files upload much faster when away from Wi-Fi (1 mark).',
    },
  },
  {
    id: 'security',
    learningAim: 'C',
    title: 'Cyber Security, Threats & Protection',
    shortTitle: 'Security',
    keyFacts: [
      'Phishing uses fake emails or messages to trick people into giving away passwords or bank details.',
      'Malware includes viruses (attach to files), ransomware (locks files for money) and spyware (records keys).',
      'Strong defences: two-factor authentication (2FA), strong unique passwords, firewalls, antivirus and regular backups.',
      'Encryption scrambles data so an attacker who steals it cannot read it without the secret key.',
      'Physical security locks devices down: cable locks, keycard doors, CCTV and server room locks.',
    ],
    commonMistake: 'Writing "use a good password" without saying what makes it strong (length, mixed characters, unique) and why.',
    workedTwoMark: {
      question: 'Explain why colleges turn on two-factor authentication (2FA) for student email accounts. (2 marks)',
      point: '2FA asks for a second check, such as a phone code, as well as the password.',
      reason: 'Even if a hacker steals a password, they still cannot open the account without that second code.',
      full: '2FA needs a password plus a second code on the student’s phone (1 mark), so a stolen password alone will not let a hacker sign in (1 mark).',
    },
  },
  {
    id: 'law-ethics',
    learningAim: 'C',
    title: 'Law, Cloud & Safe Working',
    shortTitle: 'Law & Safety',
    keyFacts: [
      'UK GDPR and the Data Protection Act 2018 protect personal data: keep it accurate, safe, lawful and only as long as needed.',
      'Computer Misuse Act 1990 makes hacking, unauthorised access and spreading malware illegal.',
      'Copyright, Designs and Patents Act 1988 stops people copying software, music or images without permission.',
      'WEEE regulations promote safe recycling of old electronics so toxic metals do not harm landfill.',
      'Ergonomics reduces strain: adjustable chair, screen at eye level, wrists straight and regular screen breaks.',
    ],
    commonMistake: 'Writing "Data Protection Act 1998" instead of the current "UK GDPR and Data Protection Act 2018".',
    workedTwoMark: {
      question: 'Explain one way the college must protect student data under UK GDPR and the Data Protection Act 2018. (2 marks)',
      point: 'Student records must be stored securely using encryption and password controls.',
      reason: 'This stops unauthorised people from reading or leaking private information.',
      full: 'The college must keep personal data secure with access controls and encryption (1 mark), so unauthorised people cannot read or steal student records (1 mark).',
    },
  },
];

export const COMMAND_WORDS: {
  word: CommandWord;
  typicalMarks: string;
  whatYouMustDo: string;
  example: string;
}[] = [
  {
    word: 'Identify',
    typicalMarks: '1–2',
    whatYouMustDo: 'Pick or name the right fact, item or part. No long sentence needed.',
    example: 'Identify the input device → Barcode scanner.',
  },
  {
    word: 'State',
    typicalMarks: '1–2',
    whatYouMustDo: 'Write a short, clear fact. Match the number of facts to the marks.',
    example: 'State one type of volatile memory → RAM.',
  },
  {
    word: 'Give',
    typicalMarks: '1–3',
    whatYouMustDo: 'Provide short, distinct points. Do not repeat the same point in new words.',
    example: 'Give two output devices → Monitor, Speaker.',
  },
  {
    word: 'Calculate',
    typicalMarks: '2–4',
    whatYouMustDo: 'Show your working clearly and include the right unit (bytes, MB, seconds).',
    example: '4 × 250 MB = 1,000 MB (1 GB).',
  },
  {
    word: 'Convert',
    typicalMarks: '2–4',
    whatYouMustDo: 'Write out the 128 64 32 16 8 4 2 1 table so you never miss a bit.',
    example: '00001101 = 8 + 4 + 1 = 13.',
  },
  {
    word: 'Describe',
    typicalMarks: '2–4',
    whatYouMustDo: 'Say what it is and give a key detail about how it works or looks.',
    example: 'Phishing is a fake email pretending to be a trusted bank to steal login details.',
  },
  {
    word: 'Explain',
    typicalMarks: '2 or 4',
    whatYouMustDo: 'For each pair of marks: give 1 clear POINT + 1 LINKED REASON using "because", "so" or "which means". Two separate points with no reason only score 1 mark!',
    example: 'Point: Use an SSD (1). Reason: because it has no moving parts, so files load faster (1).',
  },
  {
    word: 'Discuss',
    typicalMarks: '8',
    whatYouMustDo: 'Plan BOTH sides (advantages AND disadvantages), link every point to the scenario, explain why it matters, and end with a short justified conclusion.',
    example: 'Q18: Cloud storage for a college arts studio — benefits, risks, and recommendation.',
  },
];

export const STAGE1_AUDIT_SUMMARY = {
  filesReceived: 'No retired exam PDFs, mark schemes, or examiner report files were attached to this request.',
  actionTaken:
    'In line with Stage 1, all five 50-mark papers (Papers A–E) are original college-authored practice assessments built directly for BTEC Level 1/2 ICT Unit 2: Technology Systems (Issue 7). No exam board wording, artwork, or branding is copied.',
  duplicatesAndLocked: 'None detected (no external archives provided).',
  modernisationNotes: [
    'Data protection law updated from legacy DPA 1998 to UK GDPR and the Data Protection Act 2018.',
    'Mobile networking updated from legacy 2G/3G references to 4G and 5G, plus Wi-Fi 6 (802.11ax).',
    'Storage and connectivity updated to cover NVMe SSDs, USB-C, cloud backups, and ransomware.',
    'Environmental sustainability covers WEEE recycling and energy-efficient hardware.',
  ],
  paperPlan: [
    'Paper A (50 marks, 18 Qs): Core Unit 2 coverage — full support (hint, word bank, sentence starter, Point/Reason boxes).',
    'Paper B (50 marks, 18 Qs): Core Unit 2 coverage — full support (new scenarios & answers).',
    'Paper C (50 marks, 18 Qs): Balanced Unit 2 coverage — medium support (hint, sentence starter, Point/Reason boxes).',
    'Paper D (50 marks, 18 Qs): Balanced Unit 2 coverage — medium support (new scenarios & answers).',
    'Paper E (50 marks, 18 Qs): Extra paper targeting rarer topics (UK GDPR 2018, 5G/Wi-Fi 6, WEEE, testing, logic errors, edge/cloud) — light support (hint + blank lines only).',
  ],
};

export function getTopicById(id: string): TopicInfo {
  return TOPICS.find((t) => t.id === id) ?? TOPICS[0];
}

export function getGradeFromBoundaries(
  score: number,
  max: number,
  boundaries?: { D2: number; M2: number; P2: number; L1: number }
): string {
  if (max === 0) return 'U';
  const b = boundaries ?? {
    D2: Math.round(max * 0.76),
    M2: Math.round(max * 0.62),
    P2: Math.round(max * 0.48),
    L1: Math.round(max * 0.34),
  };
  if (score >= b.D2) return 'Level 2 Distinction (D2)';
  if (score >= b.M2) return 'Level 2 Merit (M2)';
  if (score >= b.P2) return 'Level 2 Pass (P2)';
  if (score >= b.L1) return 'Level 1 Pass (L1)';
  return 'Unclassified (U)';
}

export function getShortGrade(grade: string): string {
  if (grade.includes('D2')) return 'D2';
  if (grade.includes('M2')) return 'M2';
  if (grade.includes('P2')) return 'P2';
  if (grade.includes('L1')) return 'L1';
  return 'U';
}
