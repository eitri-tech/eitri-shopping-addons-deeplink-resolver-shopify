# Plano: links `https://` e links curtos no deeplink resolver Shopify

Estado: **implementado na branch `feat/links-http` (versões 1.2.0 e 1.3.0), não publicado e não testado no aparelho**. Escrito em 14/12/2026, a partir da configuração de deeplinks da Pink Cheeks (ESS-2167). A seção 5 (links curtos) foi pedida pela equipe que cria os deeplinks, no mesmo dia. Decisões tomadas na seção 13; estrutura que ficou na seção 9; diferenças em relação ao resolver VTEX e pendência de atribuição na seção 14.

## Andamento

| Commit | Versão | O que entrou |
| --- | --- | --- |
| `a6a308a` | 1.2.0 | links `https://` (seção 3), `deeplinkMap` (seção 4), links curtos (seção 5), navegador do app (seção 6), correções (seção 7), testes (seção 9), README pt/en |
| `53b4a9d` | 1.2.0 | ajustes da revisão: exemplo `://ritual` no `deeplinkMap`, `/collections/vendors` e `/collections/types` no navegador do app, handle de `collection/` e `category/` decodificado |
| `0badc5e` | 1.3.0 | dependências (seção 8) e `Window` → `Page` |

| Seção | Estado |
| --- | --- |
| 1. Problema | **feito** (`a6a308a`) |
| 2. Contrato com os apps | **feito**: "conferir" preenchidos (14/12/2026) |
| 3. URLs `https://` | **feito** (`a6a308a`, `53b4a9d`) |
| 4. `deeplinkMap` | **feito** (`a6a308a`, `53b4a9d`) |
| 5. Links curtos | **feito** (`a6a308a`) |
| 6. Navegador sem voltar ao app | **feito**: navegador do app (`a6a308a`) |
| 7. Correções junto | **feito** (`a6a308a`, `53b4a9d`); falta confirmar no aparelho o último item |
| 8. Dependências | **feito** (`0badc5e`) |
| 9. Estrutura do código | **feito** (`a6a308a`, `53b4a9d`) |
| 10. Versionamento e publicação | versões e README **feitos**; **publicação pendente** (manual) |
| 11. Testes | testes unitários **feitos** (185, `node --test`); **teste no aparelho pendente** |
| 12. Fora deste plano | não iniciado |
| 14.1 Fallback (VTEX: navegador externo) | decidido (navegador do app); rever só nos casos da seção 14.1 |
| 14.2 Atribuição | **pendente**, executar se alguma marca Shopify usar Adjust, Insider ou Awin, ou pedir as UTMs no pedido |

## 1. Problema

O resolver só funciona com links de esquema próprio (`<esquema>://product/slug/...`). Quando recebe um link `https://` (App Link no Android, Universal Link no iOS), ele não navega e o app fica na home.

Evidência no código atual (`main`, `fe4f54b`):

- `src/views/Home.jsx` (`processStartParams`): `deeplink` que começa com `http` ou `www` vai para `resolveDeeplinkStartParams`.
- `src/services/DeeplinkResolver.js` (`resolveDeeplinkPath`): o corpo é só `closeEitriApp()`.
- `src/services/DeeplinkResolver.js` (`resolveDeeplinkStartParams`): chama `resolveUtmParamsByQueryString` e `saveUtmParams` sem importar. Hoje o `ReferenceError` é capturado pelo `try` e os UTMs dos links `https://` são perdidos.
- O README descreve `deeplink.deeplinkMap`, mas nenhum arquivo lê essa chave.
- `src/services/UriDeeplinkSchemeResolver.js` (`search/`): o termo chega com `%20` (não é decodificado).
- `src/services/UriDeeplinkSchemeResolver.js` (`account/`): `account/<tela>` manda `{ page: '<tela>' }`, mas os apps de conta leem `route`. Na PKC, `pinkcheeks://account/Wishlist` abre a conta, não os Favoritos (testado em 14/12/2026).
- Telas que não têm formato próprio (Favoritos, Meus pedidos, landing page) só abrem por `<esquema>://app/<slug-do-eitri-app>?route=...`, com o slug da marca no link.

**Feito** (`a6a308a`): todos os itens acima foram resolvidos (seções 3 a 7).

Afeta todas as aplicações licenciadas no Matrix (DLK/Sawary, RenovaBe, Pink Cheeks).

## 2. Contrato com os apps das marcas

O resolver abre os apps pelos aliases `home`, `pdp`, `cart` e `account` (`NavigationService.js`). Parâmetros que os apps já aceitam (conferido no código das marcas em 14/12/2026):

| Destino | `initParams` | PKC | DLK | Sawary | RenovaBe |
| --- | --- | --- | --- | --- | --- |
| PDP | `{ handle }` ou `{ id }` (gid), `variantId` opcional | `pdp/src/views/Home.tsx:32` (`handle`, `id`, `variantId`; `variantId` número ou gid, `services/productCms.ts:3-10`) | só `handle`, sem `variantId` (`pdp/src/views/Home.tsx:69-80`) | `handle`, `id` (gid), sem `variantId` (`pdp/src/views/Home.tsx:56-63`) | `handle` e `variantId` (número ou gid), sem `id` (`renovabe-pdp/src/views/Home.tsx:93-95`, `:40-46`) |
| Catálogo | `{ route: 'ProductCatalog', params: { type: 'collection', handle } }` | `home/src/views/Home.tsx` (só `Categories`, `ProductCatalog`, `Search`, `LandingPage`) | `processDeepLink` (qualquer rota) | `processDeepLink` (qualquer rota) | `Home.tsx:47` (qualquer rota) |
| Busca | `{ route: 'Search', params: { type: 'search', query } }` | `Search.tsx` lê `state.params.query` | lê `state.params`; o termo tem de vir em `query` (`Search.tsx:20-27`) | lê `state.params`, termo em `query`; a caixa de busca não vem preenchida (`Search.tsx:20-24`) | lê `state.params`; a caixa de busca não vem preenchida (`Search.tsx:13-17`) |
| Categorias | `{ route: 'Categories' }` | sim | sim (`Categories.tsx`) | sim (`Categories.tsx`) | sim (`Categories.tsx`) |
| Landing page | `{ route: 'LandingPage', landingPageName, title? }` | sim (`LandingPage.tsx` lê `state.params`) | **não tem a tela** | **não tem a tela** | **não tem a tela** |
| Sacola | `{}` | sem parâmetros | — | — | — |
| Conta | `{ route? }` | só `Wishlist` e `Orders` (`account/src/views/Home.tsx:24`); sem login, `Orders` pede login | qualquer rota, **só depois do login** (`Home.tsx:40`) | **não navega por `route`** (lê os parâmetros só para o tracking, `Home.tsx:50`); não tem tela `Wishlist` | **não lê parâmetros** (abre a conta) |

Nenhuma marca lê o `page` que o resolver manda hoje em `account/<tela>`, então trocar por `route` não quebra ninguém.

Antes de publicar, preencher os "conferir" da tabela. O resolver não deve mandar parâmetros novos que algum app trate de forma errada.

**Feito** (14/12/2026, leitura do código das quatro marcas; DLK = `eitri-shopping-dlk-shopify-*`): tabela preenchida. DLK, Sawary e RenovaBe navegam para qualquer `route`, sem lista permitida, então uma rota sem tela (ex.: `LandingPage`) abre uma tela vazia. Nenhuma sacola lê parâmetros.

## 3. URLs `https://` a tratar

Formatos de URL da loja Shopify (exemplos reais da Pink Cheeks, do `sitemap.xml`). Na ordem em que o resolver testa:

**Feito** (`a6a308a`; `/collections/vendors` e `/collections/types` em `53b4a9d`). Código: `src/services/ShopifyUrlResolver.js` e `src/services/Destination.js`.

| # | URL | Ação |
| --- | --- | --- |
| 1 | ~~Host diferente da loja~~ | **não conferido** (seção 13, item 6): o caminho é lido com qualquer host |
| 2 | Caminho que casa com `deeplink.deeplinkMap` do Remote Config | `slug` + `params`, ou `forceWeb` (seção 4) |
| 3 | `/products/<handle>` e `/products/<handle>?variant=<id>` | `openProduct({ handle, variantId })` |
| 4 | `/collections/<c>/products/<handle>` | igual ao 3 |
| 5 | `/collections/all` | catálogo de busca vazia (`{ type: 'search', query: '' }`) (seção 13, item 1) |
| 6 | `/collections/<handle>` | `openHome({ route: 'ProductCatalog', params: { type: 'collection', handle } })`. `/collections/vendors?q=` e `/collections/types?q=` são filtros da loja, não coleções: vão para o navegador do app (linha 12) |
| 7 | `/search?q=<termo>` | `openHome({ route: 'Search', params: { type: 'search', query } })`, com `+` → espaço e `decodeURIComponent` |
| 8 | `/cart` | `openCart({})` |
| 9 | `/account` e `/account/login` | `openAccount({})` |
| 10 | `/account/orders` | mesmo destino de `<esquema>://account/orders` (seção 5) |
| 11 | `/` | `Eitri.exposedApis.appState.goHome()` (com `skipHomePageDeeplinkProcessing: true` o nativo nem chama o resolver) |
| 12 | Qualquer outro caminho (`/pages/...`, `/blogs/...`, `/policies/...`, `/checkouts/...`, `/cart/c/...`, `/account/orders/<id>`, `/orders/<token>/...`, `/discount/...`, `/a/...`, `/tools/...`) | abrir no navegador do app (seção 6) |

Regras de leitura da URL:

- Ignorar `www.`, barra final, `#fragmento` e prefixo de idioma de duas letras (`/en/products/...`) se a loja usar Shopify Markets.
- O `handle` é decodificado (`decodeURIComponent`) e validado: só `[a-z0-9-]` depois de decodificar; senão vai para o navegador.
- `variant` só entra se for número, e é repassado como número (seção 13, item 4).
- `/cart/<variante>:<qtd>,...` (permalink de carrinho) e `/discount/<CODIGO>?redirect=<caminho>` ficam no navegador nesta versão. Registrar como evolução (aplicar o cupom no carrinho e seguir o `redirect`).

## 4. `deeplinkMap` (Remote Config)

Mesma semântica do resolver Deco (`eitri-shopping-addons-deeplink-resolver-deco/src/services/DeeplinkResolver.js`, `resolveDeeplinkFromRemoteConfig`), para as marcas usarem o mesmo formato:

**Feito** (`a6a308a`; exemplo `://ritual` em `53b4a9d`). Código: `src/services/DeeplinkMap.js`. Diferença do Deco: `path` vazio e entradas malformadas são ignorados.

```json
{ "deeplink": { "deeplinkMap": [
  { "path": ["/pages/onde-encontrar"], "forceWeb": true },
  { "path": ["/collections/kits"], "slug": "home", "params": { "route": "ProductCatalog", "params": { "type": "collection", "handle": "kits" } } },
  { "path": ["://ritual"], "slug": "eitri-shopping-pink-cheeks-ritual", "params": { "route": "Ritual" } }
] } }
```

- Casamento por substring no caminho (`deeplink.indexOf(path) > -1`); o primeiro que casa vence.
- `forceWeb: true` abre o próprio link no navegador; `forceWeb: "<url>"` abre a URL.
- `{ slug, params }` abre o Eitri-app com `{ deeplink, ...params }`.
- Vale para links `https://` e de esquema próprio (no esquema próprio o caminho não começa com `/`; documentado no README). Para um atalho de esquema próprio, o trecho começa com `://` (`://ritual`): `ritual` sozinho também casaria com `/products/kit-ritual-...`.
- É o lugar dos **atalhos exclusivos de uma marca** (ex.: `pinkcheeks://ritual`, terceira entrada do exemplo). Eles não entram no vocabulário fixo da seção 5, porque as outras marcas não têm a tela.

Leitura do Remote Config: o `App` do `eitri-shopping-shopify-shared` **não** expõe `configs` (`src/services/App.ts` só tem `configure`, `setStatusBarColor` e `startClarity`). Ler com `Eitri.environment.getRemoteConfigs()` uma vez, em `Home.jsx`, e passar adiante. **Feito** (`a6a308a`): o método existe desde o bifrost 4.7.0 (o shopify-shared usa) e no 6.0.0.

## 5. Links curtos de esquema próprio

**Feito** (`a6a308a`). Código: `src/services/ShortLinks.js`; documentado no README (pt e en).

Pedido da equipe que cria os deeplinks: trocar `<esquema>://app/<slug-do-eitri-app>?route=<Rota>` por links curtos, no formato `<esquema>://<área>/<tela>`. Exemplo: em vez de `pinkcheeks://app/eitri-shopping-pink-cheeks-account?route=Wishlist`, `pinkcheeks://account/favorites`.

Decisões:

- **Nomes em inglês** (`favorites`, `orders`, `categories`, `landingpage`).
- **Vocabulário fixo, igual para todas as marcas.** O link usa a área (`account`, `landingpage`...), nunca o slug do Eitri-App da marca. O resolver traduz para o alias genérico (`home`, `pdp`, `cart`, `account`) e para a rota do app. Assim o link não depende de nomes internos: se uma tela mudar de nome ou de app, muda só a tabela do resolver.
- **Os formatos atuais continuam**: `product/slug/<handle>`, `product/id/<id>`, `collection/<handle>`, `category/<handle>`, `search/<termo>`, `cart`, `home`, `webview/[inapp/]<url>`.
- **`app/<slug>?chave=valor` continua** como saída para o que o vocabulário não cobre. A RenovaBe pode já usar (o formato foi criado para ela).

Vocabulário novo:

| Link | Abre | `initParams` |
| --- | --- | --- |
| `<esquema>://account` | `account` | `{}` (perfil ou login) |
| `<esquema>://account/favorites` | `account` | `{ route: 'Wishlist' }` |
| `<esquema>://account/orders` | `account` | `{ route: 'Orders' }` |
| `<esquema>://categories` | `home` | `{ route: 'Categories' }` |
| `<esquema>://landingpage/<nome>` | `home` | `{ route: 'LandingPage', landingPageName: '<nome>' }` |
| `<esquema>://landingpage/<nome>?title=<título>` | `home` | igual, com `title` |

Regras:

- A área e a tela são comparadas sem diferenciar maiúsculas e sem a barra final (`account/Favorites/` = `account/favorites`). O `<nome>` da landing page é decodificado (`decodeURIComponent`) e mantido como veio.
- `account/<tela>` com tela fora da tabela abre a conta sem rota (`{}`), como `account`. Não repassar a tela desconhecida como `route`: a DLK navega para qualquer rota e abriria uma tela inexistente.
- A query string dos links curtos só alimenta os UTMs, exceto onde a tabela diz (`title` da landing page).
- A tabela fica num objeto só (`SHORT_LINKS` em `src/services/ShortLinks.js`), lido pelo `Destination.js` antes dos formatos atuais (o `UriDeeplinkSchemeResolver.js` foi absorvido, seção 9). O `/account/orders` dos links `https://` (seção 3) usa a mesma tabela.
- Telas exclusivas de uma marca vão no `deeplinkMap` (seção 4), não aqui.

Onde cada marca fica (seção 2):

- **PKC:** tudo funciona (a home aceita `Categories` e `LandingPage`; a conta, `Wishlist` e `Orders`).
- **DLK:** `favorites` e `orders` só depois do login (o app de conta só navega para a rota com a cliente logada); `landingpage` não tem tela.
- **Sawary e RenovaBe:** a conta ignora `route`, então `favorites` e `orders` abrem a conta. A Sawary também não tem tela `Wishlist`. Precisa de mudança nos apps dessas marcas para funcionar.

Documentar a tabela no README (pt e en), com exemplos. **Feito** (`a6a308a`).

## 6. Abrir no navegador sem voltar para o app

Com o domínio verificado e `paths: ["*"]` (o cadastro da Shopify não aceita lista de caminhos), abrir `https://<loja>/pages/x` no navegador externo pode cair de novo no app, em loop. Opções:

1. `Eitri.openBrowser({ url, inApp: true })`: webview dentro do app, sem passar pelo sistema. Recomendado para páginas, blog, políticas e status de pedido.
2. Navegador externo com o redirecionador que o resolver Deco usa no Android (`openRedirectLinkBrowser`, `faststore-cms.s3.../redirect.html?link=<base64>`). Usar só se a página precisar do navegador do sistema (ex.: login de terceiros).

Decidir a opção padrão e manter `forceWeb` para os casos especiais.

**Feito** (`a6a308a`): opção 1, navegador do app, para os caminhos não tratados e para os dois tipos de `forceWeb` (seção 13, item 2). A opção 2 não foi implementada; ver seção 14.1.

## 7. Correções junto

- **Feito** (`a6a308a`): importar `resolveUtmParamsByQueryString` (`UtilService`) e `saveUtmParams` (`TrackingService`) em `DeeplinkResolver.js`. Também: os valores são decodificados, o `campaign_details` só sai quando o link tem UTM e os links de esquema próprio também salvam UTMs.
- **Feito** (`a6a308a`): `search/` do esquema próprio: decodificar o termo (`decodeURIComponent`, `+` → espaço). `collection/` e `category/` passaram a decodificar o handle em `53b4a9d`.
- **Feito** (`a6a308a`): `account/<tela>`: deixar de mandar `{ page }` (seção 5).
- **Feito** (`a6a308a`): `product/slug/` usa `startsWith` sem ignorar maiúsculas, e `product/id/` ignora: deixar os dois iguais (todos os prefixos ignoram maiúsculas).
- **Feito**: `Home.jsx` usa `useEffect`, `Window` e `Text` sem import. Importar de `react` e `eitri-luminus` (`a6a308a`); `Page` no lugar de `Window`, que não existe na Luminus 2 (`0badc5e`).
- **Removido** (`a6a308a`), **falta confirmar no aparelho**: `category/` e `collection/` chamam `closeEitriApp()` depois de `openHome(...)` com `replace: true`; os outros destinos não. Confirmar no aparelho se fecha a tela aberta e remover se for o caso.
- **Feito** (`a6a308a`, achado ao conferir os apps): `<esquema>://cart` mandava `{ checkoutId: 'cart' }`; agora manda `{}`.

## 8. Dependências

`eitri-app.conf.js` fixa `eitri-luminus` 1.90.0, `eitri-bifrost` 4.8.0 e `eitri-shopping-shopify-shared` 1.0.0, bem atrás das marcas (PKC: 2.22.6 / 6.0.0 / 1.4.5). O resolver usa pouco do SDK (`App.configure`).

- Mínimo: manter as versões e só confirmar que `Eitri.environment.getRemoteConfigs`, `Eitri.openBrowser` e `Eitri.exposedApis.appState.goHome` existem no bifrost 4.8.0.
- Recomendado: subir para as versões do resolver Deco (luminus 2.22.6, bifrost 6.0.0, commons 2.2.1) e `eitri-shopping-shopify-shared` 1.4.5, numa mudança separada da lógica, para isolar regressão.

**Feito** (`0badc5e`, versão 1.3.0): opção recomendada, numa versão separada da 1.2.0. Detalhes na seção 13, item 3.

## 9. Estrutura do código

**Feito** (`a6a308a`, `53b4a9d`). Como ficou (difere do plano original: a escolha do destino inteira é pura e testada, e o `UriDeeplinkSchemeResolver.js` foi absorvido):

- `src/services/ShopifyUrlResolver.js`: `parseShopifyUrl(url)` → `{ kind: 'home' | 'product' | 'collection' | 'allProducts' | 'search' | 'cart' | 'shortLink' | 'web' | 'invalid', ... }`. Sem parâmetro `host` (seção 13, item 6).
- `src/services/ShortLinks.js`: `SHORT_LINKS` e `resolveShortLink(path, query)` → `{ app, initParams }` ou `null`.
- `src/services/SchemeLinkResolver.js`: `splitSchemeLink` e `parseSchemeLink(path, query)`, os formatos fixos de esquema próprio (antes em `UriDeeplinkSchemeResolver.js`).
- `src/services/DeeplinkMap.js`: `resolveDeeplinkMap(deeplink, deeplinkMap)`, semântica do Deco; ignora `path` vazio e entradas malformadas.
- `src/services/Destination.js`: `resolveDestination(deeplink, deeplinkMap)` → `home` | `app { slug, initParams }` | `web { url, inApp }` | `close`. Ordem: `deeplinkMap` → `https://` → link curto → formatos fixos.
- `src/services/DeeplinkResolver.js`: `resolveDeeplink(deeplink, deeplinkMap)` = UTMs (links `https://` e de esquema próprio) → `resolveDestination` → `goHome` / `openEitriApp` / `openBrowser` / `closeEitriApp`. Qualquer erro → `closeEitriApp()`.
- `src/views/Home.jsx`: lê `deeplink.deeplinkMap` com `Eitri.environment.getRemoteConfigs()` e chama `resolveDeeplink` para os dois tipos de link.
- Os módulos puros se importam com extensão `.js` (o Node exige; o bundler do Eitri aceita, ex.: `intimissimi-checkout/src/components/Recaptcha.jsx:1`).
- `tests/*.test.js`: 185 casos, incluindo as tabelas da seção 11. Rodar com `node --test` na raiz (Node 22+; `node --test tests/` não funciona). O `eitri push-version` só empacota `src`, `agents` e `public` (`eitri-cli-v2/src/infra/zip.rs:23`), então `tests/` não vai para o app.

## 10. Versionamento e publicação

- Versão 1.2.0 (comportamento novo, compatível). O `check_and_push.js` + `.github/workflows/main.yml` publicam na `main`. **Feito**: 1.2.0 em `a6a308a` e `53b4a9d`; 1.3.0 (dependências) em `0badc5e`. Na `main`, o CI só publica a versão do `eitri-app.conf.js` (1.3.0): para publicar a 1.2.0 antes, fazer o `push-version` a partir do `53b4a9d`.
- O resolver é publicado **nos ambientes de cada marca** (Console ou `publish_revision` do MCP), além dos da própria aplicação. Sem isso o app dá `invalid.mini-app.slug:deeplink-resolver`, mesmo com licença e alias (visto na PKC em 14/12/2026). Hoje a 1.1.0 está no dev e no prod da PKC.
- **Pendente** (manual): publicar primeiro no `dev` de uma marca (PKC) e testar antes de avisar as outras. Depois de publicar, o app leva cerca de 1 minuto para carregar a versão nova.
- **Feito** (`a6a308a`, `53b4a9d`): atualizar o `README.md` (e o `README_EN.md`) com os formatos `https://` aceitos, os links curtos e o `deeplinkMap` real.

## 11. Testes

**Testes unitários feitos** (185 casos, `node --test`, cobrem as tabelas abaixo sem o aparelho). **Teste no aparelho pendente**: depende da publicação no `dev` da PKC.

Build Android de produção (`release-validation`) da PKC num emulador, com o relógio certo (ver `docs/checklist-deeplinks-eitri-shopping.md` do workspace Eitri, seções 7 e 8, e `docs/deeplinks.md` do repositório da PKC). Cada link com o app fechado, em segundo plano e em primeiro plano:

```bash
adb shell am force-stop br.com.pinkcheeks.eitri
adb logcat -c
adb shell "am start -W -a android.intent.action.VIEW -d '<link>' br.com.pinkcheeks.eitri"
adb logcat -d | grep -E "DeeplinkService|invalid.mini-app.slug|FATAL"
```

O link vai entre aspas simples dentro das aspas duplas: sem isso, o shell do aparelho corta a URL no primeiro `&`. Com o pacote explícito no `am start`, o link `https://` chega ao app mesmo sem o domínio verificado. O teste do toque no navegador só vale depois do cadastro do app na Shopify.

Links `https://`:

| Link | Esperado |
| --- | --- |
| `https://pinkcheeks.com.br/products/kit-corrida` | PDP do kit |
| `https://pinkcheeks.com.br/products/kit-corrida?variant=<id>` | PDP com a variante |
| `https://pinkcheeks.com.br/collections/protecao-solar/products/<handle>` | PDP |
| `https://pinkcheeks.com.br/collections/protecao-solar` | catálogo da coleção |
| `https://pinkcheeks.com.br/search?q=protetor+solar` | busca com "protetor solar" |
| `https://pinkcheeks.com.br/cart` | sacola |
| `https://pinkcheeks.com.br/account` | conta |
| `https://pinkcheeks.com.br/account/orders` | Meus pedidos |
| `https://pinkcheeks.com.br/pages/onde-encontrar` | página no navegador do app |
| `https://pinkcheeks.com.br/blogs/noticias` | navegador do app |
| `https://www.pinkcheeks.com.br/products/kit-corrida` | PDP (o `www` só entra se estiver no `urlMapping`) |
| `https://pinkcheeks.com.br/products/kit-corrida?utm_source=x&utm_campaign=y` | PDP e evento `campaign_details` |

Links curtos:

| Link | Esperado |
| --- | --- |
| `pinkcheeks://account/favorites` | Favoritos |
| `pinkcheeks://account/Favorites/` | Favoritos (maiúscula e barra final) |
| `pinkcheeks://account/orders` | Meus pedidos (sem login: pede login) |
| `pinkcheeks://account/qualquer-coisa` | conta (perfil ou login) |
| `pinkcheeks://categories` | Categorias |
| `pinkcheeks://landingpage/criadora-modelo?title=Manu%20Cit` | landing da Manu Cit, título "Manu Cit" |
| `pinkcheeks://ritual` (com a entrada do `deeplinkMap` da seção 4 no Remote Config de dev) | Ritual |
| `pinkcheeks://product/slug/<handle com "ritual">` (com a mesma entrada) | PDP, não o Ritual (o trecho é `://ritual`) |

Regressão (devem continuar iguais):

| Link | Esperado |
| --- | --- |
| `pinkcheeks://product/slug/kit-corrida` | PDP |
| `pinkcheeks://collection/protecao-solar` | catálogo da coleção |
| `pinkcheeks://search/protetor%20solar` | busca com "protetor solar" (agora decodificado) |
| `pinkcheeks://cart` | sacola |
| `pinkcheeks://app/eitri-shopping-pink-cheeks-account?route=Wishlist` | Favoritos |
| `pinkcheeks://webview/inapp/https%3A%2F%2Fpinkcheeks.com.br%2Fpages%2Fonde-encontrar` | página no navegador do app |

Critérios: 0 `invalid.mini-app.slug`, 0 `FATAL`, a tela é a esperada (o `run.ok` só diz que o resolver abriu).

Regressão nas outras marcas: os links `<esquema>://product/slug/...` e `<esquema>://app/...` de DLK e RenovaBe no `dev` delas.

## 12. Fora deste plano

- Cadastro do app na Shopify (`mobilePlatformApplicationCreate`) para a loja servir o `apple-app-site-association` e o `assetlinks.json`. Sem ele, o toque num link do navegador abre o site.
- Aplicar cupom (`/discount/<CODIGO>`) e permalink de carrinho.
- Fazer a conta da Sawary e da RenovaBe aceitar `route` e a DLK ter tela de landing page (mudanças nos apps das marcas, seção 5).

## 13. Decisões (14/12/2026)

1. `/collections/all` → **catálogo geral** (`{ route: 'ProductCatalog', params: { type: 'search', query: '' } }`), que é o padrão do `ProductCatalog` da PKC (`home/src/views/ProductCatalog.tsx:21`). Em DLK, Sawary e RenovaBe vira `search(query:"")` na Storefront: conferir o resultado no aparelho.
2. Páginas não tratadas e `forceWeb` → **navegador do app** (`inApp: true`), também para `forceWeb: "<url>"`. `webview/<url>` (sem `inapp/`) continua abrindo no navegador externo.
3. Dependências → **numa versão separada**. A 1.2.0 (`a6a308a`) mantém luminus 1.90.0, bifrost 4.8.0 e shopify-shared 1.0.0. A **1.3.0** sobe para luminus 2.22.6, bifrost 6.0.0, commons 2.2.1 e shopify-shared 1.4.5, o mesmo conjunto da PKC. O que muda no código: a Luminus 2 não tem `Window` (`luminus-ui` tag 2.22.6, `v2/src/index.ts`), então o `Home.jsx` usa `Page`, que sem props não mexe na status bar. No bifrost 6.0.0 (typedoc 6.0.0) existem `environment.getRemoteConfigs`, `navigation.setOnResumeListener`, `navigation.open`, `openBrowser`, `getConfigs`, `close` e `getInitializationInfos`. `exposedApis` (usado para `appState.goHome` e `fb.logEvent`) existe, mas está marcado como deprecated ("use modules"), igual no resolver Deco 6.0.0. Publicar a 1.2.0 e testar antes da 1.3.0 isola regressão.
4. `variant` → **número como veio do site**. A PKC converte para gid (`pdp/src/services/productCms.ts:6`), a RenovaBe compara o último segmento (`renovabe-pdp/src/views/Home.tsx:40-46`), DLK e Sawary não leem `variantId`.
5. Vocabulário curto: fica como está. Telas novas entram quando os apps das marcas tiverem a rota.
6. Host (não previsto no plano) → **não conferir**. O Remote Config só tem `providerInfo.host` = `<loja>.myshopify.com`, não o domínio público, e o app nativo só entrega ao resolver os hosts do `urlMapping`.

Outros achados ao conferir os apps (relatório de 14/12/2026):

- `cart`: nenhuma marca lê parâmetros. O código antigo mandava `{ checkoutId: 'cart' }` para `<esquema>://cart`; agora manda `{}`.
- DLK, Sawary e RenovaBe navegam para **qualquer** `route`, sem lista permitida: `landingpage/<nome>` nelas abre uma rota inexistente (a RenovaBe mostra página vazia). O README avisa.
- PDP: `id` numérico não funciona em nenhuma marca (o SDK repassa o `id` sem converter); por isso `product/id/<n>` continua virando gid. DLK e RenovaBe ignoram `id`.
- `category/` e `collection/` não chamam mais `closeEitriApp()` depois de `openHome(...)` (agora todos os destinos seguem o mesmo caminho). Confirmar no aparelho que a tela não fecha nem fica o resolver aberto atrás.

## 14. Diferenças em relação ao resolver VTEX

Comparação feita em 15/12/2026 com o `eitri-shopping-addons-deeplink-resolver` (VTEX, versão 1.5.6, `0a6d730`). Os caminhos abaixo são desse repositório.

### 14.1 Fallback para caminhos não tratados (decidido, sem tarefa)

- **VTEX:** o último passo de `resolveDeeplinkPath` é `openRedirectLinkBrowser` (`src/services/DeeplinkResolver.js:244-254`): navegador **externo**. No Android passa pelo `faststore-cms.s3.../redirect.html?link=<base64>`; no iOS abre o link direto (`src/services/NavigationService.js:259-280`).
- **Shopify:** navegador **do app** (`inApp: true`), para caminhos não tratados e para `forceWeb` (seção 13, item 2), porque com o domínio verificado e `paths: ["*"]` o navegador externo reabre o app em loop.
- **Quando rever:** se alguma página precisar do navegador do sistema (login de terceiros, app de pagamento chamado pela página) ou se uma marca não verificar o domínio (sem risco de loop). Caminho: uma opção por entrada do `deeplinkMap` (ex.: `"external": true`) que use o `openRedirectLinkBrowser` que já existe em `src/services/NavigationService.js`, sem mudar o padrão.

### 14.2 Atribuição (pendente, executar quando for necessário)

Executar quando alguma marca Shopify usar Adjust, Insider ou Awin, ou pedir as UTMs no pedido. Antes, conferir com cada marca (PKC, DLK, Sawary, RenovaBe) quais dessas ferramentas ela usa e pegar um link real de cada uma.

O que o resolver VTEX faz e o Shopify não:

| Origem | VTEX (arquivo, commit) | Shopify hoje |
| --- | --- | --- |
| Push da Insider: o link vem em `deeplinkData.deep_link_value` quando `deeplink` não vem | `src/views/Home.jsx:70` (`10ab3dc`, 19/11/2026) | `deeplinkData` não é lido: o push cai no caminho de `action`/`value` ou fecha o resolver |
| Link do Adjust com `adj_fallback=<url da loja>` | troca o link pelo `adj_fallback` antes de resolver (`src/views/Home.jsx:73-81`, `4ab7197`, 12/11/2026) | não lê `adj_fallback`: um link do Adjust cujo caminho não seja da loja abre no navegador do app |
| Link do Adjust no domínio `*.go.link` | troca o domínio pelo da loja (`src/views/Home.jsx:118-124`, `src/services/UtilService.js:5-14`, `85d19b4`, 20/10/2026) | **já funciona se o caminho for o da loja**: o host não é conferido (seção 13, item 6), então `https://<marca>.go.link/products/x` abre a PDP. Confirmar com um link real |
| Clique da Awin (`awc` na query) | `Awin.saveClickId(awc, utm_source)` do `eitri-shopping-vtex-shared` (`src/views/Home.jsx:153-163`, `766ef96`, 17/11/2026) | não lido; o `eitri-shopping-shopify-shared` não tem Awin |
| UTMs no pedido | `Vtex.customer.saveUtmParams` (`src/views/Home.jsx:165-167`), que vai para o `marketingData` do pedido | só o evento `campaign_details` (`src/services/TrackingService.js`); nada chega ao pedido. O shopify-shared não guarda UTM; o único atributo de carrinho que ele grava é `origin` (`src/services/cart/CartService.ts:86-89`) |

Tarefas:

1. **Insider (`deep_link_value`):** em `src/views/Home.jsx` (`processStartParams`), quando `startParams.deeplink` não vier, usar `startParams.deeplinkData?.deep_link_value` se for texto não vazio. Testar com um push real da ferramenta.
2. **Adjust (`adj_fallback`):** função pura (ex.: `unwrapAttributionLink(deeplink)` num módulo novo, sem `Eitri`) que devolve o `adj_fallback` da query, decodificado pelo `URLSearchParams`, quando existir; senão o próprio link. Chamar antes de `resolveDestination`, e salvar as UTMs do link original **e** do `adj_fallback`. Casos em `tests/`: link com e sem `adj_fallback`, `adj_fallback` malformado, `adj_fallback` de esquema próprio.
3. **Adjust (`*.go.link`):** sem normalização de domínio. Só acrescentar casos em `tests/Destination.test.js` com o formato real do link (ex.: `https://<marca>.go.link/products/<handle>?adj_t=...` → PDP) para travar o comportamento.
4. **Awin:** decidir onde guardar o `awc` e como ele chega à conversão. O checkout Shopify é web, então provavelmente por atributo do carrinho ou pelo app da Awin na Shopify. Precisa de método no `eitri-shopping-shopify-shared` (ou de leitura no app de sacola da marca): mudança fora deste repositório.
5. **UTMs no pedido:** decidir com a marca se as UTMs devem chegar ao pedido. Se sim: guardar as UTMs no resolver (storage do Eitri, com validade) e gravar como atributos do carrinho (`cartAttributesUpdate`, que já existe no shopify-shared) quando o carrinho existir. Os atributos aparecem no pedido como `note_attributes`. Também é mudança no shopify-shared ou nos apps de sacola.

As tarefas 1 a 3 são deste repositório e podem sair numa versão própria (1.4.0). As tarefas 4 e 5 dependem de decisão da marca e de mudança no shopify-shared.
