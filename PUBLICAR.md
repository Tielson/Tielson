# Como publicar o perfil Tielson/Tielson

## 1. Criar o repositório do perfil

1. No GitHub, crie o repositório **público** `Tielson/Tielson` (mesmo nome do usuário).
2. Envie todos os arquivos desta pasta, mantendo a estrutura:

```
README.md                         ← gerado, não edite à mão
PUBLICAR.md                       ← este guia
data/profile.json                 ← textos do perfil (fonte única)
data/stats.json                   ← estatísticas (a Action atualiza)
scripts/build.mjs                 ← gera os SVGs e o README
scripts/render.mjs                ← desenho de cada peça
scripts/svg-kit.mjs               ← cores, fontes e primitivas SVG
scripts/github-stats.mjs          ← consulta a API GraphQL do GitHub
.github/workflows/update-profile.yml
assets/                           ← 44 SVGs (desktop e versões -mobile)
```

```powershell
git init; git add .; git commit -m "feat: perfil do GitHub"; git branch -M main
```

```powershell
git remote add origin https://github.com/Tielson/Tielson.git; git push -u origin main
```

## 2. Ligar a atualização automática

- **Settings → Actions → General → Workflow permissions**: marque *Read and write permissions*.
- Rode a Action uma vez em **Actions → Atualizar perfil → Run workflow**. Depois ela roda todo dia às 06:17 (Brasília) e a cada push em `data/` ou `scripts/`.

### Incluir repositórios privados (opcional)

Sem configuração extra, a Action usa o `GITHUB_TOKEN`, que só enxerga dados públicos. Os números podem cair em relação aos atuais (gerados com acesso aos privados) e os SVGs passam a dizer "repositórios públicos".

Para manter os privados nas contas, crie um token clássico com os escopos `repo` e `read:user` e salve-o em **Settings → Secrets and variables → Actions** com o nome `PROFILE_STATS_TOKEN`. O token só é usado para ler a API; o commit continua sendo feito pelo bot da Action.

## 3. Editar o conteúdo

Edite `data/profile.json` e rode localmente (Node 20 ou mais novo, sem dependências):

```powershell
node scripts/build.mjs
```

Para buscar estatísticas reais na sua máquina:

```powershell
$env:GITHUB_TOKEN = gh auth token; node scripts/build.mjs --stats
```

Ícones de tecnologias: o mapa `TECH` em `scripts/build.mjs` liga cada nome ao slug do [Simple Icons](https://simpleicons.org). Tecnologia sem slug vira badge só com texto.

## Decisões de projeto

- **Celular**: cada peça larga tem uma versão `-mobile.svg`, trocada por `<picture media="(max-width: 600px)">`. Cards de projeto, entregas e estudos têm largura fixa e quebram linha sozinhos.
- **Sem JavaScript nem CSS externo**: as animações (digitação, cursor, linhas do editor, sinais do diagrama) vivem dentro de cada SVG. Quem ativa "reduzir movimento" no sistema vê a versão estática das animações CSS.
- **Profissional × estudo**: tecnologias em uso têm badge escuro; as em estudo têm rótulo âmbar `estudo` e cards com borda tracejada.
- **Dados reais**: métricas, linguagens e calendário vêm da API. As linguagens são medidas por volume de código nos seus repositórios, e por isso Ruby e Vue aparecem. O rótulo do gráfico diz o método.
- Os links (LinkedIn, Portfólio, GitHub, E-mail) são botões clicáveis no topo e no rodapé. Texto dentro de SVG não é clicável no GitHub.
