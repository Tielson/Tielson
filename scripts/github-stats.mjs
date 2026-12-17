// Coleta as estatísticas reais do perfil pela API GraphQL do GitHub.
// Com o GITHUB_TOKEN padrão da Action, entram só dados públicos.
// Com o segredo PROFILE_STATS_TOKEN (PAT com read:user e repo), entram também repositórios privados.

const API = 'https://api.github.com/graphql';

async function gql(token, query, variables) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme-stats' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(json.errors || json)}`);
  return json.data;
}

const Q_BASE = `query($login:String!){ user(login:$login){ createdAt
  contributionsCollection{ contributionCalendar{ totalContributions
    weeks{ contributionDays{ date weekday contributionCount contributionLevel } } } } } }`;

const Q_REPOS = `query($login:String!,$after:String){ user(login:$login){
  repositories(ownerAffiliations:OWNER,isFork:false,first:100,after:$after){
    pageInfo{ hasNextPage endCursor }
    nodes{ nameWithOwner isPrivate languages(first:12,orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } } } } }`;

const Q_YEAR = `query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
  contributionsCollection(from:$from,to:$to){ totalCommitContributions totalPullRequestContributions totalIssueContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`;

function longestStreak(days) {
  const today = new Date().toISOString().slice(0, 10);
  const sorted = [...new Map(days.map((d) => [d.date, d.contributionCount])).entries()]
    .filter(([d]) => d <= today)
    .sort(([a], [b]) => a.localeCompare(b));
  let best = 0;
  let run = 0;
  let prev = null;
  for (const [date, count] of sorted) {
    const consecutive = prev && Date.parse(date) - Date.parse(prev) === 86400000;
    run = count > 0 ? (consecutive && run > 0 ? run + 1 : 1) : 0;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

export async function fetchStats(login, token) {
  const base = await gql(token, Q_BASE, { login });
  if (!base.user) throw new Error(`Usuário ${login} não encontrado`);
  const createdAt = base.user.createdAt;

  // linguagens por bytes em repositórios próprios (sem forks e sem o repositório do perfil)
  const bytes = new Map();
  let includesPrivate = false;
  let after = null;
  do {
    const d = await gql(token, Q_REPOS, { login, after });
    const page = d.user.repositories;
    for (const repo of page.nodes) {
      if (repo.nameWithOwner.toLowerCase() === `${login}/${login}`.toLowerCase()) continue;
      if (repo.isPrivate) includesPrivate = true;
      for (const { size, node } of repo.languages.edges) {
        const cur = bytes.get(node.name) || { size: 0, color: node.color };
        cur.size += size;
        bytes.set(node.name, cur);
      }
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  const totalBytes = [...bytes.values()].reduce((a, b) => a + b.size, 0) || 1;
  const ranked = [...bytes.entries()].sort((a, b) => b[1].size - a[1].size);
  const top = ranked.slice(0, 6).map(([name, v]) => ({ name, color: v.color, pct: (v.size / totalBytes) * 100 }));
  const rest = ranked.slice(6).reduce((a, [, v]) => a + v.size, 0);
  if (rest > 0) top.push({ name: 'Outras', color: '#4A5675', pct: (rest / totalBytes) * 100 });

  // totais desde a criação da conta, um ano civil por consulta (limite da API)
  const now = new Date();
  const start = new Date(createdAt);
  const totals = { contributions: 0, commits: 0, pullRequests: 0, issues: 0, longestStreak: 0 };
  const days = [];
  for (let y = start.getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const from = y === start.getUTCFullYear() ? start : new Date(Date.UTC(y, 0, 1));
    const to = y === now.getUTCFullYear() ? now : new Date(Date.UTC(y, 11, 31, 23, 59, 59));
    const d = await gql(token, Q_YEAR, { login, from: from.toISOString(), to: to.toISOString() });
    const c = d.user.contributionsCollection;
    totals.contributions += c.contributionCalendar.totalContributions;
    totals.commits += c.totalCommitContributions;
    totals.pullRequests += c.totalPullRequestContributions;
    totals.issues += c.totalIssueContributions;
    for (const w of c.contributionCalendar.weeks) days.push(...w.contributionDays.filter((x) => x.date >= createdAt.slice(0, 10)));
  }
  totals.longestStreak = longestStreak(days);

  const cal = base.user.contributionsCollection.contributionCalendar;
  return {
    source: 'api',
    login,
    updatedAt: now.toISOString().slice(0, 10),
    since: createdAt.slice(0, 10),
    includesPrivate,
    totals,
    languages: { method: 'bytes', items: top },
    calendar: {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, weekday: d.weekday, count: d.contributionCount, level: d.contributionLevel }))),
    },
  };
}
