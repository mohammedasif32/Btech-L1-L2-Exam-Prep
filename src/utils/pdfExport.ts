import { jsPDF } from 'jspdf';
import { Paper } from '../types/dojo';
import { ALL_PAPERS } from '../data/papers';
import { COMMAND_WORDS, TOPICS, UNIT_META } from '../data/topics';

function drawBrandBanner(doc: jsPDF, y = 0, height = 38) {
  // Smooth vertical approximation of Cadbury gradient #40A5D3 -> #4DA994 -> #56AA4A
  const steps = 38;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    let r: number, g: number, b: number;
    if (t < 0.5) {
      const k = t * 2;
      r = Math.round(64 + (77 - 64) * k);
      g = Math.round(165 + (169 - 165) * k);
      b = Math.round(211 + (148 - 211) * k);
    } else {
      const k = (t - 0.5) * 2;
      r = Math.round(77 + (86 - 77) * k);
      g = Math.round(169 + (170 - 169) * k);
      b = Math.round(148 + (74 - 148) * k);
    }
    doc.setFillColor(r, g, b);
    doc.rect(0, y + (i * height) / steps, 210, height / steps + 0.5, 'F');
  }
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y + 6, 98, 12, 2.5, 2.5, 'S');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('cadbury sixth form college', 18, y + 14);
  doc.setFontSize(7.5);
  doc.text('SERVING THE CITY OF BIRMINGHAM', 14, y + 23);
  doc.setFontSize(8.5);
  doc.text("Young People's Academy  |  Digital Department", 14, y + 29);
  doc.setFontSize(8);
  doc.text('Proud to be part of THE SANDWELL COLLEGES', 14, y + 34);
}

function addFooter(doc: jsPDF, pageNum: number, label: string) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(95, 108, 118);
  doc.text(
    `${label}  ·  College practice materials — not exam board products.`,
    14,
    290
  );
  doc.text(`Page ${pageNum}`, 196, 290, { align: 'right' });
}

function writeWrapped(doc: jsPDF, text: string, x: number, y: number, maxW: number, lineH = 5.5): number {
  const lines = doc.splitTextToSize(text, maxW) as string[];
  doc.text(lines, x, y);
  return y + lines.length * lineH;
}

export function downloadStudentPaperPDF(paper: Paper) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let pageNum = 1;

  // COVER PAGE
  drawBrandBanner(doc, 0, 52);
  doc.setTextColor(24, 32, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(`${UNIT_META.unit}`, 14, 72);
  doc.setFontSize(16);
  doc.setTextColor(40, 110, 130);
  doc.text(`${paper.title}`, 14, 82);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(60, 72, 82);
  doc.text(`${UNIT_META.title} (${UNIT_META.issue})`, 14, 92);
  doc.text(`Support level: ${paper.supportDescription}`, 14, 99, { maxWidth: 180 });

  // Student info box
  doc.setDrawColor(160, 175, 185);
  doc.setLineWidth(0.4);
  doc.rect(14, 114, 182, 56);
  doc.setFontSize(11.5);
  doc.setTextColor(24, 32, 38);
  const fields = [
    'Name: ____________________________________________________________',
    'Class: ___________________________    Date: ________________________',
    `Target Grade: ____________    Time allowed: ${paper.durationMinutes} min    Total marks: ${paper.totalMarks}`,
  ];
  fields.forEach((f, idx) => doc.text(f, 20, 129 + idx * 14));

  // Instructions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Instructions for learners', 14, 186);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const instructions = [
    '• Answer every question in the space given.',
    '• For tick questions, check carefully whether you need ONE, TWO or THREE ticks.',
    '• For "Explain" questions, give a POINT and a LINKED REASON ("because / so").',
    '• Use the hint on each question if you get stuck.',
    '• Aim for about 1.2 minutes per mark (around 10 minutes for Question 18).',
  ];
  let iy = 195;
  instructions.forEach((line) => {
    iy = writeWrapped(doc, line, 14, iy, 182, 7);
  });

  doc.setFontSize(10);
  doc.setTextColor(95, 108, 118);
  doc.text(UNIT_META.disclaimer, 14, 260, { maxWidth: 182 });
  doc.text('No answers are printed inside this student paper.', 14, 270);
  addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);

  // PAGE 2: LEARN IT FIRST + HOW TO EARN THE MARKS
  doc.addPage();
  pageNum += 1;
  doc.setTextColor(24, 32, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Learn it first — Key ideas for this paper', 14, 18);
  let y = 26;
  const usedTopicIds = Array.from(new Set(paper.questions.map((q) => q.topicId)));
  doc.setFontSize(10.5);
  for (const tid of usedTopicIds.slice(0, 6)) {
    const topic = TOPICS.find((t) => t.id === tid);
    if (!topic) continue;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(24, 32, 38);
    doc.text(`${topic.shortTitle} (Aim ${topic.learningAim})`, 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 62, 72);
    y = writeWrapped(doc, `• ${topic.keyFacts[0]}`, 16, y, 178, 5);
    y = writeWrapped(doc, `• Watch out: ${topic.commonMistake}`, 16, y, 178, 5);
    y += 3;
  }

  // How to earn the marks
  y += 4;
  doc.setDrawColor(200, 210, 220);
  doc.line(14, y, 196, y);
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(24, 32, 38);
  doc.text('How to earn the marks', 14, y);
  y += 7;
  doc.setFontSize(10.5);
  for (const cw of COMMAND_WORDS.filter((c) => ['Identify', 'State', 'Explain', 'Discuss'].includes(c.word))) {
    doc.setFont('helvetica', 'bold');
    doc.text(`${cw.word} (${cw.typicalMarks} marks): `, 14, y);
    doc.setFont('helvetica', 'normal');
    y = writeWrapped(doc, cw.whatYouMustDo, 56, y, 140, 5);
    y += 1.5;
  }
  y += 4;
  doc.setFillColor(240, 248, 252);
  doc.rect(14, y, 182, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Worked 1-mark vs 2-mark example:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text('1 mark: "Use an SSD because it is faster." (no clear link to why)', 18, y + 12);
  doc.text('2 marks: "An SSD has no moving parts (1), so it boots faster and resists bumps (1)."', 18, y + 18);
  addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);

  // QUESTIONS
  doc.addPage();
  pageNum += 1;
  y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);
      doc.addPage();
      pageNum += 1;
      y = 18;
    }
  };

  for (const q of paper.questions) {
    // Q18 always gets its own full page
    if (q.number === 18) {
      addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);
      doc.addPage();
      pageNum += 1;
      y = 18;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(24, 32, 38);
      doc.text(`Question 18  [${q.marks} marks]  ·  ${q.commandWord}`, 14, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      if (q.scenario) y = writeWrapped(doc, q.scenario, 14, y, 182, 6);
      doc.setFont('helvetica', 'bold');
      y = writeWrapped(doc, q.stem, 14, y + 2, 182, 6);
      y += 3;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(55, 75, 90);
      y = writeWrapped(doc, `Hint: ${q.hint}`, 14, y, 182, 5);
      y += 4;
      doc.setTextColor(24, 32, 38);

      // Planning table
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('Planning Table (optional — helps you reach Level 3)', 14, y);
      y += 3;
      doc.setDrawColor(140, 155, 165);
      doc.rect(14, y, 60, 26);
      doc.rect(74, y, 60, 26);
      doc.rect(134, y, 62, 26);
      doc.setFontSize(9.5);
      doc.text('Advantages (+ scenario link)', 16, y + 5);
      doc.text('Disadvantages (+ scenario link)', 76, y + 5);
      doc.text('My recommendation', 136, y + 5);
      y += 31;

      // Checklist & useful phrases
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text('[ ] Advantages with "so/because"   [ ] Disadvantages with "so/because"   [ ] Used scenario   [ ] Conclusion', 14, y);
      y += 5;
      doc.text('Useful phrases: "An advantage is..." · "However, a risk is..." · "Which means..." · "Overall, I recommend..."', 14, y);
      y += 7;
      if (paper.supportTier === 'full' && q.scaffoldWordBank) {
        doc.setFont('helvetica', 'bold');
        doc.text(`Word bank: ${q.scaffoldWordBank.join('  |  ')}`, 14, y, { maxWidth: 182 });
        y += 8;
      }
      if (paper.supportTier !== 'light' && q.sentenceStarter) {
        doc.setFont('helvetica', 'italic');
        y = writeWrapped(doc, `Starter: ${q.sentenceStarter}`, 14, y, 182, 5);
        y += 3;
      }
      // Writing lines
      doc.setDrawColor(180, 190, 200);
      while (y < 270) {
        doc.line(14, y, 196, y);
        y += 9;
      }
      continue;
    }

    const estHeight =
      q.type === 'mcq-single'
        ? 42
        : q.type === 'mcq-multi'
          ? 52
          : q.type === 'label-match'
            ? 56
            : q.type === 'hotspot'
              ? 44
              : q.type === 'short-text'
                ? 50
                : q.expectedPairs === 2
                  ? 74
                  : 52;
    ensureSpace(estHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(24, 32, 38);
    doc.text(`Q${q.number}.  [${q.marks} mark${q.marks > 1 ? 's' : ''}]  ·  ${q.commandWord}`, 14, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    if (q.scenario) y = writeWrapped(doc, q.scenario, 14, y, 182, 5.5);
    y = writeWrapped(doc, q.stem, 14, y, 182, 5.5);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(55, 80, 95);
    y = writeWrapped(doc, `Hint: ${q.hint}`, 14, y + 1, 182, 4.5);
    doc.setTextColor(24, 32, 38);
    y += 2;

    if (paper.supportTier === 'full' && q.scaffoldWordBank && q.type !== 'mcq-single') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      y = writeWrapped(doc, `Word bank: ${q.scaffoldWordBank.join(' · ')}`, 14, y, 182, 4.5);
      y += 1.5;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    if (q.type === 'mcq-single' || q.type === 'mcq-multi') {
      for (const opt of q.options || []) {
        doc.rect(16, y - 3.5, 4, 4);
        y = writeWrapped(doc, `${opt.id.toUpperCase()}. ${opt.text}`, 23, y, 170, 5.5);
      }
    } else if (q.type === 'label-match') {
      y = writeWrapped(doc, `Labels to use: ${(q.wordBank || []).join('  |  ')}`, 16, y, 178, 5);
      y += 2;
      for (const slot of q.slots || []) {
        doc.text(`${slot.prompt}: _________________________________`, 16, y);
        y += 7;
      }
    } else if (q.type === 'hotspot') {
      doc.text('Circle or write the name of the correct part below:', 16, y);
      y += 5;
      const list = (q.hotspots || []).map((h) => `[ ] ${h.label}`).join('    ');
      y = writeWrapped(doc, list, 16, y, 178, 6);
      y += 2;
    } else if (q.type === 'short-text') {
      if (paper.supportTier !== 'light' && q.sentenceStarter) {
        doc.setFont('helvetica', 'italic');
        y = writeWrapped(doc, `Starter: ${q.sentenceStarter}`, 16, y, 176, 5);
        doc.setFont('helvetica', 'normal');
      }
      for (let i = 0; i < 3; i++) {
        doc.setDrawColor(180, 190, 200);
        doc.line(16, y + 6, 194, y + 6);
        y += 8;
      }
    } else if (q.type === 'explain') {
      if (paper.supportTier !== 'light' && q.sentenceStarter) {
        doc.setFont('helvetica', 'italic');
        y = writeWrapped(doc, `Starter: ${q.sentenceStarter}`, 16, y, 176, 5);
        doc.setFont('helvetica', 'normal');
      }
      const pairs = q.expectedPairs ?? 1;
      for (let p = 1; p <= pairs; p++) {
        if (paper.supportTier === 'light') {
          for (let ln = 0; ln < 3; ln++) {
            doc.setDrawColor(180, 190, 200);
            doc.line(16, y + 6, 194, y + 6);
            y += 8;
          }
        } else {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.text(`Point ${pairs > 1 ? p : ''}:`, 16, y + 4);
          doc.setDrawColor(180, 190, 200);
          doc.line(34, y + 5, 194, y + 5);
          y += 9;
          doc.text(`Reason ${pairs > 1 ? p : ''} (because / so):`, 16, y + 4);
          doc.line(58, y + 5, 194, y + 5);
          y += 10;
        }
      }
    }

    y += 5;
  }

  // LAST PAGE: SELF REVIEW & TEACHER COMMENT
  addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);
  doc.addPage();
  pageNum += 1;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(24, 32, 38);
  doc.text(`Paper ${paper.id} — Results & Next Steps`, 14, 20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Score: ________ / ${paper.totalMarks}        Estimated Grade: ________________`, 14, 32);

  doc.setFont('helvetica', 'bold');
  doc.text('Marks by topic', 14, 46);
  let ty = 52;
  doc.setFontSize(10.5);
  for (const t of TOPICS) {
    const tMax = paper.questions.filter((q) => q.topicId === t.id).reduce((s, q) => s + q.marks, 0);
    if (tMax === 0) continue;
    doc.setDrawColor(180, 190, 200);
    doc.rect(14, ty, 182, 9);
    doc.setFont('helvetica', 'normal');
    doc.text(`${t.shortTitle} (Aim ${t.learningAim})`, 18, ty + 6);
    doc.text(`____ / ${tMax}`, 176, ty + 6);
    ty += 9;
  }

  ty += 12;
  const boxes = [
    { label: 'My weak areas (topics to practise next):', h: 24 },
    { label: 'Improve one answer (rewrite a stronger point + linked reason):', h: 32 },
    { label: 'My next step before the real test:', h: 22 },
    { label: 'Teacher comment:', h: 32 },
  ];
  for (const box of boxes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(box.label, 14, ty);
    doc.setDrawColor(160, 175, 185);
    doc.rect(14, ty + 2, 182, box.h);
    ty += box.h + 10;
  }
  addFooter(doc, pageNum, `Paper ${paper.id} (Student Copy)`);

  doc.save(`Cadbury_Unit2_Paper_${paper.id}_Student.pdf`);
}

export function downloadTeacherMarkSchemePDF() {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let pageNum = 1;

  drawBrandBanner(doc, 0, 44);
  doc.setTextColor(24, 32, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Teacher Mark Scheme — Papers A to E', 14, 62);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`${UNIT_META.title} · ${UNIT_META.unit} (${UNIT_META.issue})`, 14, 71);

  let y = 84;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Grade boundaries & scaffolding advice', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const p of ALL_PAPERS) {
    const gb = p.gradeBoundaries;
    doc.text(
      `Paper ${p.id} (${p.supportTier} support): D2 ${gb.D2}+  |  M2 ${gb.M2}+  |  P2 ${gb.P2}+  |  L1 ${gb.L1}+`,
      14,
      y
    );
    y += 5.5;
  }
  y += 4;
  y = writeWrapped(
    doc,
    'How to use faded scaffolding: Start SEN and lower-confidence learners on Papers A & B (hint, word bank, sentence starter, split Point/Reason boxes). Move to Papers C & D (no word bank) once learners hit P2+. Finish with Paper E (hint and blank lines only) under exam timing to target rarer specification areas.',
    14,
    y,
    182,
    5.5
  );
  addFooter(doc, pageNum, 'Teacher Mark Scheme (Confidential)');

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      addFooter(doc, pageNum, 'Teacher Mark Scheme (Confidential)');
      doc.addPage();
      pageNum += 1;
      y = 18;
    }
  };

  for (const p of ALL_PAPERS) {
    doc.addPage();
    pageNum += 1;
    y = 18;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(24, 32, 38);
    doc.text(`${p.title} — Mark Scheme`, 14, y);
    y += 8;

    for (const q of p.questions) {
      const est = q.type === 'extended-8' ? 68 : 22;
      ensureSpace(est);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(24, 32, 38);
      doc.text(`Q${q.number} [${q.marks}m] · ${q.topicId} · ${q.commandWord}`, 14, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(35, 45, 55);
      if (q.type === 'extended-8' && q.rubric8) {
        y = writeWrapped(doc, `L1: ${q.rubric8.level1}`, 16, y, 178, 4.5);
        y = writeWrapped(doc, `L2: ${q.rubric8.level2}`, 16, y, 178, 4.5);
        y = writeWrapped(doc, `L3: ${q.rubric8.level3}`, 16, y, 178, 4.5);
        y = writeWrapped(doc, `Level 3 Example: ${q.rubric8.level3Example.replace(/\n+/g, ' ')}`, 16, y + 1, 178, 4.2);
      } else {
        y = writeWrapped(doc, `Answer: ${q.modelAnswer}`, 16, y, 178, 4.5);
        y = writeWrapped(doc, `Common error: ${q.commonMistake}`, 16, y, 178, 4.5);
      }
      y += 3;
    }
  }

  addFooter(doc, pageNum, 'Teacher Mark Scheme (Confidential)');
  doc.save('Cadbury_Unit2_Teacher_Mark_Scheme_Papers_A_to_E.pdf');
}
