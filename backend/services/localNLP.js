const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const nlp = require('compromise');
const numbersPlugin = require('compromise-numbers');
const datesPlugin = require('compromise-dates');
nlp.extend(numbersPlugin);
nlp.extend(datesPlugin);
const natural = require('natural');
const { removeStopwords } = require('stopword');
const { fleschKincaidGrade } = require('readability-scores');
const _ = require('lodash');

async function extractTextFromFile(localFilePath) {
  const ext = path.extname(localFilePath).toLowerCase();
  if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(localFilePath);
    const data = await pdfParse(dataBuffer);
    return data.text || '';
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: localFilePath });
    return result.value || '';
  }
  if (ext === '.doc') {
    // Best-effort: mammoth sometimes works for .doc if converted by OS; fallback to empty
    try {
      const result = await mammoth.extractRawText({ path: localFilePath });
      return result.value || '';
    } catch (_) {
      return '';
    }
  }
  // default plain text
  return fs.readFileSync(localFilePath, 'utf8');
}

function cleanText(text) {
  return (text || '')
    .replace(/\u0000/g, ' ')
    .replace(/\r/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/ +/g, ' ')
    .replace(/\n{2,}/g, '\n');
}

function splitSections(text) {
  const lines = text.split(/\n+/).map(l => l.trim());
  const sections = {};
  let current = 'other';
  const push = (key, line) => {
    if (!sections[key]) sections[key] = [];
    sections[key].push(line);
  };
  const sectionMatchers = [
    { key: 'contact', re: /^(contact|contact information|contacts|info)[:\s]*$/i },
    { key: 'summary', re: /^(summary|profile|about me|objective)[:\s]*$/i },
    { key: 'experience', re: /^(work experience|experience|employment|professional experience)[:\s]*$/i },
    { key: 'education', re: /^(education|academics|qualifications)[:\s]*$/i },
    { key: 'skills', re: /^(skills|technical skills|key skills|core skills)[:\s]*$/i },
    { key: 'projects', re: /^(projects|certifications|certifications & projects|project experience)[:\s]*$/i },
    { key: 'achievements', re: /^(achievements|awards|accomplishments)[:\s]*$/i }
  ];
  for (const line of lines) {
    const header = sectionMatchers.find(m => m.re.test(line));
    if (header) {
      current = header.key;
      continue;
    }
    if (line) push(current, line);
  }
  return _.mapValues(sections, arr => arr.join('\n'));
}

function extractEntities(text) {
  const doc = nlp(text);
  const emails = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map(s => s.trim());
  const phones = (text.match(/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)?\d{3}[\s-]?\d{4}/g) || []).map(s => s.trim());
  const people = doc.people().out('array');
  const organizations = doc.organizations().out('array');
  const dates = doc.dates().out('array');
  return { emails, phones, people, organizations, dates };
}

function tokenize(text) {
  const tokenizer = new natural.WordTokenizer();
  const tokens = tokenizer.tokenize(text.toLowerCase()).map(t => t.replace(/[^a-z0-9+#.]/g, ''));
  return removeStopwords(tokens).filter(Boolean);
}

function keywordExtraction(text, jdText) {
  const resumeTokens = tokenize(text);
  const jdTokens = jdText ? tokenize(jdText) : [];
  const tf = _.countBy(resumeTokens);
  const sorted = Object.entries(tf).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const topKeywords = sorted.slice(0, 30);
  const jdSet = new Set(jdTokens);
  const matched = topKeywords.filter(k => jdSet.has(k));
  const missing = jdTokens.filter(k => !topKeywords.includes(k)).slice(0, 20);
  return { topKeywords, matched, missing };
}

function classifySkills(text) {
  const technical = ['python','java','c++','c#','javascript','typescript','react','node','express','mongodb','sql','mysql','postgres','git','docker','kubernetes','aws','gcp','azure','tensorflow','pytorch','nlp','ml','machine learning','data science'];
  const soft = ['communication','leadership','teamwork','collaboration','problem-solving','ownership','adaptability','time management','mentoring'];
  const domain = ['finance','marketing','sales','healthcare','ecommerce','education','retail','manufacturing','logistics'];
  const textLower = text.toLowerCase();
  const has = (list) => list.filter(k => textLower.includes(k));
  return {
    technical: _.uniq(has(technical)),
    soft: _.uniq(has(soft)),
    domain: _.uniq(has(domain))
  };
}

function estimateExperienceYears(text) {
  const doc = nlp(text);
  const yearsMatch = text.match(/(\d+\+?)\s*(?:years|yrs)\s*(?:of)?\s*(?:experience)?/i);
  if (yearsMatch) {
    const val = parseInt(yearsMatch[1].replace(/\+/,'').trim(), 10);
    if (!Number.isNaN(val)) return Math.min(40, val);
  }
  const roles = doc.match('#Noun (Developer|Engineer|Manager|Analyst|Scientist)').out('array').length;
  return Math.min(10, Math.max(0, Math.round(roles / 3)));
}

function readability(text) {
  try {
    const grade = fleschKincaidGrade(text);
    let label = 'Good';
    if (grade > 12) label = 'Hard';
    else if (grade > 9) label = 'Moderate';
    return { grade: Number(grade.toFixed(1)), label };
  } catch (_) {
    return { grade: null, label: 'Unknown' };
  }
}

function detectFormattingIssues(text) {
  const issues = [];
  if ((text.match(/\t/g) || []).length > 10) issues.push('Excessive tab-based layout may break ATS');
  if ((text.match(/\|/g) || []).length > 20) issues.push('Table-like formatting detected');
  if ((text.match(/[••\-*]/g) || []).length < 3) issues.push('Few bullet points; use bullets for clarity');
  if (text.length > 12000) issues.push('Resume is lengthy; consider 1–2 pages');
  return issues;
}

function actionVerbAnalysis(text) {
  const verbs = ['led','managed','implemented','improved','optimized','designed','developed','built','launched','delivered','migrated','reduced','increased'];
  const missing = verbs.filter(v => !text.toLowerCase().includes(v));
  return { missing };
}

function scoreSections(sections) {
  const scores = {};
  const clamp10 = (n) => Math.max(0, Math.min(10, Math.round(n)));
  scores.contact = clamp10(sections.contact ? 8 : 4);
  scores.summary = clamp10((sections.summary ? sections.summary.split(/\n|\./).length : 0) > 1 ? 7 : 4);
  scores.experience = clamp10((sections.experience || '').split(/\n-/).length);
  scores.education = clamp10((sections.education || '').length > 50 ? 7 : (sections.education ? 5 : 3));
  scores.skills = clamp10((sections.skills || '').split(/[,\n]/).length / 2);
  scores.projects = clamp10((sections.projects || '').split(/\n-/).length);
  scores.achievements = clamp10((sections.achievements || '').split(/\n-/).length);
  return scores;
}

function aggregateScores({ atsCompatibility, sectionScores, languagePresentation, jobFit }) {
  const ats = Math.max(0, Math.min(100, Math.round(atsCompatibility.score)));
  const contentQuality = _.mean(Object.values(sectionScores).map(s => (s / 10) * 100)) || 0;
  const language = Math.max(0, Math.min(100, 100 - (languagePresentation.grammarIssues.length * 5) - (languagePresentation.actionVerbsMissing.length * 2)));
  const job = jobFit?.matchPercent != null ? jobFit.matchPercent : 60;
  const overall = Math.round(0.3 * ats + 0.4 * contentQuality + 0.2 * language + 0.1 * job);
  return { overall, ats, contentQuality: Math.round(contentQuality), language: Math.round(language), jobFit: Math.round(job) };
}

async function analyze(localFilePath, jobDescriptionText = '') {
  const raw = await extractTextFromFile(localFilePath);
  const text = cleanText(raw);
  const sections = splitSections(text);
  const entities = extractEntities(text);
  const skills = classifySkills(text);
  const { topKeywords, matched, missing } = keywordExtraction(text, jobDescriptionText);
  const sectionScores = scoreSections(sections);
  const read = readability(text);
  const actionVerbs = actionVerbAnalysis(text);
  const formattingIssues = detectFormattingIssues(raw);
  const years = estimateExperienceYears(text);

  const atsCompatibility = {
    score: 50 + Math.min(30, matched.length * 2) - Math.min(20, formattingIssues.length * 5),
    keywordsMatched: matched.slice(0, 30),
    missingKeywords: missing.slice(0, 30),
    formattingIssues
  };

  const languagePresentation = {
    grammarIssues: [], // Placeholder without heavy grammar checker
    actionVerbsMissing: actionVerbs.missing.slice(0, 10),
    readability: read.label
  };

  const jobFit = jobDescriptionText
    ? {
        matchPercent: Math.min(95, Math.round((matched.length / (matched.length + missing.length + 1)) * 100)),
        missingSkills: missing.slice(0, 10),
        recommendations: missing.slice(0, 5).map(k => `Incorporate keyword: ${k}`)
      }
    : { matchPercent: null, missingSkills: [], recommendations: [] };

  const scores = aggregateScores({ atsCompatibility, sectionScores, languagePresentation, jobFit });

  // Map to the simpler schema used by the current frontend
  const summary = [
    `Readability: ${read.label}${read.grade ? ` (Grade ${read.grade})` : ''}`,
    `Detected ${entities.emails.length} email(s), ${entities.phones.length} phone(s)`
  ].join('. ');

  const strengths = [
    ...(skills.technical.length ? ['Technical skills present'] : []),
    ...(sections.experience ? ['Experience section included'] : []),
    ...(sections.projects ? ['Projects mentioned'] : [])
  ];

  const weaknesses = [
    ...(formattingIssues.slice(0, 2)),
    ...(languagePresentation.actionVerbsMissing.length ? ['Add stronger action verbs'] : [])
  ];

  const recommendations = [
    'Quantify achievements with metrics (e.g., 20% improvement)',
    ...(jobFit.recommendations || [])
  ];

  return {
    summary,
    strengths,
    weaknesses,
    recommendedSkills: _.uniq([...skills.technical, ...skills.soft, ...skills.domain]).slice(0, 20),
    overallScore: scores.overall,
    atsScore: scores.ats,
    yearsOfExperience: years,
    keywordsMatched: atsCompatibility.keywordsMatched,
    missingKeywords: atsCompatibility.missingKeywords,
    achievements: (sections.achievements || '').split(/\n/).filter(Boolean).slice(0, 10),
    suggestions: recommendations.slice(0, 10),
    roles: ['Software Engineer','Full-Stack Developer','Data Analyst'].slice(0, 3),
    education: (sections.education || '').split(/\n/).filter(Boolean).slice(0, 5),
    projects: (sections.projects || '').split(/\n/).filter(Boolean).slice(0, 5)
  };
}

module.exports = {
  analyze,
};


