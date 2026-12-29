#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDocument } from 'yaml';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const presetDir = join(repoRoot, 'presets');
const patchFile = join(repoRoot, 'patch', 'orchestrator.patch.yml');
const MARKER = '# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---';
const PRESET_IDS = [
  'orchestrator', 'architect', 'backend', 'database', 'explorer',
  'frontend', 'qa-browser', 'security', 'tester',
];
const ORDERS = {
  orchestrator: 10, architect: 11, backend: 12, database: 13,
  explorer: 14, frontend: 15, 'qa-browser': 16, security: 17, tester: 18,
};
const SPECIALIST_TOOLS = {
  architect: 'specialist_architect',
  backend: 'specialist_backend',
  database: 'specialist_database',
  explorer: 'specialist_explorer',
  frontend: 'specialist_frontend',
  'qa-browser': 'specialist_qa_browser',
  security: 'specialist_security',
  tester: 'specialist_tester',
};
const READ_ONLY_PRESETS = new Set(['architect', 'explorer', 'security', 'qa-browser']);
const SHELL_PRESETS = new Set(['backend', 'database', 'frontend', 'qa-browser', 'tester']);
const EDIT_PRESETS = new Set(['backend', 'database', 'frontend', 'tester']);
const LEGACY_KEYS = ['backgroundMode', 'enableRunInBackground', 'modelSelectionSettings'];
const C_DRIVE_RULE = 'DILARANG KERAS MEMBACA DAN MENGUBAH FILE SYSTEM OPERASI (C:) TANPA IJIN USER, WALAUPUN DI MODE FULL ACCESS. JIKA BERADA DI MODE FULL ACCESS DAN ADA OPTION UNTUK MENGUBAH FILE SYSTEM OPERASI (C:) HARUS MINTA IJIN USER DULU';
const ALLOWED_ORCHESTRATOR = [
  ...Object.values(SPECIALIST_TOOLS), 'list_agents', 'wait_agent', 'send_message',
];

const JsExprTag = {
  tag: 'tag:yaml.org,2002:js',
  identify: value => value !== null && typeof value === 'object' && typeof value.__jsExpr === 'string',
  resolve: source => ({ __jsExpr: source }),
};

const issues = [];
const check = (condition, message) => {
  if (!condition) issues.push(message);
};
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

function parseArgs(argv) {
  const result = {
    installed: false,
    dshHome: '',
    profile: '',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--installed') result.installed = true;
    else if (arg === '--dsh-home') {
      if (!argv[i + 1]) throw new Error('--dsh-home memerlukan sebuah path.');
      result.dshHome = argv[++i];
    } else if (arg.startsWith('--dsh-home=')) result.dshHome = arg.slice('--dsh-home='.length);
    else if (arg === '--profile') {
      if (!argv[i + 1]) throw new Error('--profile memerlukan nama profil.');
      result.profile = argv[++i];
    } else if (arg.startsWith('--profile=')) result.profile = arg.slice('--profile='.length);
    else if (arg === '--help' || arg === '-h') {
      console.log([
        'Validasi aset repo dan (opsional) profil DSH yang sudah terpasang.',
        '',
        'Pemakaian:',
        '  npm run validate',
        '  npm run validate -- --installed',
        '  npm run validate -- --installed --dsh-home "D:\\.dsh" --profile desktop',
        '  npm run validate -- --dsh-home "$DSH_HOME" --profile web',
        '',
        'Tanpa argumen, hanya aset repo yang diperiksa.',
      ].join('\n'));
      process.exit(0);
    } else {
      throw new Error(`Argumen tidak dikenal: ${arg}`);
    }
  }
  return result;
}

function loadYaml(file, label) {
  if (!existsSync(file)) {
    issues.push(`${label} tidak ditemukan: ${file}`);
    return null;
  }
  try {
    const document = parseDocument(readFileSync(file, 'utf8'), {
      schema: 'core',
      customTags: [JsExprTag],
      prettyErrors: true,
    });
    const all = [...document.errors, ...document.warnings];
    if (all.length > 0) {
      const first = all[0];
      throw new Error(first.message);
    }
    return document.toJS();
  } catch (error) {
    issues.push(`${label} gagal diparse: ${error.message}`);
    return null;
  }
}

let args;
try {
  args = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exit(1);
}

const checkInstalled = args.installed || Boolean(args.dshHome) || Boolean(args.profile);
const dshHome = args.dshHome || process.env.DSH_HOME?.trim() || join(homedir(), '.dsh');
const profileName = args.profile || process.env.DSH_PROFILE?.trim() || 'desktop';

// ── Preset files ─────────────────────────────────────────────────────────────
const presetRows = {};
const presetFiles = existsSync(presetDir)
  ? readdirSync(presetDir).filter(name => name.endsWith('.yml')).sort()
  : [];
check(
  equal(presetFiles, PRESET_IDS.map(id => `${id}.yml`).sort()),
  'File di folder presets/ harus tepat sembilan: ' + PRESET_IDS.map(id => `${id}.yml`).join(', '),
);

for (const id of PRESET_IDS) {
  const file = join(presetDir, `${id}.yml`);
  const parsed = loadYaml(file, `presets/${id}.yml`);
  if (parsed === null) continue;
  check(Array.isArray(parsed) && parsed.length === 1, `presets/${id}.yml harus berisi tepat satu baris deklarasi.`);
  const row = Array.isArray(parsed) ? parsed[0] : null;
  if (!row) continue;
  presetRows[id] = row;
  check(row.id === `preset-${id}`, `presets/${id}.yml: id baris salah.`);
  check(row.name === '@deepseek-ai/dsh-agent-preset', `presets/${id}.yml: name harus @deepseek-ai/dsh-agent-preset.`);
  check(row.config?.id === id, `presets/${id}.yml: config.id harus ${id}.`);
  check(row.config?.order === ORDERS[id], `presets/${id}.yml: config.order harus ${ORDERS[id]}.`);
  check(typeof row.config?.name === 'string' && row.config.name.length > 0, `presets/${id}.yml: config.name wajib ada.`);
  check(typeof row.config?.description === 'string' && row.config.description.length > 0, `presets/${id}.yml: config.description wajib ada.`);
  check(Array.isArray(row.config?.plugins) && row.config.plugins.length > 0, `presets/${id}.yml: config.plugins wajib berisi minimal satu plugin.`);
}

// ── Patch block ──────────────────────────────────────────────────────────────
let patchText = '';
if (!existsSync(patchFile)) {
  issues.push(`patch/orchestrator.patch.yml tidak ditemukan: ${patchFile}`);
} else {
  patchText = readFileSync(patchFile, 'utf8');
  check(patchText.startsWith(MARKER), 'patch/orchestrator.patch.yml harus diawali baris marker.');
}
const patches = patchText ? loadYaml(patchFile, 'patch/orchestrator.patch.yml') : null;
const topRows = [];
const insertedRows = [];
if (Array.isArray(patches)) {
  for (const row of patches) {
    if (row && typeof row === 'object' && Array.isArray(row.insert)) insertedRows.push(...row.insert);
    else if (row && typeof row === 'object' && typeof row.id === 'string') topRows.push(row);
  }
} else if (patches !== null) {
  issues.push('patch/orchestrator.patch.yml harus berupa array YAML.');
}

const topById = Object.fromEntries(topRows.map(row => [row.id, row]));
const insertedById = Object.fromEntries(insertedRows.filter(row => row?.id).map(row => [row.id, row]));
const topIds = topRows.map(row => row.id);
const insertedIds = insertedRows.map(row => row?.id).filter(Boolean);
check(new Set(topIds).size === topIds.length, 'Ada id baris top-level ganda di blok patch.');
check(new Set(insertedIds).size === insertedIds.length, 'Ada id baris insert ganda di blok patch.');
check(
  insertedIds.every(id => !topIds.includes(id)),
  'Ada id baris insert yang bertabrakan dengan id baris top-level.',
);
check(topIds.length === 5, `Blok patch harus berisi 5 baris override top-level, ditemukan ${topIds.length}.`);
check(insertedRows.length === 17, `Blok patch harus berisi 17 baris insert, ditemukan ${insertedRows.length}.`);

const expectedTop = {
  'agent-preset-registry': {
    name: '@deepseek-ai/dsh-agent-preset-registry',
    config: { default: 'orchestrator' },
  },
  subagent: {
    name: '@deepseek-ai/dsh-subagent',
    config: { maxActiveSubagents: 8 },
  },
  'subagent-spawn-in-process': {
    name: '@deepseek-ai/dsh-subagent-spawn-in-process',
    config: { providerName: 'spawn' },
  },
  'tool-subagent': {
    name: '@deepseek-ai/dsh-tool-subagent',
    disabled: false,
    config: {
      provider: 'spawn',
      toolName: 'orchestrator',
      agentPreset: 'orchestrator',
      maxDepth: 2,
      modelSelection: true,
    },
  },
  'tool-subagent-control': {
    name: '@deepseek-ai/dsh-tool-subagent-control',
    disabled: false,
    config: { interrupt: false },
  },
};
for (const [id, row] of Object.entries(expectedTop)) {
  check(equal(topById[id], { id, ...row }), `Baris override ${id} tidak sesuai ekspektasi.`);
}

// ── Inline presets and specialist tools ──────────────────────────────────────
const inlinePresets = insertedRows.filter(row => row?.name === '@deepseek-ai/dsh-agent-preset');
check(inlinePresets.length === 9, `Blok patch harus berisi 9 baris preset inline, ditemukan ${inlinePresets.length}.`);
for (const id of PRESET_IDS) {
  const inline = inlinePresets.find(row => row?.config?.id === id);
  check(Boolean(inline), `Preset inline ${id} tidak ditemukan di blok patch.`);
  if (inline) {
    check(
      equal(inline, presetRows[id]),
      `Preset inline ${id} berbeda dari presets/${id}.yml.`,
    );
  }
}

const toolRows = [
  ...(topById['tool-subagent'] ? [topById['tool-subagent']] : []),
  ...insertedRows.filter(row => row?.name === '@deepseek-ai/dsh-tool-subagent'),
];
const expectedToolNames = ['orchestrator', ...Object.values(SPECIALIST_TOOLS)].sort();
const actualToolNames = toolRows.map(row => row?.config?.toolName).filter(Boolean).sort();
check(toolRows.length === 9, `Harus ada 9 baris tool-subagent, ditemukan ${toolRows.length}.`);
check(equal(actualToolNames, expectedToolNames), 'Nama tool harus orchestrator + 8 specialist_* unik.');
for (const row of toolRows) {
  const config = row?.config ?? {};
  check(config.provider === 'spawn', `Tool ${config.toolName}: provider harus spawn.`);
  check(config.maxDepth === 2, `Tool ${config.toolName}: maxDepth harus 2.`);
  check(PRESET_IDS.includes(config.agentPreset), `Tool ${config.toolName}: agentPreset tidak dikenal.`);
  if (config.toolName === 'orchestrator') {
    check(config.agentPreset === 'orchestrator' && config.modelSelection === true, 'Tool orchestrator harus memakai agentPreset orchestrator dan modelSelection true.');
  } else {
    check(
      SPECIALIST_TOOLS[config.agentPreset] === config.toolName,
      `Tool ${config.toolName} tidak cocok dengan agentPreset ${config.agentPreset}.`,
    );
  }
}

const patchJson = JSON.stringify(patches);
for (const legacy of LEGACY_KEYS) {
  check(!patchJson.includes(`"${legacy}"`), `Kunci legacy ${legacy} tidak boleh ada di patch 0.4.0-rc.1.`);
}

// ── Preset role boundaries ───────────────────────────────────────────────────
for (const id of PRESET_IDS) {
  const row = presetRows[id];
  if (!row) continue;
  const plugins = Array.isArray(row.config?.plugins) ? row.config.plugins : [];
  const persona = plugins.find(plugin => plugin.name === '@deepseek-ai/dsh-persona');
  const registry = plugins.find(plugin => plugin.name === '@deepseek-ai/dsh-tool-registry-native');
  const fsTool = plugins.find(plugin => plugin.name === '@deepseek-ai/dsh-tool-fs');
  const allow = Array.isArray(registry?.config?.allow) ? registry.config.allow : [];

  check(typeof persona?.config?.prefix === 'string' && persona.config.prefix.trim().length > 40, `Preset ${id}: persona prefix wajib dan cukup deskriptif.`);
  check(
    typeof persona?.config?.prefix === 'string' && persona.config.prefix.includes(C_DRIVE_RULE),
    `Preset ${id}: aturan keselamatan C: wajib ada verbatim di persona.`,
  );
  check(Boolean(registry), `Preset ${id}: harus punya satu tool-registry-native.`);

  if (id === 'orchestrator') {
    check(
      plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-agent-instructions'),
      'Orchestrator: plugin agent-instructions wajib ada untuk memuat aturan workspace.',
    );
    const personaText = persona?.config?.prefix ?? '';
    for (const required of ['specialist_explorer', 'AGENTS.md', '.agents/AGENTS.md', 'Project rules relevant to you', 'Do not forward the entire file']) {
      check(personaText.includes(required), `Orchestrator: persona harus memuat aturan routing "${required}".`);
    }
    check(equal(allow, ALLOWED_ORCHESTRATOR), 'Orchestrator: allow list harus tepat specialist_* + list_agents/wait_agent/send_message.');
    check(!fsTool, 'Orchestrator: tidak boleh punya tool-fs.');
    for (const forbidden of ['read', 'write', 'edit', 'glob', 'grep', 'web_search', 'web_fetch', 'bash', 'pwsh']) {
      check(!allow.includes(forbidden), `Orchestrator: allow list tidak boleh memuat ${forbidden}.`);
    }
    continue;
  }

  check(
    !plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-agent-instructions'),
    `Preset ${id}: agent-instructions tidak boleh dipasang; spesialis hanya menerima slice aturan dari Orchestrator.`,
  );
  check(Boolean(fsTool), `Preset ${id}: tool-fs wajib ada.`);
  if (READ_ONLY_PRESETS.has(id)) {
    const fsCfg = fsTool?.config ?? {};
    check(fsCfg.read === true, `Preset ${id}: tool-fs.read harus true.`);
    check(fsCfg.write === false && fsCfg.edit === false && fsCfg.applyPatch === false, `Preset ${id}: tool-fs harus read-only.`);
    for (const forbidden of ['write', 'edit', 'apply_patch']) {
      check(!allow.includes(forbidden), `Preset ${id}: allow list tidak boleh memuat ${forbidden}.`);
    }
  } else {
    const fsCfg = fsTool?.config ?? {};
    check(fsCfg.read === true && fsCfg.write === true && fsCfg.edit === true && fsCfg.applyPatch === true, `Preset ${id}: tool-fs harus mengizinkan read/write/edit/apply_patch.`);
  }

  if (id === 'architect' || id === 'explorer' || id === 'security') {
    check(!allow.includes('bash') && !allow.includes('pwsh'), `Preset ${id}: tidak boleh punya akses shell.`);
  } else if (id === 'qa-browser') {
    check(allow.includes('bash') && allow.includes('pwsh'), 'QA Browser: allow list perlu bash dan pwsh lintas platform.');
    check(allow.includes('cua_run_code'), 'QA Browser: allow list perlu cua_run_code.');
    check(allow.includes('skill'), 'QA Browser: allow list perlu skill.');
    check(plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-tool-skill'), 'QA Browser: plugin tool-skill wajib ada.');
    check(plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-tool-fs-search'), 'QA Browser: plugin tool-fs-search wajib ada.');
  } else if (SHELL_PRESETS.has(id)) {
    check(allow.includes('bash') && allow.includes('pwsh'), `Preset ${id}: allow list perlu bash dan pwsh.`);
    const hasBash = plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-tool-bash');
    const hasPwsh = plugins.some(plugin => plugin.name === '@deepseek-ai/dsh-tool-pwsh');
    check(hasBash && hasPwsh, `Preset ${id}: plugin tool-bash dan tool-pwsh wajib ada.`);
  }

  if (EDIT_PRESETS.has(id)) {
    for (const required of ['write', 'edit', 'apply_patch']) {
      check(allow.includes(required), `Preset ${id}: allow list perlu ${required}.`);
    }
  }
  if (id === 'backend' || id === 'frontend') {
    check(allow.includes('lsp'), `Preset ${id}: allow list perlu entri lsp (walaupun paket LSP belum terpasang).`);
  }
  if (id === 'database' || id === 'tester') {
    check(!allow.includes('lsp'), `Preset ${id}: tidak perlu entri lsp.`);
  }

  for (const plugin of plugins) {
    if (plugin.id === 'tool-bash') {
      check(plugin.disabled?.__jsExpr === "process.platform === 'win32'", `Preset ${id}: tool-bash harus nonaktif di Windows.`);
    }
    if (plugin.id === 'tool-pwsh') {
      check(plugin.disabled?.__jsExpr === "process.platform !== 'win32'", `Preset ${id}: tool-pwsh harus nonaktif di non-Windows.`);
    }
    if (plugin.name === '@deepseek-ai/dsh-tool-fs-search') {
      check(plugin.config?.sampleOverCapGlobResults === false, `Preset ${id}: sampleOverCapGlobResults harus false.`);
    }
  }
}

// ── Optional: validate the installed profile ─────────────────────────────────
if (checkInstalled) {
  const installedPatch = join(dshHome, 'profiles', profileName, 'cordis.patch.yml');
  if (!existsSync(installedPatch)) {
    issues.push(`Profil terpasang tidak ditemukan: ${installedPatch}`);
  } else {
    const installedText = readFileSync(installedPatch, 'utf8');
    check(installedText.includes(MARKER), `Marker orchestrator tidak ditemukan di ${installedPatch}.`);
    const installed = loadYaml(installedPatch, `installed profile ${profileName}`);
    if (Array.isArray(installed)) {
      const installedTop = [];
      const installedInserted = [];
      for (const row of installed) {
        if (row && typeof row === 'object' && Array.isArray(row.insert)) installedInserted.push(...row.insert);
        else if (row && typeof row === 'object' && typeof row.id === 'string') installedTop.push(row);
      }
      const installedTopById = Object.fromEntries(installedTop.map(row => [row.id, row]));
      const installedTopIds = installedTop.map(row => row.id);
      const installedInsertedIds = installedInserted.map(row => row?.id).filter(Boolean);
      check(new Set(installedTopIds).size === installedTopIds.length, 'Profil terpasang: ada id baris top-level ganda.');
      check(new Set(installedInsertedIds).size === installedInsertedIds.length, 'Profil terpasang: ada id baris insert ganda.');
      check(
        installedInsertedIds.every(id => !installedTopIds.includes(id)),
        'Profil terpasang: ada id baris insert yang bertabrakan dengan baris top-level.',
      );

      for (const [id, expected] of Object.entries(expectedTop)) {
        check(
          equal(installedTopById[id], { id, ...expected }),
          `Profil terpasang: baris override ${id} tidak sesuai.`,
        );
      }
      for (const row of insertedRows) {
        if (!row?.id) continue;
        const matches = installedInserted.filter(item => item?.id === row.id);
        check(matches.length === 1, `Profil terpasang: baris insert ${row.id} harus muncul tepat satu kali.`);
        if (matches.length === 1) {
          check(equal(matches[0], row), `Profil terpasang: baris insert ${row.id} berbeda dari aset repo.`);
        }
      }
    } else if (installed !== null) {
      issues.push(`Profil terpasang bukan array YAML: ${installedPatch}`);
    }
  }

  for (const id of PRESET_IDS) {
    const mirror = join(dshHome, '.agent-presets', `${id}.yml`);
    if (!existsSync(mirror)) {
      issues.push(`Salinan preset tidak ditemukan: ${mirror}`);
      continue;
    }
    const parsed = loadYaml(mirror, `.agent-presets/${id}.yml`);
    if (parsed !== null) {
      check(
        Array.isArray(parsed) && parsed.length === 1 && equal(parsed[0], presetRows[id]),
        `.agent-presets/${id}.yml berbeda dari presets/${id}.yml.`,
      );
    }
  }
}

if (issues.length > 0) {
  console.error(`Validasi GAGAL (${issues.length} masalah):`);
  for (const issue of issues) console.error(`  - ${issue}`);
  process.exit(1);
}

console.log('Validasi berhasil.');
console.log(`  Preset      : ${PRESET_IDS.length}`);
console.log(`  Tool        : ${toolRows.length} (orchestrator + 8 specialist_*)`);
console.log(`  Baris patch : ${topRows.length} override + ${insertedRows.length} insert`);
if (checkInstalled) {
  console.log(`  Terpasang   : ${profileName} di ${dshHome}`);
}
