# Plano: links `https://` e links curtos no deeplink resolver Shopify

Estado: **implementado na branch `feat/links-http` (versão 1.2.0), não publicado e não testado no aparelho**. Escrito em 14/12/2026, a partir da configuração de deeplinks da Pink Cheeks (ESS-2167). A seção 5 (links curtos) foi pedida pela equipe que cria os deeplinks, no mesmo dia. Decisões tomadas na seção 13; estrutura que ficou na seção 9.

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

Afeta todas as aplicações licenciadas no Matrix (DLK/Sawary, RenovaBe, Pink Cheeks).

## 2. Contrato com os apps das marcas

O resolver abre os apps pelos aliases `home`, `pdp`, `cart` e `account` (`NavigationService.js`). Parâmetros que os apps já aceitam (conferido no código das marcas em 14/12/2026):

| Destino | `initParams` | PKC | DLK | Sawary | RenovaBe |
| --- | --- | --- | --- | --- | --- |
| PDP | `{ handle }` ou `{ id }` (gid), `variantId` opcional | `pdp/src/views/Home.tsx:32` (`handle`, `id`, `variantId`) | `handle` | `handle`, `id` | conferir `renovabe-pdp/src/views/Home.tsx:69` |
| Catálogo | `{ route: 'ProductCatalog', params: { type: 'collection', handle } }` | `home/src/views/Home.tsx` (só `Categories`, `ProductCatalog`, `Search`, `LandingPage`) | `processDeepLink` (qualquer rota) | `processDeepLink` (qualquer rota) | `Home.tsx:47` (qualquer rota) |
| Busca | `{ route: 'Search', params: { type: 'search', query } }` | `Search.tsx` lê `state.params.query` | conferir | conferir | conferir |
| Categorias | `{ route: 'Categories' }` | sim | sim (`Categories.tsx`) | conferir | conferir |
| Landing page | `{ route: 'LandingPage', landingPageName, title? }` | sim (`LandingPage.tsx` lê `state.params`) | **não tem a tela** | conferir | conferir |
| Sacola | `{}` | sem parâmetros | — | — | — |
| Conta | `{ route? }` | só `Wishlist` e `Orders` (`account/src/views/Home.tsx:24`); sem login, `Orders` pede login | qualquer rota, **só depois do login** (`Home.tsx:40`) | **não navega por `route`** (lê os parâmetros só para o tracking, `Home.tsx:50`); não tem tela `Wishlist` | **não lê parâmetros** (abre a conta) |

Nenhuma marca lê o `page` que o resolver manda hoje em `account/<tela>`, então trocar por `route` não quebra ninguém.

Antes de publicar, preencher os "conferir" da tabela. O resolver não deve mandar parâmetros novos que algum app trate de forma errada.

## 3. URLs `https://` a tratar

Formatos de URL da loja Shopify (exemplos reais da Pink Cheeks, do `sitemap.xml`). Na ordem em que o resolver testa:

| # | URL | Ação |
| --- | --- | --- |
| 1 | Host diferente da loja | `closeEitriApp()` (não deve acontecer: o app só recebe hosts do `urlMapping`) |
| 2 | Caminho que casa com `deeplink.deeplinkMap` do Remote Config | `slug` + `params`, ou `forceWeb` (seção 4) |
| 3 | `/products/<handle>` e `/products/<handle>?variant=<id>` | `openProduct({ handle, variantId })` |
| 4 | `/collections/<c>/products/<handle>` | igual ao 3 |
| 5 | `/collections/all` | catálogo de busca vazia (`{ type: 'search', query: '' }`) ou home: decidir |
| 6 | `/collections/<handle>` | `openHome({ route: 'ProductCatalog', params: { type: 'collection', handle } })`. `/collections/vendors?q=` e `/collections/types?q=` são filtros da loja, não coleções: vão para o navegador do app (linha 12) |
| 7 | `/search?q=<termo>` | `openHome({ route: 'Search', params: { type: 'search', query } })`, com `+` → espaço e `decodeURIComponent` |
| 8 | `/cart` | `openCart({})` |
| 9 | `/account` e `/account/login` | `openAccount({})` |
| 10 | `/account/orders` | mesmo destino de `<esquema>://account/orders` (seção 5) |
| 11 | `/` | `Eitri.exposedApis.appState.goHome()` (com `skipHomePageDeeplinkProcessing: true` o nativo nem chama o resolver) |
| 12 | Qualquer outro caminho (`/pages/...`, `/blogs/...`, `/policies/...`, `/checkouts/...`, `/cart/c/...`, `/account/orders/<id>`, `/orders/<token>/...`, `/discount/...`, `/a/...`, `/tools/...`) | abrir no navegador (seção 6) |

Regras de leitura da URL:

- Ignorar `www.`, barra final, `#fragmento` e prefixo de idioma de duas letras (`/en/products/...`) se a loja usar Shopify Markets.
- O `handle` é decodificado (`decodeURIComponent`) e validado: só `[a-z0-9-]` depois de decodificar; senão vai para o navegador.
- `variant` só entra se for número; vira `gid://shopify/ProductVariant/<id>` **se** a PDP esperar gid. Conferir o formato em cada marca antes de escolher (a PKC aceita `string | number`).
- `/cart/<variante>:<qtd>,...` (permalink de carrinho) e `/discount/<CODIGO>?redirect=<caminho>` ficam no navegador nesta versão. Registrar como evolução (aplicar o cupom no carrinho e seguir o `redirect`).

## 4. `deeplinkMap` (Remote Config)

Mesma semântica do resolver Deco (`eitri-shopping-addons-deeplink-resolver-deco/src/services/DeeplinkResolver.js`, `resolveDeeplinkFromRemoteConfig`), para as marcas usarem o mesmo formato:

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
- Vale para links `https://` e de esquema próprio (no esquema próprio o caminho não começa com `/`; documentar isso no README).
- É o lugar dos **atalhos exclusivos de uma marca** (ex.: `pinkcheeks://ritual`, terceira entrada do exemplo). Eles não entram no vocabulário fixo da seção 5, porque as outras marcas não têm a tela.

Leitura do Remote Config: o `App` do `eitri-shopping-shopify-shared` **não** expõe `configs` (`src/services/App.ts` só tem `configure`, `setStatusBarColor` e `startClarity`). Ler com `Eitri.environment.getRemoteConfigs()` uma vez, em `Home.jsx`, e passar adiante. Conferir se o método existe no `eitri-bifrost` fixado (4.8.0) antes; se não existir, subir o `eitri-bifrost` (ver seção 8).

## 5. Links curtos de esquema próprio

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
- A tabela fica num objeto só (`SHORT_LINKS` em `src/services/ShortLinks.js`), lido pelo `UriDeeplinkSchemeResolver.js` antes dos formatos atuais. O `/account/orders` dos links `https://` (seção 3) usa a mesma tabela.
- Telas exclusivas de uma marca vão no `deeplinkMap` (seção 4), não aqui.

Onde cada marca fica (seção 2):

- **PKC:** tudo funciona (a home aceita `Categories` e `LandingPage`; a conta, `Wishlist` e `Orders`).
- **DLK:** `favorites` e `orders` só depois do login (o app de conta só navega para a rota com a cliente logada); `landingpage` não tem tela.
- **Sawary e RenovaBe:** a conta ignora `route`, então `favorites` e `orders` abrem a conta. A Sawary também não tem tela `Wishlist`. Precisa de mudança nos apps dessas marcas para funcionar.

Documentar a tabela no README (pt e en), com exemplos.

## 6. Abrir no navegador sem voltar para o app

Com o domínio verificado e `paths: ["*"]` (o cadastro da Shopify não aceita lista de caminhos), abrir `https://<loja>/pages/x` no navegador externo pode cair de novo no app, em loop. Opções:

1. `Eitri.openBrowser({ url, inApp: true })`: webview dentro do app, sem passar pelo sistema. Recomendado para páginas, blog, políticas e status de pedido.
2. Navegador externo com o redirecionador que o resolver Deco usa no Android (`openRedirectLinkBrowser`, `faststore-cms.s3.../redirect.html?link=<base64>`). Usar só se a página precisar do navegador do sistema (ex.: login de terceiros).

Decidir a opção padrão e manter `forceWeb` para os casos especiais.

## 7. Correções junto

- Importar `resolveUtmParamsByQueryString` (`UtilService`) e `saveUtmParams` (`TrackingService`) em `DeeplinkResolver.js`.
- `search/` do esquema próprio: decodificar o termo (`decodeURIComponent`, `+` → espaço).
- `account/<tela>`: deixar de mandar `{ page }` (seção 5).
- `product/slug/` usa `startsWith` sem ignorar maiúsculas, e `product/id/` ignora: deixar os dois iguais.
- `Home.jsx` usa `useEffect`, `Window` e `Text` sem import. Importar de `react` e `eitri-luminus` (`Page` no lugar de `Window` se a versão nova da Luminus não tiver `Window`).
- `category/` e `collection/` chamam `closeEitriApp()` depois de `openHome(...)` com `replace: true`; os outros destinos não. Confirmar no aparelho se fecha a tela aberta e remover se for o caso.

## 8. Dependências

`eitri-app.conf.js` fixa `eitri-luminus` 1.90.0, `eitri-bifrost` 4.8.0 e `eitri-shopping-shopify-shared` 1.0.0, bem atrás das marcas (PKC: 2.22.6 / 6.0.0 / 1.4.5). O resolver usa pouco do SDK (`App.configure`).

- Mínimo: manter as versões e só confirmar que `Eitri.environment.getRemoteConfigs`, `Eitri.openBrowser` e `Eitri.exposedApis.appState.goHome` existem no bifrost 4.8.0.
- Recomendado: subir para as versões do resolver Deco (luminus 2.22.6, bifrost 6.0.0, commons 2.2.1) e `eitri-shopping-shopify-shared` 1.4.5, numa mudança separada da lógica, para isolar regressão.

## 9. Estrutura do código

Como ficou (difere do plano original: a escolha do destino inteira é pura e testada, e o `UriDeeplinkSchemeResolver.js` foi absorvido):

- `src/services/ShopifyUrlResolver.js`: `parseShopifyUrl(url)` → `{ kind: 'home' | 'product' | 'collection' | 'allProducts' | 'search' | 'cart' | 'shortLink' | 'web' | 'invalid', ... }`. Sem parâmetro `host` (seção 13, item 6).
- `src/services/ShortLinks.js`: `SHORT_LINKS` e `resolveShortLink(path, query)` → `{ app, initParams }` ou `null`.
- `src/services/SchemeLinkResolver.js`: `splitSchemeLink` e `parseSchemeLink(path, query)`, os formatos fixos de esquema próprio (antes em `UriDeeplinkSchemeResolver.js`).
- `src/services/DeeplinkMap.js`: `resolveDeeplinkMap(deeplink, deeplinkMap)`, semântica do Deco; ignora `path` vazio e entradas malformadas.
- `src/services/Destination.js`: `resolveDestination(deeplink, deeplinkMap)` → `home` | `app { slug, initParams }` | `web { url, inApp }` | `close`. Ordem: `deeplinkMap` → `https://` → link curto → formatos fixos.
- `src/services/DeeplinkResolver.js`: `resolveDeeplink(deeplink, deeplinkMap)` = UTMs (links `https://` e de esquema próprio) → `resolveDestination` → `goHome` / `openEitriApp` / `openBrowser` / `closeEitriApp`. Qualquer erro → `closeEitriApp()`.
- `src/views/Home.jsx`: lê `deeplink.deeplinkMap` com `Eitri.environment.getRemoteConfigs()` e chama `resolveDeeplink` para os dois tipos de link.
- Os módulos puros se importam com extensão `.js` (o Node exige; o bundler do Eitri aceita, ex.: `intimissimi-checkout/src/components/Recaptcha.jsx:1`).
- `tests/*.test.js`: 177 casos, incluindo as tabelas da seção 11. Rodar com `node --test` na raiz (Node 22+; `node --test tests/` não funciona). O `eitri push-version` só empacota `src`, `agents` e `public` (`eitri-cli-v2/src/infra/zip.rs:23`), então `tests/` não vai para o app.

## 10. Versionamento e publicação

- Versão 1.2.0 (comportamento novo, compatível). O `check_and_push.js` + `.github/workflows/main.yml` publicam na `main`.
- O resolver é publicado **nos ambientes de cada marca** (Console ou `publish_revision` do MCP), além dos da própria aplicação. Sem isso o app dá `invalid.mini-app.slug:deeplink-resolver`, mesmo com licença e alias (visto na PKC em 14/12/2026). Hoje a 1.1.0 está no dev e no prod da PKC.
- Publicar primeiro no `dev` de uma marca (PKC) e testar antes de avisar as outras. Depois de publicar, o app leva cerca de 1 minuto para carregar a versão nova.
- Atualizar o `README.md` (e o `README_EN.md`) com os formatos `https://` aceitos, os links curtos e o `deeplinkMap` real.

## 11. Testes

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
