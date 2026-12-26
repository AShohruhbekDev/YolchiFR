export function calculateRoadmapStats(progress = {}, total = 0) {
  const entries = Object.values(progress || {});
  const done = entries.filter((status) => status === "done").length;
  const inProgress = entries.filter((status) => status === "in_progress").length;
  const safeTotal = Math.max(0, Number(total) || 0);
  const boundedDone = Math.min(done, safeTotal);
  const boundedProgress = Math.min(inProgress, Math.max(0, safeTotal - boundedDone));

  return {
    done: boundedDone,
    inProgress: boundedProgress,
    todo: Math.max(0, safeTotal - boundedDone - boundedProgress),
    percent: safeTotal ? Math.round((boundedDone / safeTotal) * 100) : 0,
  };
}

export function calculateLessonNetEarnings(priceUzs = 0, seats = 0) {
  const gross = Math.max(0, Number(priceUzs) || 0) * Math.max(0, Number(seats) || 0);
  const fee = Math.round(gross * 0.1);
  return { gross, fee, net: gross - fee };
}

export function formatCurrencyUzs(amount = 0) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "0 so'm";
  return `${new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(value)} so'm`;
}

function numericScore(value) {
  const match = String(value ?? "").replace(",", ".").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

export function extractScoresFromCertificates(certificates = []) {
  const scores = { sat: 0, ielts: 0, milliy: 0, toefl: 0, act: 0, subjectScores: {} };
  for (const certificate of Array.isArray(certificates) ? certificates : []) {
    const kind = String(certificate?.kind || "").toLowerCase();
    const title = String(certificate?.title || "").toLowerCase();
    const score = numericScore(certificate?.score);
    if (title && score > 0) scores.subjectScores[title] = Math.max(scores.subjectScores[title] || 0, score);
    if (kind.includes("sat") || title.includes("sat")) scores.sat = Math.max(scores.sat, score);
    else if (kind.includes("ielts") || title.includes("ielts")) scores.ielts = Math.max(scores.ielts, score);
    else if (kind.includes("milliy") || kind.includes("dtm") || title.includes("milliy")) {
      scores.milliy = Math.max(scores.milliy, score);
    } else if (kind.includes("toefl") || title.includes("toefl")) scores.toefl = Math.max(scores.toefl, score);
    else if (kind.includes("act") || title.includes("act")) scores.act = Math.max(scores.act, score);
  }
  return scores;
}

export function isUzbekistanUniversity(university) {
  const country = String(university?.country || "").trim().toLowerCase();
  return country === "o'zbekiston" || country === "uzbekistan" || country === "uzbekiston";
}

export function classifyGlobalUniversity(university, sat = 0, ielts = 0) {
  const requiredSat = numericScore(university?.avgSat);
  const requiredIelts = numericScore(university?.ieltsRequirement);
  const actualSat = Number(sat) || 0;
  const actualIelts = Number(ielts) || 0;
  if (!actualSat && !actualIelts) return "unknown";

  const satGap = requiredSat ? actualSat - requiredSat : 0;
  const ieltsGap = requiredIelts ? actualIelts - requiredIelts : 0;
  if ((requiredSat && satGap < -100) || (requiredIelts && ieltsGap < -0.5)) return "reach";
  if ((!requiredSat || satGap >= 100) && (!requiredIelts || ieltsGap >= 0.5)) return "safety";
  return "target";
}

export function scoreUzbekUniversity(university, certificateScores = 0, ielts = 0) {
  const scores =
    certificateScores && typeof certificateScores === "object"
      ? certificateScores
      : { milliy: Number(certificateScores) || 0, ielts: Number(ielts) || 0, subjectScores: {} };
  const subjects = Array.isArray(university?.admissionSubjects) ? university.admissionSubjects : [];
  const matchedSubjects = [];
  let total = 0;
  let max = 0;

  for (const subject of subjects) {
    const weight = Math.max(1, Number(subject.weight) || 1);
    max += weight * 100;
    const name = String(subject.name || "").toLowerCase();
    const subjectScore = Object.entries(scores.subjectScores || {}).find(([title]) =>
      title.includes(name)
    )?.[1];
    const rawScore =
      subjectScore ??
      (name.includes("ingliz")
        ? ((Number(scores.ielts) || 0) / 9) * 100
        : Number(scores.milliy) || 0);
    const score = Math.min(Math.max(0, rawScore), 100);
    if (score > 0) {
      total += weight * Math.min(score, 100);
      matchedSubjects.push(subject.name);
    }
  }

  return { total: Math.round(total), max, percent: max ? Math.round((total / max) * 100) : 0, matchedSubjects };
}
