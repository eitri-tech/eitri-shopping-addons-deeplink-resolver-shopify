# Eitri Shopping Addons
[Eitri Shopping Addons](https://github.com/eitri-tech/eitri-shopping-addons) são uma maneira rápida de integrar provedores de serviços e novos recursos e funcionalidades em aplicativos Eitri. Você precisa apenas configurar seus Eitri-apps para utilizarem os add-ons selecionados.

## Deeplink Resolver
O Eitri Deeplink Resolver é um addon plug-n-play para aplicações do Eitri App Shopping.

Com ele você pode dar ao seu app a capacidade de interpretar e direcionar para a página correta do app a grande maioria dos deeplinks padrão de e-commerce como deeplinks de páginas de categoria, produto, coleções, favoritos, minha conta e muito mais.

Alem disso, você pode configurar regras e caminhos personalizados para seus deeplinks a partir da configuração remota de sua aplicação.

Se preferir você pode tambem criar uma cópia do Deeplink Resolver em sua aplicação para personalizar ainda mais os comportamentos usando nosso template.

### Deeplinks suportados (Shopify)
Para saber mais sobre os deeplinks suportados acesse nossa [documentação sobre deeplinks](https://docs.eitri.tech/pt/eitri-shopping/deeplinks/).

O resolver abre os Eitri-apps da marca pelos aliases `home`, `pdp`, `cart` e `account`. A ordem de leitura de um link é:

1. [`deeplink.deeplinkMap`](#deeplinks) do Remote Config, para os dois tipos de link;
2. link `https://` da loja;
3. link curto de esquema próprio;
4. formatos fixos de esquema próprio.

Qualquer link que não se encaixe fecha o resolver, e o app fica na home. A query de qualquer link (`utm_*`) gera o evento `campaign_details`.

#### Links `https://` da loja (App Links e Universal Links)

| URL | Abre |
| --- | --- |
| `/` | home do app |
| `/products/<handle>` | PDP (`{ handle }`) |
| `/products/<handle>?variant=<id>` | PDP com a variante (`{ handle, variantId }`) |
| `/collections/<coleção>/products/<handle>` | PDP |
| `/collections/all` | catálogo com todos os produtos (`{ route: 'ProductCatalog', params: { type: 'search', query: '' } }`) |
| `/collections/<handle>` | catálogo da coleção (`{ route: 'ProductCatalog', params: { type: 'collection', handle } }`) |
| `/collections/vendors?q=<marca>`, `/collections/types?q=<tipo>` | navegador do app (são filtros da loja, não coleções) |
| `/search?q=<termo>` | busca (`{ route: 'Search', params: { type: 'search', query } }`) |
| `/cart` | sacola |
| `/account`, `/account/login` | conta |
| `/account/orders` | Meus pedidos (igual a `<esquema>://account/orders`) |
| qualquer outro caminho (`/pages/...`, `/blogs/...`, `/policies/...`, `/account/orders/<id>`, `/cart/<variante>:<qtd>`, `/discount/...`) | a própria URL no navegador **do app** |

- O host não é conferido: o app nativo só entrega ao resolver os domínios cadastrados nele.
- `www.`, barra final, `#fragmento`, maiúsculas e o prefixo de idioma do Shopify Markets (`/en/products/...`) são ignorados.
- Handle com caractere fora de `[a-z0-9-]` abre no navegador do app. `variant` só é repassado se for número.
- Os caminhos não tratados abrem no navegador do app, e não no externo: com o domínio verificado, o navegador externo reabriria o app em loop.

#### Links curtos de esquema próprio

O vocabulário é o mesmo para todas as marcas: o link usa a área, nunca o slug do Eitri-app da marca.

| Link | Abre | Parâmetros enviados |
| --- | --- | --- |
| `<esquema>://account` | conta (perfil ou login) | `{}` |
| `<esquema>://account/favorites` | Favoritos | `{ route: 'Wishlist' }` |
| `<esquema>://account/orders` | Meus pedidos | `{ route: 'Orders' }` |
| `<esquema>://categories` | Categorias | `{ route: 'Categories' }` |
| `<esquema>://landingpage/<nome>` | landing page do CMS | `{ route: 'LandingPage', landingPageName }` |
| `<esquema>://landingpage/<nome>?title=<título>` | landing page com título | `{ route: 'LandingPage', landingPageName, title }` |

- A área e a tela não diferenciam maiúsculas e aceitam barra final (`account/Favorites/` = `account/favorites`).
- `account/<outra-tela>` abre a conta sem rota, como `account`.
- O `<nome>` da landing page é decodificado e mantido como veio. Codifique o `title` (`Manu%20Cit`).
- Telas exclusivas de uma marca vão no [`deeplinkMap`](#deeplinks), não aqui.

> [!WARNING]
> Os links curtos dependem do app da marca aceitar a rota (conferido em 14/12/2026):
> - **Pink Cheeks:** todos funcionam.
> - **DLK:** `favorites` e `orders` só depois do login; **não tem landing page** (o app navega para a rota mesmo assim e abre uma tela vazia).
> - **Sawary e RenovaBe:** a conta ignora `route`, então `favorites` e `orders` abrem a conta; **não têm landing page** (tela vazia).

#### Formatos fixos de esquema próprio

| Link | Abre |
| --- | --- |
| `<esquema>://product/slug/<handle>` | PDP |
| `<esquema>://product/id/<id>` | PDP (número vira `gid://shopify/Product/<id>`) |
| `<esquema>://collection/<handle>`, `<esquema>://category/<handle>` | catálogo da coleção |
| `<esquema>://search/<termo>` | busca (o termo é decodificado: `protetor%20solar` e `protetor+solar` viram "protetor solar") |
| `<esquema>://cart` | sacola |
| `<esquema>://home` | home do app |
| `<esquema>://webview/inapp/<url codificada>` | a URL no navegador do app |
| `<esquema>://webview/<url codificada>` | a URL no navegador externo |

Os prefixos não diferenciam maiúsculas. O esquema aceita hífen e número (`renovabe-dev://`).

#### Abrir qualquer Eitri-app

`<esquema>://app/<slug-do-eitri-app>?chave=valor` abre o Eitri-app do slug informado e entrega a query como [parâmetros de inicialização](https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos). Use quando o vocabulário acima não cobrir a tela.

```
minhaloja://app/minhaloja-ritual?route=Ritual&routineSlug=whey-protein
```

O Eitri-app recebe `{ route: 'Ritual', routineSlug: 'whey-protein' }` em `Eitri.getInitializationInfos()`. Os valores chegam como texto: converta o que precisar ser número ou booleano. Codifique os valores na URL (`encodeURIComponent`).

### Ativando o Deeplink Resolver padrão (Para Shopify)

Para ativar o deeplink resolver com os comportamentos padrão, siga os seguintes passos:

1. Acesse o [Console Eitri](https://console.eitri.tech/) e vá em `Aplicativos`
2. Selecione o aplicativo no qual deseja configurar o Deeplink Resolver e em seguida acesse `Seus ambientes`
3. Clique em `Configurar` no ambiente desejado e procure a sessão `Configurações customizadas` para edita-las
4. Clique em `Editar configurações` e altere com cuidado o JSON apresentado para incluir as informações descritas nas proximas sessões (`deeplinkResolver` e, caso necessário, `deeplink`).
5. Solicite à equipe Eitri a ativação do Deeplink Resolver para o seu app (Não é necessário caso você crie [seu próprio deeplink resolver](#criando-seu-próprio-deeplink-resolver))

> [!IMPORTANT]
> Ao alterar as configurações remotas de um ambiente, esteja atento à sintaxe do JSON pois o efeito das alterações é imediato e você pode quebrar seu app caso formule mal o JSON.

#### deeplinkResolver

Inclua em qualquer parte da raiz do JSON o `deeplinkResolver` com o slug de nosso Eitri-app para ativar o suporte ao processamento de deeplinks.

Esta entrada define qual será o Eitri-app responsável por processar seus deeplinks.

```json
    "deeplinkResolver": {
        "slug": "eitri-shopping-addons-deeplink-resolver-shopify"
    }
```

### Personalizando deeplinks para seu app

Alem dos deeplinks padrão, você pode definir deeplinks customizados para seu App para expandir ainda mais as possibilidades de tratamento e abertura de páginas do seu aplicativo. Para isso inclua as informações em sua configuração de ambiente conforme descrito à seguir.

#### deeplinks

Inclua na raiz do JSON o `deeplink` com `deeplinkMap` dentro dele: um array com um objeto para cada link que você quer tratar de forma própria. O `deeplinkMap` é lido antes de todos os formatos acima, para links `https://` e de esquema próprio.

```json
{
    "deeplink": {
        "deeplinkMap": [
            { "path": ["/pages/onde-encontrar"], "forceWeb": true },
            { "path": ["/pages/trocas"], "forceWeb": "https://ajuda.minhaloja.com.br/trocas" },
            {
                "path": ["/collections/kits"],
                "slug": "home",
                "params": { "route": "ProductCatalog", "params": { "type": "collection", "handle": "kits-promocionais" } }
            },
            { "path": ["://ritual"], "slug": "minhaloja-ritual", "params": { "route": "Ritual" } }
        ]
    }
}
```

Onde:

- `path`: lista de trechos procurados no link inteiro (substring). Basta um casar. O primeiro objeto que casa vence, então coloque os mais específicos antes. Trecho vazio é ignorado.
- `forceWeb: true`: abre o próprio link no navegador do app.
- `forceWeb: "<url>"`: abre essa URL no navegador do app.
- `slug`: slug ou alias (`home`, `pdp`, `cart`, `account`) do Eitri-app a abrir.
- `params`: [parâmetros de inicialização](https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos) enviados ao Eitri-app, junto com `deeplink` (o link recebido).

O trecho é procurado no link como ele chegou: num link `https://` o caminho começa com `/` (`/pages/trocas`); num link de esquema próprio, não. Como a busca é por substring, `ritual` sozinho também casaria com `minhaloja://product/slug/kit-ritual` e `https://minhaloja.com.br/products/kit-ritual`, abrindo o Ritual no lugar do produto. Para um atalho de esquema próprio, comece o trecho com `://` (`://ritual` casa só com `minhaloja://ritual...`); para um caminho `https://`, use o caminho inteiro a partir da `/`.

É o lugar dos atalhos exclusivos de uma marca (como `minhaloja://ritual` no exemplo), que não entram no vocabulário fixo dos links curtos.

#### Exemplo de configuração de ambiente

```json
{
    "deeplink": {
        "deeplinkMap": [
            { "path": ["/pages/onde-encontrar"], "forceWeb": true },
            { "path": ["://ritual"], "slug": "minhaloja-ritual", "params": { "route": "Ritual" } }
        ]
    },
    "deeplinkResolver": {
        "slug": "eitri-shopping-addons-deeplink-resolver-shopify"
    }
}
```


### Criando seu próprio Deeplink Resolver

Caso as personalizações via configuração remota não atendam suas necessidades, é possível tambem criar seu próprio Eitri-app de tratamento de deeplinks.

Para isso, utilize o [`eitri create` com o parâmetro `--template`](https://docs.eitri.tech/pt/eitri-cli/#opcoes-disponiveis_1) e selecione o template `eitri-shopping-addons-deeplink-resolver`.

Desta forma, ao invés de utilizar nosso Eitri-app de tratamento de deeplinks você poderá personalizar completamente os comportamentos e código de seu Eitri-app para atender as mais variadas necessidades.

> [!WARNING]
> Após a criação, você deve incluir o **slug do seu Eitri-app** recém criado na entrada `deeplinkResolver` em sua configuração de ambiente [conforme descrito anteriormente](#deeplinkresolver).

Usando esta estratégia, sempre que seu app for aberto a partir de um deeplink, o acesso será direcionado para este Eitri-app passando como [parâmetros de inicialização]((https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos)) as informações recebidas no deeplink para que você trate da maneira mais adequada.
