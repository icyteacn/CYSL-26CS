// 文件路径: /cysl-web/app-uniapp/utils/api.js
// 读取 canonical 后端：data/state.json（正式库）+ data/feed.json（公告/公开留痕兜底）
// 与网站/App 同一份数据（uni-app 团员端只读，不写正式库）
import { ref } from 'vue';

const REPO = 'icyteacn/CYSL-26CS';
const BRANCH = 'main';
export const SITE_URL = 'https://icyteacn.github.io/CYSL-26CS';
const SRC = p => [
  `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/${p}`,
  `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${p}`,
];

export const state = ref(null);   // {members,records,volunteers,projects,honors}
export const feed = ref(null);    // {notices,records,volunteers,schedule,...}
export const source = ref('');

const CK = 'cysl_state_v1', CF = 'cysl_feed_v1', CT = 'cysl_sync_t';

function req(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    uni.request({
      url, timeout, method: 'GET',
      success: r => (r.statusCode === 200 && r.data ? resolve(r.data) : reject(new Error('HTTP ' + r.statusCode))),
      fail: reject,
    });
  });
}
async function pull(path) {
  for (const u of SRC(path)) {
    try { return await req(u + '?t=' + Date.now()); } catch (e) { /* 下一源 */ }
  }
  return null;
}

export async function fetchAll(force = false) {
  if (state.value && feed.value && !force) return state.value;
  if (!state.value) {
    const cs = uni.getStorageSync(CK), cf = uni.getStorageSync(CF);
    if (cs) state.value = cs;
    if (cf) feed.value = cf;
    if (cs) source.value = 'cache';
  }
  const [s, f] = await Promise.all([pull('data/state.json'), pull('data/feed.json')]);
  if (s) { state.value = s; uni.setStorageSync(CK, s); }
  if (f) { feed.value = f; uni.setStorageSync(CF, f); }
  if (s || f) { source.value = 'live'; uni.setStorageSync(CT, Date.now()); }
  else if (state.value) source.value = 'offline';
  return state.value;
}
export function preload() { fetchAll().catch(() => {}); }

export const norm = v => (Array.isArray(v) ? v : []);

/** 公告：feed.notices 为主，兼容 items/feed/list */
export function feedItems() {
  const f = feed.value || {};
  const list = f.notices || f.items || f.feed || f.list || [];
  return Array.isArray(list) ? list : [];
}
/** 记录：state 优先，feed 兜底（当前 state.json 为空骨架时真实数据在 feed） */
export function recordsList() {
  const sr = norm(state.value && state.value.records);
  return sr.length ? sr : norm(feed.value && feed.value.records);
}
// 成员兜底：state.json 的 members 为空时，用网站同款脱敏名册（政治面貌+学号尾号，无真实姓名）
const ROSTER = [
  [50,'共青团员'],[51,'中共党员'],[52,'共青团员'],[53,'群众'],[55,'中共党员'],[56,'群众'],
  [57,'共青团员'],[58,'中共党员'],[59,'共青团员'],[60,'群众'],[61,'共青团员'],[62,'共青团员'],
  [63,'共青团员'],[64,'共青团员'],[65,'中共党员'],[66,'共青团员'],[67,'共青团员'],[68,'群众'],
  [69,'共青团员'],[70,'群众'],[71,'群众'],[72,'共青团员'],[73,'共青团员'],[74,'群众'],[75,'共青团员'],
  [77,'中共党员'],[77,'共青团员'],[78,'群众'],[79,'共青团员'],[80,'中共党员'],[81,'共青团员'],
  [82,'共青团员'],[84,'共青团员'],[85,'共青团员'],
];
export function membersList() {
  const s = norm(state.value && state.value.members);
  if (s.length) return s;
  return ROSTER.map(([tail, pol], i) => ({
    id: i + 1,
    name: (pol.includes('党员') ? '党员' : pol.includes('群众') ? '群众' : '团员') + tail,
    sid: String(tail), political: pol, role: '',
  }));
}
export function honorsList() { return norm(state.value && state.value.honors); }
// 立项兜底：feed/state 均无时用网站同款种子立项
const SEED_PROJECT = {
  id: 1, name: '"智慧留痕"——基于数字化平台的先进团支部建设维护体系构建',
  category: '组织建设', status: '进行中', progress: 30,
  target: '围绕"三会两制一课"制度落实，建成一套"低负担、全自动、强留痕"的团支部数字化建设维护体系：以"支部留痕"App与配套网页工作台为载体，实现活动留痕标准化、签到统计自动化、建设情况可视化、迎检材料一键生成。',
  plan: '分四阶段推进：体系搭建（9月）→ 全员应用（10-12月）→ 深化运行（次年3-5月）→ 总结推广（次年6月）。预期"三会两制一课"留痕覆盖率100%，形成数字化团支部建设SOP与可视化看板。',
  outcome: '',
};
export function projectsList() {
  const sp = norm(state.value && state.value.projects);
  if (sp.length) return sp;
  const fp = norm(feed.value && feed.value.projects);
  return fp.length ? fp : [SEED_PROJECT];
}
export function studyList() { return norm(feed.value && feed.value.study); }
export function scheduleList() { return norm(feed.value && feed.value.schedule); }
function volsList() {
  const sv = norm(state.value && state.value.volunteers);
  return sv.length ? sv : norm(feed.value && feed.value.volunteers);
}
export function volByMember() {
  const map = {};
  volsList().forEach(v => {
    const n = v.memberName || v.member || v.name || '';
    if (n) map[n] = (map[n] || 0) + (Number(v.hours) || 0);
  });
  return map;
}
export function volEntries() { return volsList(); }

export function cacheTime() {
  const t = uni.getStorageSync(CT);
  if (!t) return '';
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
export function dateText(x) {
  if (!x) return '';
  if (typeof x === 'number') { const d = new Date(x); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  return String(x).slice(0, 10);
}
