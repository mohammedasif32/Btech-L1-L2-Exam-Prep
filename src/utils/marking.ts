import { AnswerValue, Question, QuestionMarkResult } from '../types/dojo';

const REASON_CONNECTORS = [
  'because',
  'so that',
  'so ',
  'which means',
  'therefore',
  'this allows',
  'this stops',
  'this prevents',
  'this helps',
  'this keeps',
  'this makes',
  'this lets',
  'this reduces',
  'this saves',
  'this gives',
  'this avoids',
  'as a result',
  'meaning',
  'ensuring',
  'preventing',
  'allowing',
  'reducing',
];

function norm(s: string): string {
  return (s || '').toLowerCase().replace(/[^a-z0-9\s%./+-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function matchesAnyKeyword(haystack: string, keywords: string[]): boolean {
  const clean = norm(haystack);
  return keywords.some((kw) => clean.includes(norm(kw)));
}

export function isAnswerBlank(ans: AnswerValue | undefined): boolean {
  if (!ans) return true;
  if (ans.kind === 'options') return ans.selected.length === 0;
  if (ans.kind === 'labels') return Object.values(ans.mapping).filter(Boolean).length === 0;
  if (ans.kind === 'hotspots') return ans.selected.length === 0;
  const combined = [ans.text, ans.pointText, ans.reasonText, ans.point2Text, ans.reason2Text]
    .filter(Boolean)
    .join(' ')
    .trim();
  return combined.length === 0;
}

export function isAnswerPartial(q: Question, ans: AnswerValue | undefined): boolean {
  if (!ans || isAnswerBlank(ans)) return false;
  if (q.type === 'mcq-multi' && ans.kind === 'options') {
    const need = q.selectCount ?? q.correctOptions?.length ?? 2;
    return ans.selected.length > 0 && ans.selected.length < need;
  }
  if (q.type === 'label-match' && ans.kind === 'labels') {
    const total = q.slots?.length ?? 0;
    const filled = Object.values(ans.mapping).filter(Boolean).length;
    return filled > 0 && filled < total;
  }
  if (q.type === 'hotspot' && ans.kind === 'hotspots') {
    const need = q.correctHotspots?.length ?? 1;
    return ans.selected.length > 0 && ans.selected.length < need;
  }
  if (q.type === 'explain' && ans.kind === 'text') {
    const hasPoint = Boolean((ans.pointText || '').trim());
    const hasReason = Boolean((ans.reasonText || '').trim());
    if (q.expectedPairs === 2) {
      const filled = [ans.pointText, ans.reasonText, ans.point2Text, ans.reason2Text].filter(
        (v) => (v || '').trim().length > 0
      ).length;
      return filled > 0 && filled < 4 && !ans.text.trim();
    }
    return (hasPoint !== hasReason) && !ans.text.trim();
  }
  return false;
}

export function markQuestion(q: Question, ans: AnswerValue | undefined): QuestionMarkResult {
  if (!ans || isAnswerBlank(ans)) {
    return {
      questionId: q.id,
      awarded: 0,
      max: q.marks,
      isEstimate: q.type === 'short-text' || q.type === 'explain' || q.type === 'extended-8',
      feedback: 'No answer entered yet.',
      breakdown: [`0 / ${q.marks} — Blank answer.`],
    };
  }

  // Exact click-based marking
  if (q.type === 'mcq-single' && ans.kind === 'options') {
    const picked = ans.selected[0];
    const correct = q.correctOptions?.[0];
    const hit = picked === correct;
    const pickedObj = q.options?.find((o) => o.id === picked);
    return {
      questionId: q.id,
      awarded: hit ? q.marks : 0,
      max: q.marks,
      isEstimate: false,
      feedback: hit
        ? `Correct! ${q.oneSentenceReason}`
        : pickedObj?.misconception
          ? `Not quite. ${pickedObj.misconception}`
          : `Not quite. ${q.oneSentenceReason}`,
      breakdown: [hit ? `✓ Selected ${picked.toUpperCase()} (${q.marks}/${q.marks})` : `✗ Selected ${picked?.toUpperCase() || '—'}; correct answer is ${correct?.toUpperCase()}`],
    };
  }

  if (q.type === 'mcq-multi' && ans.kind === 'options') {
    const correctSet = new Set(q.correctOptions ?? []);
    const pickedUnique = Array.from(new Set(ans.selected)).slice(0, q.selectCount ?? correctSet.size);
    let score = 0;
    const breakdown: string[] = [];
    for (const id of pickedUnique) {
      const opt = q.options?.find((o) => o.id === id);
      if (correctSet.has(id)) {
        score += 1;
        breakdown.push(`✓ ${opt?.text ?? id} (+1 mark)`);
      } else {
        breakdown.push(`✗ ${opt?.text ?? id}${opt?.misconception ? ` — ${opt.misconception}` : ''}`);
      }
    }
    const capped = Math.min(q.marks, score);
    return {
      questionId: q.id,
      awarded: capped,
      max: q.marks,
      isEstimate: false,
      feedback:
        capped === q.marks
          ? `Full marks! ${q.oneSentenceReason}`
          : `${capped} of ${q.marks} correct. ${q.oneSentenceReason}`,
      breakdown,
    };
  }

  if (q.type === 'label-match' && ans.kind === 'labels') {
    const slots = q.slots ?? [];
    let score = 0;
    const breakdown: string[] = [];
    for (const slot of slots) {
      const chosen = ans.mapping[slot.id];
      if (chosen === slot.correctLabel) {
        score += 1;
        breakdown.push(`✓ ${slot.prompt} → ${chosen} (+1 mark)`);
      } else {
        breakdown.push(`✗ ${slot.prompt} → ${chosen || 'blank'} (expected: ${slot.correctLabel})`);
      }
    }
    const awarded = Math.min(q.marks, score);
    return {
      questionId: q.id,
      awarded,
      max: q.marks,
      isEstimate: false,
      feedback: awarded === q.marks ? `All labels match! ${q.oneSentenceReason}` : `${awarded} of ${q.marks} labels matched correctly. ${q.tip}`,
      breakdown,
    };
  }

  if (q.type === 'hotspot' && ans.kind === 'hotspots') {
    const correctSet = new Set(q.correctHotspots ?? []);
    const picked = Array.from(new Set(ans.selected)).slice(0, Math.max(1, correctSet.size));
    let hits = 0;
    const breakdown: string[] = [];
    for (const z of picked) {
      const zone = q.hotspots?.find((h) => h.id === z);
      if (correctSet.has(z)) {
        hits += 1;
        breakdown.push(`✓ Clicked ${zone?.label ?? z} (+1 mark)`);
      } else {
        breakdown.push(`✗ Clicked ${zone?.label ?? z} (not the target part)`);
      }
    }
    // Single-target hotspot worth 2 marks awards full marks if exact target hit
    const awarded =
      correctSet.size === 1 && q.marks === 2
        ? hits === 1
          ? 2
          : 0
        : Math.min(q.marks, Math.round((hits / Math.max(1, correctSet.size)) * q.marks));
    return {
      questionId: q.id,
      awarded,
      max: q.marks,
      isEstimate: false,
      feedback:
        awarded === q.marks ? `Spot on! ${q.oneSentenceReason}` : `Check the diagram carefully. ${q.tip}`,
      breakdown,
    };
  }

  // Estimated marking for typed answers
  if (q.type === 'short-text' && ans.kind === 'text') {
    const raw = [ans.text, ans.pointText, ans.reasonText].filter(Boolean).join(' ');
    const clean = norm(raw);
    const breakdown: string[] = [];
    let score = 0;

    if (q.acceptedPoints && q.acceptedPoints.length > 0) {
      for (const mp of q.acceptedPoints) {
        if (matchesAnyKeyword(clean, mp.keywords)) {
          score += 1;
          breakdown.push(`✓ Matched: ${mp.label} (+1 est.)`);
        } else {
          breakdown.push(`○ Missing: ${mp.label}`);
        }
      }
    } else if (q.shortAnswerExpected && q.shortAnswerExpected.length > 0) {
      const hit = q.shortAnswerExpected.some((exp) => {
        const ne = norm(exp);
        return clean === ne || clean.includes(ne);
      });
      if (hit) {
        score = q.marks;
        breakdown.push(`✓ Matches expected answer "${q.shortAnswerExpected[0]}"`);
      } else {
        breakdown.push(`○ Expected answer similar to: ${q.shortAnswerExpected[0]}`);
      }
    }

    const awarded = Math.min(q.marks, score);
    return {
      questionId: q.id,
      awarded,
      max: q.marks,
      isEstimate: true,
      feedback:
        awarded === q.marks
          ? `Estimated full marks. ${q.oneSentenceReason}`
          : `Estimated ${awarded}/${q.marks}. A teacher will check wording. Tip: ${q.tip}`,
      breakdown,
    };
  }

  if (q.type === 'explain' && ans.kind === 'text') {
    const expectedPairs = q.expectedPairs ?? (q.marks >= 4 ? 2 : 1);
    const p1 = ans.pointText || '';
    const r1 = ans.reasonText || '';
    const p2 = ans.point2Text || '';
    const r2 = ans.reason2Text || '';
    const combined = norm([ans.text, p1, r1, p2, r2].filter(Boolean).join(' . '));
    const hasConnector = REASON_CONNECTORS.some((c) => combined.includes(norm(c))) || (r1.trim().length > 6) || (r2.trim().length > 6);

    const pointsMatched: string[] = [];
    for (const mp of q.acceptedPoints ?? []) {
      if (matchesAnyKeyword(combined, mp.keywords)) {
        pointsMatched.push(mp.label);
      }
    }

    const reasonsMatched: string[] = [];
    const reasonPool = q.reasonConcepts ?? [];
    for (const rc of reasonPool) {
      if (matchesAnyKeyword(combined, rc.keywords)) {
        reasonsMatched.push(rc.label);
      }
    }
    const extraReasonMatch = (q.reasonKeywords ?? []).some((kw) => combined.includes(norm(kw)));

    const breakdown: string[] = [];
    let score = 0;

    if (expectedPairs === 1) {
      // STRICT BTEC rule: 1 mark for point, 1 mark for linked reason. Two points with no reason = max 1 mark!
      const gotPoint = pointsMatched.length >= 1;
      const gotReason = (reasonsMatched.length >= 1 || extraReasonMatch) && hasConnector;
      if (gotPoint) {
        score += 1;
        breakdown.push(`✓ Point mark (+1): ${pointsMatched[0]}`);
      } else {
        breakdown.push(`○ Point mark missing — mention a clear feature or action.`);
      }
      if (gotPoint && gotReason) {
        score += 1;
        breakdown.push(`✓ Linked reason mark (+1): ${reasonsMatched[0] ?? 'Clear cause-and-effect link'}`);
      } else if (pointsMatched.length >= 2 && !gotReason) {
        breakdown.push(`✗ Only 1 mark allowed: two separate points without a linked reason ("because / so") do not earn the 2nd mark.`);
      } else {
        breakdown.push(`○ Linked reason missing — add "because..." or "which means..." to earn mark 2.`);
      }
    } else {
      // 4-mark explain: 2 pairs (each pair = 1 point + 1 linked reason)
      const pointCount = Math.min(2, pointsMatched.length);
      const reasonCount = Math.min(2, reasonsMatched.length + (extraReasonMatch && reasonsMatched.length === 0 ? 1 : 0));
      score += pointCount;
      if (pointCount > 0) {
        breakdown.push(`✓ ${pointCount} point mark(s): ${pointsMatched.slice(0, 2).join('; ')}`);
      } else {
        breakdown.push(`○ No clear key points detected yet.`);
      }
      const allowedReasons = hasConnector ? Math.min(pointCount, reasonCount) : 0;
      score += allowedReasons;
      if (allowedReasons > 0) {
        breakdown.push(`✓ ${allowedReasons} linked reason mark(s).`);
      } else if (pointCount > 0) {
        breakdown.push(`○ Add a linked reason ("so that / because / which means") after each point for the extra marks.`);
      }
    }

    const awarded = Math.min(q.marks, score);
    return {
      questionId: q.id,
      awarded,
      max: q.marks,
      isEstimate: true,
      feedback:
        awarded === q.marks
          ? `Estimated full marks! Strong point + linked reason. Your teacher will confirm.`
          : awarded === 1 && expectedPairs === 1 && pointsMatched.length >= 2
            ? `Estimated 1/${q.marks}. Watch out: giving two points with no reason only gets 1 mark.`
            : `Estimated ${awarded}/${q.marks}. Pair every point with a reason using "because" or "so".`,
      breakdown,
    };
  }

  if (q.type === 'extended-8' && ans.kind === 'text' && q.rubric8) {
    const raw = [ans.text, ans.pointText, ans.reasonText, ans.point2Text, ans.reason2Text]
      .filter(Boolean)
      .join(' ');
    const clean = norm(raw);
    const wordCount = clean ? clean.split(' ').length : 0;

    const sideACount = q.rubric8.sideA.filter((kw) => clean.includes(norm(kw))).length;
    const sideBCount = q.rubric8.sideB.filter((kw) => clean.includes(norm(kw))).length;
    const scenarioHits = q.rubric8.scenarioKeywords.filter((kw) => clean.includes(norm(kw))).length;
    const connectorCount = REASON_CONNECTORS.filter((c) => clean.includes(norm(c))).length;
    const hasConclusion = /\b(overall|conclusion|recommend|best choice|therefore|in summary|should choose|i think)\b/.test(clean);

    let level: 0 | 1 | 2 | 3 = 0;
    let score = 0;
    const breakdown: string[] = [];

    const hasContrast = /\b(however|although|but|on the other hand|whereas|drawback|disadvantage|risk)\b/.test(clean);

    if (wordCount < 10 || (sideACount === 0 && sideBCount === 0)) {
      level = 0;
      score = wordCount >= 5 ? 1 : 0;
      breakdown.push('○ Too brief or missing key ideas from both sides.');
    } else if (wordCount < 20) {
      level = 1;
      score = 1;
      breakdown.push('✓ Level 1: Single brief point — expand both sides with "because" or "so".');
    } else if (sideACount >= 2 && sideBCount >= 2 && (connectorCount >= 1 || hasContrast) && scenarioHits >= 1 && wordCount >= 60 && hasConclusion) {
      level = 3;
      score = wordCount >= 80 && sideACount >= 3 && sideBCount >= 3 ? 8 : 7;
      breakdown.push('✓ Level 3: Balanced both sides with clear explanation.');
      breakdown.push('✓ Uses the scenario and ends with a justified conclusion.');
    } else if (sideACount >= 1 && sideBCount >= 1 && (connectorCount >= 1 || hasContrast || wordCount >= 28)) {
      level = 2;
      score = wordCount >= 50 && scenarioHits >= 1 ? 6 : wordCount >= 28 ? 5 : 4;
      breakdown.push('✓ Level 2: Covers both sides with some explanation.');
      if (scenarioHits === 0) breakdown.push('○ Link directly to the scenario (names/context) to reach Level 3.');
      if (!hasConclusion) breakdown.push('○ Add a short final sentence stating your recommendation.');
    } else {
      level = 1;
      score = sideACount + sideBCount >= 2 && wordCount >= 20 ? 2 : 1;
      if (sideACount >= 3 && sideBCount === 0 && wordCount >= 30) score = 3;
      if (sideBCount >= 3 && sideACount === 0 && wordCount >= 30) score = 3;
      breakdown.push('✓ Level 1: Basic points on one side (or brief list).');
      breakdown.push('○ To reach Level 2/3, discuss both advantages AND disadvantages.');
    }

    breakdown.push(`Word count: ${wordCount} · Benefits hits: ${sideACount} · Drawbacks hits: ${sideBCount} · Scenario links: ${scenarioHits}`);

    return {
      questionId: q.id,
      awarded: Math.min(8, score),
      max: 8,
      isEstimate: true,
      level,
      feedback: `Estimated Level ${level} (${Math.min(8, score)}/8). A teacher will review the full response.`,
      breakdown,
    };
  }

  return {
    questionId: q.id,
    awarded: 0,
    max: q.marks,
    isEstimate: true,
    feedback: 'Review your response against the mark scheme.',
    breakdown: [],
  };
}
