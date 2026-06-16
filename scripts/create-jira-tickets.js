#!/usr/bin/env node
/**
 * create-jira-tickets.js
 *
 * Reads PRD.md and creates the following hierarchy in Jira:
 *
 *   1 Epic    — Employee Leave Management System
 *   6 Stories — one per functional-requirements section (4.1 – 4.6)
 *               each Story description lists all FR rows for that section
 *   N Subtasks — one per acceptance-criteria bullet, linked to its matching Story
 *
 * AC → Story mapping:
 *   "Leave Request Flow" → 4.1
 *   "Accrual"            → 4.2
 *   "Reporting"          → 4.5
 *   "Escalation"         → 4.1
 *
 * Requirements: Node 14+  (no external npm packages)
 * Usage:        node scripts/create-jira-tickets.js
 */

'use strict';

const fs    = require('fs');
const path  = require('path');
const https = require('https');

// ── Configuration ─────────────────────────────────────────────────────────────

loadDotEnv(path.join(__dirname, '../.env'));

const REQUIRED_VARS = ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN', 'JIRA_PROJECT_KEY'];
for (const key of REQUIRED_VARS) {
  if (!process.env[key]) {
    console.error(`[error] Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const {
  JIRA_BASE_URL,
  JIRA_EMAIL,
  JIRA_API_TOKEN,
  JIRA_PROJECT_KEY,
} = process.env;

// Issue type names for this next-gen (team-managed) project.
// Discovered via GET /rest/api/3/project/MAT → issueTypes: Epic, Task, Subtask
const ISSUE_TYPES = {
  epic:    'Epic',
  story:   'Task',      // next-gen projects have no "Story"; "Task" is the equivalent
  subtask: 'Subtask',
};

// Maps each AC section heading (from PRD § 6) to a FR section id (from PRD § 4)
const AC_TO_SECTION = {
  'Leave Request Flow': '4.1',
  'Accrual':            '4.2',
  'Reporting':          '4.5',
  'Escalation':         '4.1',
};

const PRD_PATH = path.join(__dirname, '../PRD.md');

// ── Jira HTTP client ──────────────────────────────────────────────────────────

const JIRA_HOST = new URL(JIRA_BASE_URL).hostname;
const AUTH      = Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString('base64');

function jiraRequest(method, endpoint, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: JIRA_HOST,
      path:     `/rest/api/3${endpoint}`,
      method,
      headers: {
        Authorization: `Basic ${AUTH}`,
        Accept:        'application/json',
        ...(payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}),
      },
    };

    const req = https.request(options, res => {
      let raw = '';
      res.on('data',  chunk => { raw += chunk; });
      res.on('end', () => {
        let parsed;
        try   { parsed = JSON.parse(raw); }
        catch { parsed = raw; }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(parsed);
        } else {
          const detail = typeof parsed === 'object'
            ? JSON.stringify(parsed, null, 2)
            : parsed;
          reject(new Error(`HTTP ${res.statusCode} on ${method} ${endpoint}\n${detail}`));
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function createIssue(fields) {
  await sleep(400);  // respect Jira rate limits
  const result = await jiraRequest('POST', '/issue', { fields });
  console.log(`  + ${result.key.padEnd(12)} ${fields.summary}`);
  return result;
}

// ── Atlassian Document Format (ADF) helpers ───────────────────────────────────
// Jira Cloud REST API v3 requires ADF for description fields.

function adfDoc(...nodes) {
  return { version: 1, type: 'doc', content: nodes.flat() };
}

function adfParagraph(text) {
  return {
    type:    'paragraph',
    content: [{ type: 'text', text: text || ' ' }],
  };
}

function adfHeading(text, level = 2) {
  return {
    type:    'heading',
    attrs:   { level },
    content: [{ type: 'text', text }],
  };
}

function adfBulletList(items) {
  return {
    type:    'bulletList',
    content: items.map(item => ({
      type:    'listItem',
      content: [adfParagraph(item)],
    })),
  };
}

// ── PRD parser ────────────────────────────────────────────────────────────────

/**
 * Parses PRD.md and returns:
 *   sections          — array of { id, title, requirements: [{id, description, priority}] }
 *   acceptanceCriteria — { "Section Name": ["criterion text", ...] }
 */
function parsePRD(markdown) {
  const lines = markdown.split('\n');

  const sections          = [];
  const acceptanceCriteria = {};

  let mode      = null;   // 'fr' | 'ac' | null
  let currentFR = null;
  let currentAC = null;

  for (const raw of lines) {
    const line = raw.trimEnd();

    // Top-level section switches
    if (/^## 4\./.test(line)) { mode = 'fr'; continue; }
    if (/^## 5\./.test(line)) { mode = null; continue; }
    if (/^## 6\./.test(line)) { mode = 'ac'; continue; }
    if (/^## [789]\./.test(line)) { mode = null; continue; }

    // ── Functional Requirements (§ 4) ─────────────────────────────────────────
    if (mode === 'fr') {
      // Sub-section heading: ### 4.1 Leave Request & Approval
      const secMatch = line.match(/^### (4\.\d+)\s+(.+)/);
      if (secMatch) {
        currentFR = { id: secMatch[1], title: secMatch[2].trim(), requirements: [] };
        sections.push(currentFR);
        continue;
      }

      // Table data row: | FR-xx | description | priority |
      if (currentFR && /^\| FR-/.test(line)) {
        const cols = line.split('|').map(c => c.trim()).filter(Boolean);
        if (cols.length >= 3) {
          currentFR.requirements.push({
            id:          cols[0],
            description: cols[1],
            priority:    cols[2],
          });
        }
      }
    }

    // ── Acceptance Criteria (§ 6) ─────────────────────────────────────────────
    if (mode === 'ac') {
      // Sub-section heading: ### Leave Request Flow
      const acMatch = line.match(/^### (.+)/);
      if (acMatch) {
        currentAC = acMatch[1].trim();
        acceptanceCriteria[currentAC] = [];
        continue;
      }

      // Bullet criterion: - **Given** ... **when** ... **then** ...
      if (currentAC && /^- /.test(line)) {
        const text = line
          .replace(/^- /, '')
          .replace(/\*\*/g, '')  // strip markdown bold markers
          .trim();
        if (text) acceptanceCriteria[currentAC].push(text);
      }
    }
  }

  return { sections, acceptanceCriteria };
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  // Validate PRD exists
  if (!fs.existsSync(PRD_PATH)) {
    console.error(`[error] PRD not found at: ${PRD_PATH}`);
    process.exit(1);
  }

  console.log('Reading PRD.md…');
  const { sections, acceptanceCriteria } = parsePRD(fs.readFileSync(PRD_PATH, 'utf8'));
  console.log(`  Found ${sections.length} FR sections`);
  console.log(`  Found ${Object.keys(acceptanceCriteria).length} AC groups`);

  const totalFRs = sections.reduce((n, s) => n + s.requirements.length, 0);
  const totalACs = Object.values(acceptanceCriteria).reduce((n, a) => n + a.length, 0);
  console.log(`  Found ${totalFRs} individual requirements`);
  console.log(`  Found ${totalACs} acceptance-criteria items\n`);

  // ticket-map accumulator — resume from existing file if present
  const mapPath = path.join(__dirname, '../ticket-map.json');
  let ticketMap = { createdAt: new Date().toISOString(), project: JIRA_PROJECT_KEY, baseUrl: JIRA_BASE_URL, epic: null, stories: {}, subtasks: [] };
  if (fs.existsSync(mapPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
      if (existing.epic) {
        ticketMap = existing;
        console.log(`Resuming from existing ticket-map.json (Epic: ${existing.epic.key})\n`);
      }
    } catch { /* corrupted — start fresh */ }
  }

  function browseUrl(key) {
    return `${JIRA_BASE_URL}/browse/${key}`;
  }

  // ── 1. Create Epic (skip if already recorded in ticket-map) ─────────────
  let epicKey;
  if (ticketMap.epic) {
    epicKey = ticketMap.epic.key;
    console.log(`Skipping Epic — reusing ${epicKey}\n`);
  } else {
    console.log('Creating Epic…');
    const epic = await createIssue({
      project:   { key: JIRA_PROJECT_KEY },
      issuetype: { name: ISSUE_TYPES.epic },
      summary:   'ELMS — Employee Leave Management System',
      description: adfDoc(
        adfParagraph(
          'Centralised leave management platform that replaces manual processes. ' +
          'Covers leave request workflows, balance accrual, team calendar, HR policy configuration, ' +
          'reporting & analytics, and third-party integrations. Source: PRD v1.0.'
        ),
        adfHeading('Functional Scope', 3),
        adfBulletList(sections.map(s => `${s.id} — ${s.title} (${s.requirements.length} requirements)`)),
      ),
    });
    epicKey = epic.key;
    ticketMap.epic = { key: epicKey, summary: 'ELMS — Employee Leave Management System', url: browseUrl(epicKey) };
    console.log(`\n  Epic: ${epicKey}\n`);
  }

  // ── 2. Create one Task per FR section (skip if already in ticket-map) ────
  console.log('Creating Tasks (Stories)…');
  const storyBySection = {};

  for (const sec of sections) {
    if (ticketMap.stories[sec.id]) {
      storyBySection[sec.id] = ticketMap.stories[sec.id].key;
      console.log(`  ~ ${ticketMap.stories[sec.id].key.padEnd(12)} [${sec.id}] ${sec.title} (existing)`);
      continue;
    }

    const story = await createIssue({
      project:   { key: JIRA_PROJECT_KEY },
      issuetype: { name: ISSUE_TYPES.story },
      summary:   `[${sec.id}] ${sec.title}`,
      parent:    { key: epicKey },
      description: adfDoc(
        adfParagraph(`Implements all functional requirements for the "${sec.title}" feature area of the ELMS.`),
        adfHeading('Requirements', 3),
        adfBulletList(sec.requirements.map(r => `${r.id} — ${r.description}  [${r.priority}]`)),
      ),
    });

    storyBySection[sec.id] = story.key;
    ticketMap.stories[sec.id] = {
      key:          story.key,
      title:        `[${sec.id}] ${sec.title}`,
      url:          browseUrl(story.key),
      epicKey,
      requirements: sec.requirements.map(r => ({ id: r.id, description: r.description, priority: r.priority })),
      subtasks:     [],
    };
  }

  // ── 3. Create Subtasks from Acceptance Criteria ───────────────────────────
  console.log('\nCreating Subtasks from Acceptance Criteria…');

  for (const [acGroup, criteria] of Object.entries(acceptanceCriteria)) {
    const sectionId = AC_TO_SECTION[acGroup];
    const parentKey = sectionId ? storyBySection[sectionId] : null;

    if (!parentKey) {
      console.warn(`  [skip] AC group "${acGroup}" — no story mapped for section "${sectionId}"`);
      continue;
    }

    // Skip AC groups whose subtasks were already created in a previous run
    const alreadyCreated = ticketMap.stories[sectionId].subtasks.filter(s => s.acGroup === acGroup);
    if (alreadyCreated.length === criteria.length) {
      console.log(`  ~ [${acGroup}] already created (${alreadyCreated.length} subtasks)`);
      continue;
    }

    console.log(`\n  [${acGroup}] → ${parentKey}`);

    for (const criterion of criteria) {
      const summary = criterion.length > 200 ? criterion.slice(0, 197) + '…' : criterion;

      const subtask = await createIssue({
        project:     { key: JIRA_PROJECT_KEY },
        issuetype:   { name: ISSUE_TYPES.subtask },
        summary:     `[AC] ${summary}`,
        parent:      { key: parentKey },
        description: adfDoc(
          adfHeading('Acceptance Criterion', 3),
          adfParagraph(criterion),
        ),
      });

      const entry = { key: subtask.key, url: browseUrl(subtask.key), acGroup, parentKey, parentSection: sectionId, criterion };
      ticketMap.subtasks.push(entry);
      ticketMap.stories[sectionId].subtasks.push({ key: subtask.key, url: browseUrl(subtask.key), acGroup, criterion });
    }
  }

  // ── Write ticket-map.json ─────────────────────────────────────────────────
  fs.writeFileSync(mapPath, JSON.stringify(ticketMap, null, 2), 'utf8');  // mapPath declared above
  console.log(`\nticket-map.json written → ${mapPath}`);

  // ── Print all ticket IDs ──────────────────────────────────────────────────
  const divider = '─'.repeat(60);
  console.log(`\n${divider}`);
  console.log('Ticket ID summary\n');
  console.log(`  EPIC    ${epicKey.padEnd(10)}  ELMS — Employee Leave Management System`);
  for (const sec of sections) {
    const sKey = storyBySection[sec.id];
    console.log(`  TASK    ${sKey.padEnd(10)}  [${sec.id}] ${sec.title}`);
    for (const st of ticketMap.stories[sec.id].subtasks) {
      console.log(`  SUBTASK ${st.key.padEnd(10)}  [AC:${st.acGroup}]`);
    }
  }
  console.log(divider);
  console.log(`\nTotal: 1 epic + ${sections.length} tasks + ${ticketMap.subtasks.length} subtasks = ${1 + sections.length + ticketMap.subtasks.length} tickets`);
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Minimal .env file loader — sets missing process.env keys only.
 * Does not override variables already set in the shell environment.
 */
function loadDotEnv(envPath) {
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const raw of content.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim();
      if (key && !process.env[key]) process.env[key] = val;
    }
  } catch {
    // .env absent — rely on real environment variables
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────

main().catch(err => {
  console.error('\n[fatal]', err.message);
  process.exit(1);
});
