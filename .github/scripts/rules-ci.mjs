/* eslint-disable */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const GOVERNANCE_FILES = new Set([
  'README.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
  'AGENTS.md',
  'CLAUDE.md',
]);
const ALLOWED_FRONTMATTER = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
]);
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'dist', 'coverage']);
const RULE_NAME_PATTERN = /^[^\s/\\\u0000-\u001f]+$/u;
const RULE_FILENAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

const apiBase = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '');
const currentRepo = process.env.GITHUB_REPOSITORY || '';
const token = process.env.L10N_TOKEN || process.env.GITHUB_TOKEN || '';

const fail = (message) => {
  console.error(`rules-ci: ${message}`);
  process.exitCode = 1;
};

const parseFrontmatter = (text) => {
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) {
    return { error: '缺少 frontmatter' };
  }
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { error: 'frontmatter 未闭合' };
  const fields = {};
  let currentKey = null;
  for (const rawLine of match[1].split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const top = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(rawLine);
    if (top) {
      currentKey = top[1];
      if (!ALLOWED_FRONTMATTER.has(currentKey)) {
        return { error: `不允许的 frontmatter 字段 ${currentKey}` };
      }
      fields[currentKey] = top[2].trim().replace(/^['"]|['"]$/g, '');
      continue;
    }
    if (currentKey === 'metadata' || rawLine.startsWith(' ')) continue;
    return { error: `无法解析的 frontmatter 行：${rawLine.slice(0, 40)}` };
  }
  return { fields };
};

const walkMarkdown = (dir, root, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkMarkdown(path.join(dir, entry.name), root, out);
    } else if (
      entry.name.endsWith('.md') &&
      !GOVERNANCE_FILES.has(entry.name) &&
      !entry.name.startsWith('.')
    ) {
      out.push(path.relative(root, path.join(dir, entry.name)).split(path.sep).join('/'));
    }
  }
  return out;
};

const validateLocal = (root = process.cwd()) => {
  const files = walkMarkdown(root, root).sort();
  const errors = [];
  const names = new Map();
  for (const rel of files) {
    const abs = path.join(root, rel);
    const base = path.basename(rel);
    const text = fs.readFileSync(abs, 'utf8');
    if (!RULE_FILENAME_PATTERN.test(base)) {
      errors.push(`${rel}: 规则文件名必须是英文 kebab-case（${base}）`);
    }
    if (Buffer.byteLength(text, 'utf8') > 25 * 1024) {
      errors.push(`${rel}: 超过 25 KB`);
    }
    const parsed = parseFrontmatter(text);
    if (parsed.error) {
      errors.push(`${rel}: ${parsed.error}`);
      continue;
    }
    const { name, description } = parsed.fields;
    if (!name) errors.push(`${rel}: 缺少 name`);
    else if (!RULE_NAME_PATTERN.test(name) || name.length > 64) {
      errors.push(`${rel}: name 必须为不含空白、路径分隔符和控制字符的唯一名称（允许中文）`);
    } else if (names.has(name)) {
      errors.push(`${rel}: name 与 ${names.get(name)} 重复：${name}`);
    } else {
      names.set(name, rel);
    }
    if (!description) errors.push(`${rel}: 缺少 description`);
    else if (description.length > 1024) errors.push(`${rel}: description 超过 1024 字`);
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/.test(text)) {
      errors.push(`${rel}: 疑似包含私钥或访问令牌`);
    }
  }
  return { files, errors };
};

const runCheck = () => {
  const { files, errors } = validateLocal();
  if (files.length === 0) {
    fail('未找到规则 Markdown 文件');
    return;
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(`rules-ci: ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`rules-ci check passed (${files.length} rule files)`);
};

const github = async (route, { anonymousFallback = false } = {}) => {
  const doFetch = async (auth) => {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'uilo-rules-ci',
    };
    if (auth) headers.Authorization = `Bearer ${auth}`;
    return fetch(`${apiBase}${route}`, { headers });
  };
  let response = await doFetch(token);
  if (!response.ok && anonymousFallback && token && [401, 403, 404].includes(response.status)) {
    response = await doFetch('');
  }
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${route} 失败：${response.status} ${body.slice(0, 200)}`);
  }
  return response.json();
};

const getEvent = () => {
  const file = process.env.GITHUB_EVENT_PATH;
  if (!file || !fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};

const loadConfig = (root = process.cwd()) => {
  const file = path.join(root, '.github', 'rules-ci.json');
  if (!fs.existsSync(file)) {
    throw new Error('缺少 .github/rules-ci.json');
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};

const getPrNumber = (event) => event?.pull_request?.number ?? event?.number ?? null;

const listPrFiles = async (repo, number) => {
  const files = [];
  for (let page = 1; ; page += 1) {
    const batch = await github(`/repos/${repo}/pulls/${number}/files?per_page=100&page=${page}`);
    files.push(...batch);
    if (batch.length < 100) break;
  }
  return files;
};

const isRuleFile = (filename) => {
  if (!filename.endsWith('.md')) return false;
  if (filename.startsWith('.github/')) return false;
  return !GOVERNANCE_FILES.has(path.posix.basename(filename));
};

const changedRuleFiles = async (repo, number) =>
  (await listPrFiles(repo, number)).map((file) => file.filename).filter(isRuleFile);

const extractChangeId = (text) => {
  const match = /Change-Id:\s*([A-Za-z0-9._:-]+)/i.exec(text || '');
  return match ? match[1] : null;
};

const canonicalPaths = (paths, aliases = {}) =>
  [...new Set(paths.map((item) => aliases[item] ?? item))].sort();

const prContainsChangeId = async (repo, pr, changeId) => {
  if (`${pr.title ?? ''}\n${pr.body ?? ''}`.includes(changeId)) return true;
  const commits = await github(`/repos/${repo}/pulls/${pr.number}/commits?per_page=100`, {
    anonymousFallback: true,
  });
  return commits.some((item) => String(item.commit?.message ?? '').includes(changeId));
};

const peerConfigAliases = async (peerRepo, ref) => {
  try {
    const route = `/repos/${peerRepo}/contents/.github/rules-ci.json?ref=${encodeURIComponent(ref)}`;
    const payload = await github(route, { anonymousFallback: true });
    const content = Buffer.from(payload.content ?? '', 'base64').toString('utf8');
    const peerConfig = JSON.parse(content);
    return {
      locale: peerConfig.locale,
      aliases: peerConfig.pathAliases?.[peerConfig.locale] ?? {},
    };
  } catch {
    return { locale: null, aliases: {} };
  }
};

const findExplicitPeerPrs = (text, peerRepo) => {
  const numbers = new Set();
  const escaped = peerRepo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`github\\.com/${escaped}/pull/(\\d+)|Paired-With:\\s*${escaped}#(\\d+)`, 'gi');
  for (const match of String(text ?? '').matchAll(regex)) {
    numbers.add(Number(match[1] ?? match[2]));
  }
  return [...numbers];
};

const findPeerPrsBySearch = async (peerRepo, changeId) => {
  const query = encodeURIComponent(`repo:${peerRepo} is:pr "${changeId}"`);
  const result = await github(`/search/issues?q=${query}&per_page=20`, {
    anonymousFallback: true,
  });
  return (result.items ?? [])
    .filter((item) => item.pull_request)
    .map((item) => item.number);
};

const runDco = async () => {
  const event = getEvent();
  const number = getPrNumber(event);
  if (!currentRepo || !number) {
    console.log('rules-ci dco skipped (非 PR 事件)');
    return;
  }
  const commits = [];
  for (let page = 1; ; page += 1) {
    const batch = await github(`/repos/${currentRepo}/pulls/${number}/commits?per_page=100&page=${page}`);
    commits.push(...batch);
    if (batch.length < 100) break;
  }
  const missing = [];
  for (const item of commits) {
    if ((item.parents ?? []).length > 1) continue;
    const message = String(item.commit?.message ?? '');
    if (!/^Signed-off-by:\s+.+\s+<[^>]+>$/m.test(message)) {
      missing.push(item.sha.slice(0, 12));
    }
  }
  if (missing.length > 0) {
    fail(`以下提交缺少 DCO Signed-off-by：${missing.join(', ')}`);
    return;
  }
  console.log(`rules-ci dco passed (${commits.length} commits)`);
};

const runPaired = async (root = process.cwd()) => {
  const event = getEvent();
  const number = getPrNumber(event);
  if (!currentRepo || !number) {
    console.log('rules-ci paired skipped (非 PR 事件)');
    return;
  }
  const config = loadConfig(root);
  const currentLocale = config.locale;
  const peers = (config.locales ?? []).filter(
    (item) => item.repo && item.repo !== currentRepo && item.enabled !== false,
  );
  if (peers.length === 0) {
    console.log(`rules-ci paired passed (single active locale: ${currentLocale})`);
    return;
  }
  const currentPr = event.pull_request ?? {};
  const currentFiles = await changedRuleFiles(currentRepo, number);
  if (currentFiles.length === 0) {
    console.log('rules-ci paired skipped (本 PR 未修改规则文件)');
    return;
  }
  const changeId = extractChangeId(currentPr.body);
  if (!changeId) {
    fail('修改公开规则文件时 PR 正文必须提供 Change-Id: <id>');
    return;
  }
  const currentAliases = config.pathAliases?.[currentLocale] ?? {};
  const currentCanonical = canonicalPaths(currentFiles, currentAliases);
  const errors = [];
  for (const peer of peers) {
    let candidateNumbers = findExplicitPeerPrs(currentPr.body, peer.repo);
    if (candidateNumbers.length === 0) {
      candidateNumbers = await findPeerPrsBySearch(peer.repo, changeId);
    }
    let paired = null;
    for (const candidateNumber of new Set(candidateNumbers)) {
      const pr = await github(`/repos/${peer.repo}/pulls/${candidateNumber}`, {
        anonymousFallback: true,
      });
      if (!(await prContainsChangeId(peer.repo, pr, changeId))) continue;
      if (pr.state === 'closed' && !pr.merged_at) continue;
      paired = pr;
      break;
    }
    if (!paired) {
      errors.push(
        `缺少 ${peer.locale || peer.repo}（${peer.repo}）配对 PR；请使用相同 Change-Id: ${changeId} 关联`,
      );
      continue;
    }
    const peerAliases = await peerConfigAliases(peer.repo, paired.head.sha);
    const peerFiles = (await listPrFiles(peer.repo, paired.number))
      .map((file) => file.filename)
      .filter(isRuleFile);
    const peerCanonical = canonicalPaths(peerFiles, peerAliases.aliases);
    if (JSON.stringify(currentCanonical) !== JSON.stringify(peerCanonical)) {
      errors.push(
        `${peer.repo}#${paired.number} 规则文件集合不一致：当前=${currentCanonical.join(',')} 对侧=${peerCanonical.join(',')}`,
      );
      continue;
    }
    console.log(
      `rules-ci paired ok: ${currentRepo}#${number} ↔ ${peer.repo}#${paired.number} (${paired.state}${paired.merged_at ? '/merged' : ''})`,
    );
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(`rules-ci: ${error}`);
    process.exitCode = 1;
  }
};

const main = async () => {
  const command = process.argv[2] || 'check';
  if (command === 'check') return runCheck();
  if (command === 'dco') return runDco();
  if (command === 'paired') return runPaired();
  fail(`未知命令：${command}`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((error) => {
    fail(error instanceof Error ? error.message : String(error));
  });
}

export { canonicalPaths, extractChangeId, parseFrontmatter, validateLocal };
