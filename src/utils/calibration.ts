import { AnswerValue } from '../types/dojo';
import { getQuestionById } from '../data/papers';
import { markQuestion } from './marking';

export interface CalibrationCase {
  id: string;
  questionId: string;
  studentLevel: 'Weak' | 'Middle' | 'Strong';
  answer: AnswerValue;
  teacherMark: number;
  note: string;
}

// Stage 3: 50 realistic student answers across click, binary, explain & 8-mark questions
export const CALIBRATION_CASES: CalibrationCase[] = [
  // MCQ & exact click cases (1–15)
  { id: 'c01', questionId: 'A-Q1', studentLevel: 'Strong', answer: { kind: 'options', selected: ['b'] }, teacherMark: 1, note: 'Correct scanner' },
  { id: 'c02', questionId: 'A-Q1', studentLevel: 'Weak', answer: { kind: 'options', selected: ['a'] }, teacherMark: 0, note: 'Confused printer with scanner' },
  { id: 'c03', questionId: 'A-Q2', studentLevel: 'Strong', answer: { kind: 'options', selected: ['c'] }, teacherMark: 1, note: 'RAM volatile' },
  { id: 'c04', questionId: 'A-Q2', studentLevel: 'Weak', answer: { kind: 'options', selected: ['a'] }, teacherMark: 0, note: 'RAM/ROM mix-up' },
  { id: 'c05', questionId: 'A-Q3', studentLevel: 'Middle', answer: { kind: 'options', selected: ['b'] }, teacherMark: 1, note: 'Linux OS' },
  { id: 'c06', questionId: 'A-Q4', studentLevel: 'Middle', answer: { kind: 'options', selected: ['b'] }, teacherMark: 0, note: 'Picked LAN for Bluetooth' },
  { id: 'c07', questionId: 'A-Q5', studentLevel: 'Strong', answer: { kind: 'options', selected: ['a'] }, teacherMark: 1, note: 'CMA 1990' },
  { id: 'c08', questionId: 'A-Q6', studentLevel: 'Middle', answer: { kind: 'options', selected: ['a', 'b'] }, teacherMark: 1, note: 'Only clock speed right' },
  { id: 'c09', questionId: 'A-Q6', studentLevel: 'Strong', answer: { kind: 'options', selected: ['a', 'c'] }, teacherMark: 2, note: 'Both right' },
  { id: 'c10', questionId: 'A-Q7', studentLevel: 'Strong', answer: { kind: 'options', selected: ['a', 'c'] }, teacherMark: 2, note: 'Both phishing clues' },
  { id: 'c11', questionId: 'A-Q8', studentLevel: 'Middle', answer: { kind: 'options', selected: ['a', 'c', 'b'] }, teacherMark: 2, note: 'Missed backup' },
  { id: 'c12', questionId: 'A-Q9', studentLevel: 'Strong', answer: { kind: 'labels', mapping: { s1: 'Start / Stop', s2: 'Input / Output', s3: 'Decision (Yes/No)', s4: 'Process / Action' } }, teacherMark: 4, note: 'All flowchart labels right' },
  { id: 'c13', questionId: 'A-Q9', studentLevel: 'Weak', answer: { kind: 'labels', mapping: { s1: 'Start / Stop', s2: 'Process / Action', s3: 'Decision (Yes/No)', s4: 'Input / Output' } }, teacherMark: 2, note: 'Swapped rectangle & parallelogram' },
  { id: 'c14', questionId: 'A-Q11', studentLevel: 'Strong', answer: { kind: 'hotspots', selected: ['alu'] }, teacherMark: 2, note: 'Clicked ALU' },
  { id: 'c15', questionId: 'A-Q12', studentLevel: 'Weak', answer: { kind: 'hotspots', selected: ['title'] }, teacherMark: 0, note: 'Clicked heading instead of padlock' },

  // Binary & calculations (16–25)
  { id: 'c16', questionId: 'A-Q13', studentLevel: 'Strong', answer: { kind: 'text', text: '32+16+4+1 = 53 and 19 = 16+2+1 = 00010011' }, teacherMark: 4, note: 'Full working + exact' },
  { id: 'c17', questionId: 'A-Q13', studentLevel: 'Middle', answer: { kind: 'text', text: '53 and 00010011' }, teacherMark: 4, note: 'Right answers without extra text' },
  { id: 'c18', questionId: 'A-Q13', studentLevel: 'Weak', answer: { kind: 'text', text: '52 and 10011' }, teacherMark: 1, note: 'Off by 1 and missing leading zeros' },
  { id: 'c19', questionId: 'A-Q14', studentLevel: 'Strong', answer: { kind: 'text', text: '4x25=100 MB, 2x450=900 MB, total=1000 MB = 1 GB' }, teacherMark: 4, note: 'Exact total + GB' },
  { id: 'c20', questionId: 'A-Q14', studentLevel: 'Middle', answer: { kind: 'text', text: '100 + 900 = 1000 MB' }, teacherMark: 3, note: 'Forgot GB conversion' },
  { id: 'c21', questionId: 'B-Q13', studentLevel: 'Strong', answer: { kind: 'text', text: '64+16+8+2 = 90. 45 = 32+8+4+1 = 00101101' }, teacherMark: 4, note: 'Exact' },
  { id: 'c22', questionId: 'C-Q13', studentLevel: 'Strong', answer: { kind: 'text', text: '128+16+4+2 = 150. 74 = 64+8+2 = 01001010' }, teacherMark: 4, note: 'Exact' },
  { id: 'c23', questionId: 'C-Q14', studentLevel: 'Strong', answer: { kind: 'text', text: '1600 / 80 = 20 seconds. 8 bits in 1 byte.' }, teacherMark: 4, note: 'Exact' },
  { id: 'c24', questionId: 'D-Q13', studentLevel: 'Weak', answer: { kind: 'text', text: '100 and 11101' }, teacherMark: 0, note: 'Arithmetic slip and unpadded' },
  { id: 'c25', questionId: 'E-Q13', studentLevel: 'Strong', answer: { kind: 'text', text: '128+32+8+2 = 170 and 64+16+8+4+1 = 01011101' }, teacherMark: 4, note: 'Exact' },

  // Explain questions: strict Point + Linked Reason checks (26–42)
  { id: 'c26', questionId: 'A-Q15', studentLevel: 'Strong', answer: { kind: 'text', text: 'More RAM holds more open tabs at once so the laptop does not swap to the slow hard drive and lag.' }, teacherMark: 2, note: 'Point + linked reason' },
  { id: 'c27', questionId: 'A-Q15', studentLevel: 'Middle', answer: { kind: 'text', text: 'More RAM lets more apps stay open and stores more data running.' }, teacherMark: 1, note: 'Point only, no linked reason' },
  { id: 'c28', questionId: 'A-Q15', studentLevel: 'Weak', answer: { kind: 'text', text: 'RAM saves your coursework permanently.' }, teacherMark: 0, note: 'Wrong concept' },
  { id: 'c29', questionId: 'A-Q16', studentLevel: 'Strong', answer: { kind: 'text', text: 'Each PC has its own cable to the switch so others keep working if one fails. Also it is easy to add a new computer with no downtime.' }, teacherMark: 4, note: 'Two full pairs' },
  { id: 'c30', questionId: 'A-Q16', studentLevel: 'Middle', answer: { kind: 'text', text: 'Each PC has a separate cable and it is easy to expand.' }, teacherMark: 2, note: 'Two points, no linked reasons' },
  { id: 'c31', questionId: 'A-Q17', studentLevel: 'Strong', answer: { kind: 'text', text: 'Encryption scrambles customer data so hackers cannot read it. 2FA needs a second code which stops unauthorised logins.' }, teacherMark: 4, note: 'Two strong pairs' },
  { id: 'c32', questionId: 'A-Q17', studentLevel: 'Weak', answer: { kind: 'text', text: 'Be careful online and check emails.' }, teacherMark: 0, note: 'Too vague' },
  { id: 'c33', questionId: 'B-Q15', studentLevel: 'Strong', answer: { kind: 'text', text: 'An SSD has no moving parts so bumps on the train are less likely to damage Tasha photos.' }, teacherMark: 2, note: 'Linked to train' },
  { id: 'c34', questionId: 'B-Q15', studentLevel: 'Weak', answer: { kind: 'text', text: 'SSDs are newer.' }, teacherMark: 0, note: 'No technical feature' },
  { id: 'c35', questionId: 'B-Q16', studentLevel: 'Strong', answer: { kind: 'text', text: '4 cores process tasks in parallel so exports finish faster. Larger cache keeps frequently used instructions close so it waits less for RAM.' }, teacherMark: 4, note: 'Exact two pairs' },
  { id: 'c36', questionId: 'B-Q17', studentLevel: 'Middle', answer: { kind: 'text', text: 'Open-source is free so the club saves money.' }, teacherMark: 2, note: 'One complete pair only' },
  { id: 'c37', questionId: 'C-Q15', studentLevel: 'Strong', answer: { kind: 'text', text: 'An offline backup is disconnected so ransomware cannot encrypt it and records can still be restored.' }, teacherMark: 2, note: 'Clear recovery link' },
  { id: 'c38', questionId: 'C-Q16', studentLevel: 'Strong', answer: { kind: 'text', text: 'Fibre uses light for higher bandwidth so large files move quickly. It is immune to electrical interference so the link stays reliable.' }, teacherMark: 4, note: 'Both points & reasons' },
  { id: 'c39', questionId: 'D-Q15', studentLevel: 'Strong', answer: { kind: 'text', text: 'Updates install security patches to fix flaws so hackers cannot exploit them.' }, teacherMark: 2, note: 'Exact' },
  { id: 'c40', questionId: 'D-Q16', studentLevel: 'Strong', answer: { kind: 'text', text: 'Wipe hard drives so student data cannot be recovered under UK GDPR. Recycle under WEEE so toxic metals do not enter landfill.' }, teacherMark: 4, note: 'Both data & e-waste' },
  { id: 'c41', questionId: 'E-Q14', studentLevel: 'Middle', answer: { kind: 'text', text: 'Right of access, right to rectification, right to erasure.' }, teacherMark: 3, note: '3 of 4 GDPR rights' },
  { id: 'c42', questionId: 'E-Q15', studentLevel: 'Strong', answer: { kind: 'text', text: 'The program still runs with no error message so the wrong output goes unnoticed until carefully tested.' }, teacherMark: 2, note: 'Exact' },

  // 8-mark extended discussions (43–50)
  {
    id: 'c43',
    questionId: 'A-Q18',
    studentLevel: 'Weak',
    answer: { kind: 'text', text: 'Cloud is good because you can access homework from home.' },
    teacherMark: 1,
    note: 'Single brief point, one-sided',
  },
  {
    id: 'c44',
    questionId: 'A-Q18',
    studentLevel: 'Middle',
    answer: { kind: 'text', text: 'Kings Heath Arts College students can open artwork anywhere and get automatic backups. However, if the internet goes down they cannot open videos and monthly subscription costs add up.' },
    teacherMark: 5,
    note: 'Level 2: both sides, no conclusion',
  },
  {
    id: 'c45',
    questionId: 'A-Q18',
    studentLevel: 'Strong',
    answer: {
      kind: 'text',
      text: 'Moving to cloud storage helps Kings Heath Arts College because students can open artwork and videos from home or college on any device, so collaboration is easier. Automatic backups also protect grades and replace the old server hardware.\n\nHowever, there are drawbacks. Large video files upload slowly if bandwidth drops, and offline access fails without internet. Ongoing monthly subscription fees cost more over time, and storing student grades raises UK GDPR privacy risks if accounts are hacked.\n\nOverall, I recommend cloud storage with 2FA, encryption and fast fibre broadband so benefits outweigh the security risks.',
    },
    teacherMark: 8,
    note: 'Level 3 balanced + scenario + conclusion',
  },
  {
    id: 'c46',
    questionId: 'B-Q18',
    studentLevel: 'Strong',
    answer: {
      kind: 'text',
      text: 'BYOD saves Northfield Leisure Centre money because staff already own phones and tablets and know how to use them, reducing training time when checking swim registers.\n\nHowever, if a personal phone is lost or stolen, parent contacts and child records could leak, breaching UK GDPR. Personal devices may also carry malware or have weak passwords and mixed battery life.\n\nOverall, I recommend allowing BYOD only inside a secure encrypted app with 2FA, otherwise issue locked centre tablets.',
    },
    teacherMark: 7,
    note: 'Level 3 strong balance',
  },
  {
    id: 'c47',
    questionId: 'C-Q18',
    studentLevel: 'Middle',
    answer: {
      kind: 'text',
      text: 'Perry Barr Motors mechanics can walk around the forecourt with tablets and avoid tripping on cables. However, metal cars and brick walls weaken the signal outdoors and Wi-Fi could be hacked without passwords.',
    },
    teacherMark: 5,
    note: 'Level 2: both sides, brief',
  },
  {
    id: 'c48',
    questionId: 'D-Q18',
    studentLevel: 'Weak',
    answer: { kind: 'text', text: 'Open source is free so it saves money. Free software is always good.' },
    teacherMark: 2,
    note: 'Level 1 one-sided',
  },
  {
    id: 'c49',
    questionId: 'E-Q18',
    studentLevel: 'Strong',
    answer: {
      kind: 'text',
      text: 'Connected home sensors and automated scheduling let hospital patients recover at home while freeing beds and alerting nurses fast via local edge checks. This lowers waiting times and improves comfort.\n\nHowever, health records are highly sensitive under UK GDPR, so a hack or data breach causes serious harm. False alarms, internet drops or flat batteries could delay care, and some elderly patients may struggle with digital devices.\n\nOverall, I recommend rolling out sensors only with patient consent, strong encryption, offline fallback alerts and human nurse review.',
    },
    teacherMark: 8,
    note: 'Level 3 comprehensive',
  },
  {
    id: 'c50',
    questionId: 'E-Q18',
    studentLevel: 'Middle',
    answer: {
      kind: 'text',
      text: 'Patients can stay home which saves hospital beds and gives fast alerts. On the other hand, there are privacy GDPR risks and internet outages might stop sensors working.',
    },
    teacherMark: 5,
    note: 'Level 2 solid start',
  },
];

export function runCalibrationReport() {
  let exact = 0;
  let withinOne = 0;
  const rows = CALIBRATION_CASES.map((c) => {
    const q = getQuestionById(c.questionId)!;
    const sim = markQuestion(q, c.answer);
    const diff = Math.abs(sim.awarded - c.teacherMark);
    if (diff === 0) exact += 1;
    if (diff <= 1) withinOne += 1;
    return {
      ...c,
      simMark: sim.awarded,
      max: q.marks,
      diff,
      isEstimate: sim.isEstimate,
    };
  });
  return {
    total: CALIBRATION_CASES.length,
    exact,
    withinOne,
    rows,
  };
}
