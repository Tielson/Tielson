#!/usr/bin/env node
// Gera assets/*.svg e README.md a partir de data/profile.json e data/stats.json.
//   node scripts/build.mjs           → só redesenha (usa data/stats.json)
//   node scripts/build.mjs --stats   → busca estatísticas na API do GitHub antes (precisa de GITHUB_TOKEN)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchStats } from './github-stats.mjs';
import * as R from './render.mjs';
import { slug } from './svg-kit.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(root, ...a);
const readJSON = async (f) => JSON.parse(await fs.readFile(P(f), 'utf8'));
const exists = (f) => fs.access(P(f)).then(() => true, () => false);

const profile = await readJSON('data/profile.json');
const login = process.env.PROFILE_LOGIN || profile.usuario;

// ── estatísticas ──
let stats = (await exists('data/stats.json')) ? await readJSON('data/stats.json') : null;
if (!stats) {
  // primeira execução: parte da captura registrada no perfil, sem inventar o que não foi medido
  const a = profile.atividade;
  stats = {
    source: 'snapshot', login, updatedAt: a.data_referencia, since: '2022-02-03', includesPrivate: false,
    totals: { contributions: a.contribuicoes_desde_2022_02_03, longestStreak: a.maior_sequencia_dias, commits: a.commits, pullRequests: a.pull_requests, issues: a.issues },
    languages: { method: 'rank', items: a.linguagens_por_commit.map((name) => ({ name })) },
    calendar: null,
  };
}
if (process.argv.includes('--stats')) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) console.warn('⚠ Sem GITHUB_TOKEN: mantendo data/stats.json.');
  else {
    try {
      stats = await fetchStats(login, token);
      console.log(`✓ Estatísticas de @${login} atualizadas (${stats.updatedAt}).`);
    } catch (e) {
      console.warn(`⚠ Falha ao consultar a API, mantendo os dados anteriores: ${e.message}`);
      if (stats.source === 'snapshot' && !(await exists('data/stats.json'))) process.exitCode = 1;
    }
  }
}
await fs.mkdir(P('data'), { recursive: true });
await fs.writeFile(P('data/stats.json'), JSON.stringify(stats, null, 2) + '\n');

// ── SVGs ──
const files = new Map();
const put = (f, svg) => files.set(f, svg);
const both = (base, fn) => { put(`${base}.svg`, fn(false)); put(`${base}-mobile.svg`, fn(true)); };

both('header', (m) => R.header(profile, m));
both('sobre', (m) => R.about(profile, m));
both('stats/metricas', (m) => R.metrics(stats, m));
both('stats/linguagens', (m) => R.languages(stats, m));
both('stats/calendario', (m) => R.calendar(stats, m));
both('contato', (m) => R.contact(profile, stats, m));

const sections = profile.secoes.map(([label, cmd], i) => ({ n: i + 1, label, cmd, base: `secoes/${String(i + 1).padStart(2, '0')}-${slug(label)}` }));
sections.forEach((s) => both(s.base, (m) => R.sectionBar(s.n, s.cmd, s.label, login.toLowerCase(), m)));

const entregas = R.deliveryCards(profile.destaques);
entregas.forEach((c) => put(`entregas/${c.file}.svg`, c.svg));
const projetos = R.projectCards(profile.projetos, profile.em_construcao);
projetos.forEach((c) => put(`projetos/${c.file}.svg`, c.svg));
const estudos = R.studyCards(profile.estudos);
estudos.forEach((c) => put(`estudos/${c.file}.svg`, c.svg));

const LINKS = { LinkedIn: 'linkedin', 'Portfólio': 'portfolio', GitHub: 'github', 'E-mail': 'email' };
const links = Object.entries(profile.links).filter(([, url]) => url).map(([label, url]) => ({ label, url, kind: LINKS[label] || 'portfolio' }));
links.forEach((l) => put(`links/${l.kind}.svg`, R.linkButton(l.kind, l.label)));

await fs.rm(P('assets'), { recursive: true, force: true });
for (const [f, svg] of files) {
  await fs.mkdir(path.dirname(P('assets', f)), { recursive: true });
  await fs.writeFile(P('assets', f), svg);
}

// ── README ──
// Badges de tecnologia: ícones oficiais do Simple Icons via shields.io. Sem slug = badge só com texto.
const TECH = {
  TypeScript: ['typescript', '3178C6'], JavaScript: ['javascript', 'F7DF1E'], SQL: [], PHP: ['php', '8892BF'],
  React: ['react', '61DAFB'], 'Next.js': ['nextdotjs', 'FFFFFF'], Vite: ['vite', 'A78BFA'], 'Tailwind CSS': ['tailwindcss', '38BDF8'],
  'shadcn/ui': ['shadcnui', 'FFFFFF'], 'TanStack Query': ['reactquery', 'FF4154'], 'React Hook Form': ['reacthookform', 'EC5990'], Zod: ['zod', '6E9CEB'],
  'Node.js': ['nodedotjs', '5FA04E'], NestJS: ['nestjs', 'E0234E'], Express: ['express', 'FFFFFF'], Laravel: ['laravel', 'FF2D20'],
  BullMQ: [], SSE: [], Stripe: ['stripe', '8B83FF'], 'Evolution API': [],
  PostgreSQL: ['postgresql', '699ECA'], MongoDB: ['mongodb', '47A248'], Redis: ['redis', 'FF4438'], Prisma: ['prisma', 'FFFFFF'],
  'Knex.js': ['knexdotjs', 'E16426'], Supabase: ['supabase', '3FCF8E'],
  Jest: ['jest', 'C21325'], 'React Testing Library': ['testinglibrary', 'E33332'], Playwright: ['playwright', '2EAD33'],
  Git: ['git', 'F05032'], Docker: ['docker', '2496ED'], Linux: ['linux', 'FCC624'], 'Azure DevOps': ['azuredevops', '2F8FEA'],
  'CI/CD': [], Coolify: ['coolify', '8C52FF'], Vercel: ['vercel', 'FFFFFF'],
};
const STUDY = {
  'C# e .NET': [['C#', ''], ['.NET', 'dotnet', 'A78BFA']],
  'MCP (Model Context Protocol)': [['MCP', 'modelcontextprotocol', 'FFFFFF']],
  'LangChain e LangGraph': [['LangChain', 'langchain', 'FFFFFF'], ['LangGraph', 'langgraph', 'FFFFFF']],
  'RAG e embeddings': [['RAG', ''], ['Embeddings', '']],
};
const shield = (t) => encodeURIComponent(t.replace(/-/g, '--').replace(/_/g, '__'));
const badge = (name) => {
  const [logo, color] = TECH[name] || [];
  const q = `style=flat-square${logo ? `&logo=${logo}&logoColor=${color}` : ''}`;
  return `<img src="https://img.shields.io/badge/${shield(name)}-0F1628?${q}" alt="${name}" height="22">`;
};
const studyBadge = ([name, logo, color]) =>
  `<img src="https://img.shields.io/badge/estudo-${shield(name)}-2A1F06?style=flat-square&labelColor=FBBF24${logo ? `&logo=${logo}&logoColor=${color || '1A1206'}` : ''}" alt="${name} (em estudo)" height="22">`;

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pic = (base, alt) => `<picture><source media="(max-width: 600px)" srcset="assets/${base}-mobile.svg"><img src="assets/${base}.svg" width="800" alt="${attr(alt)}"></picture>`;
const img = (f, alt) => `<img src="assets/${f}" alt="${attr(alt)}">`;
const linkRow = links.map((l) => `<a href="${l.url}">${img(`links/${l.kind}.svg`, l.label)}</a>`).join('\n');
const sec = (i) => `<p>${pic(sections[i].base, `${String(i + 1).padStart(2, '0')} · ${sections[i].label} — ${login.toLowerCase()}@github:~$ ${sections[i].cmd}`)}</p>`;
const cardLink = (c, f) => (c.url ? `<a href="${c.url}">${img(f, c.alt)}</a>` : img(f, c.alt));

const featured = projetos.filter((c) => c.kind === 'featured');
const wip = projetos.filter((c) => c.kind === 'wip');
const stackBlocks = Object.entries(profile.stack).map(([cat, list]) => `<p><b>${cat}</b><br>\n${list.map(badge).join('\n')}</p>`).join('\n');
const studyBlock = `<p><b>Em estudo</b><br>\n${Object.keys(profile.estudos).flatMap((k) => STUDY[k] || [[k, '']]).map(studyBadge).join('\n')}</p>`;

const readme = `<!--
  Este README é gerado por scripts/build.mjs.
  Para mudar textos, edite data/profile.json e rode: node scripts/build.mjs
  As estatísticas são atualizadas pela Action .github/workflows/update-profile.yml.
-->

<div align="center">
<p>${pic('header', `${profile.nome}, ${profile.titulo}. ${profile.local}. ${profile.bio}`)}</p>
<p>
${linkRow}
</p>
</div>

<div align="center">
${sec(0)}
<p>${pic('sobre', `${profile.sobre.join(' ')} Trajetória: ${Object.entries(profile.trajetoria).map(([k, v]) => `${k}, ${v}`).join('; ')}.`)}</p>
</div>

<div align="center">
${sec(1)}
<p>
${entregas.map((c) => img(`entregas/${c.file}.svg`, c.alt)).join('\n')}
</p>
</div>

<div align="center">
${sec(2)}
<p>
${featured.map((c) => cardLink(c, `projetos/${c.file}.svg`)).join('\n')}
</p>
</div>

<div align="center">
${sec(3)}
<p>
${wip.map((c) => cardLink(c, `projetos/${c.file}.svg`)).join('\n')}
</p>
</div>

<div align="center">
${sec(4)}
<p><sub>Badges escuros: tecnologias que uso no trabalho e nos meus projetos. Badges com o rótulo âmbar <b>estudo</b>: o que estou aprendendo agora.</sub></p>
${stackBlocks}
${studyBlock}
</div>

<div align="center">
${sec(5)}
<p>
${estudos.map((c) => img(`estudos/${c.file}.svg`, c.alt)).join('\n')}
</p>
</div>

<div align="center">
${sec(6)}
<p>${pic('stats/metricas', 'Métricas do GitHub')}</p>
<p>${pic('stats/linguagens', 'Linguagens mais usadas')}</p>
<p>${pic('stats/calendario', 'Calendário de contribuições')}</p>
<p><sub>Atualizado todos os dias por uma GitHub Action com dados da API GraphQL do GitHub.</sub></p>
</div>

<div align="center">
${sec(7)}
<p>${pic('contato', profile.contato)}</p>
<p>
${linkRow}
</p>
</div>
`;
await fs.writeFile(P('README.md'), readme);
console.log(`✓ ${files.size} SVGs em assets/ e README.md gerados.`);
