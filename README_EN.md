# Eitri Shopping Addons
[Eitri Shopping Addons](https://github.com/eitri-tech/eitri-shopping-addons) are a fast and easy way to integrate common provider resources into your Eitri applications. You just need to set your Eitri-Apps to use the selected addon wherever you need to use it.

## Deeplink Resolver
The Eitri Deeplink Resolver is a plug-n-play addon for Eitri App Shopping applications.

With it, you can give your app the ability to interpret and redirect to the correct page for most standard e-commerce deeplinks, such as category, product, collections, favorites, my account pages, and much more.

Additionally, you can configure custom rules and paths for your deeplinks through your application's remote configuration.

You can also create a copy of the Deeplink Resolver in your application to further customize behaviors using our template.

### Supported Deeplinks (Shopify)

To know more about supported deeplinks go to [our deeplink documentation](https://docs.eitri.tech/en/eitri-shopping/deeplinks/).

The resolver opens the brand's Eitri-apps through the `home`, `pdp`, `cart` and `account` aliases. A link is read in this order:

1. [`deeplink.deeplinkMap`](#deeplinks) from the Remote Config, for both kinds of link;
2. store `https://` link;
3. custom-scheme short link;
4. fixed custom-scheme formats.

A link that matches none of them closes the resolver and the app stays on the home screen. The query of any link (`utm_*`) sends the `campaign_details` event.

#### Store `https://` links (App Links and Universal Links)

| URL | Opens |
| --- | --- |
| `/` | app home |
| `/products/<handle>` | PDP (`{ handle }`) |
| `/products/<handle>?variant=<id>` | PDP with the variant (`{ handle, variantId }`) |
| `/collections/<collection>/products/<handle>` | PDP |
| `/collections/all` | catalog with every product (`{ route: 'ProductCatalog', params: { type: 'search', query: '' } }`) |
| `/collections/<handle>` | collection catalog (`{ route: 'ProductCatalog', params: { type: 'collection', handle } }`) |
| `/collections/vendors?q=<vendor>`, `/collections/types?q=<type>` | in-app browser (store filters, not collections) |
| `/search?q=<term>` | search (`{ route: 'Search', params: { type: 'search', query } }`) |
| `/cart` | cart |
| `/account`, `/account/login` | account |
| `/account/orders` | My orders (same as `<scheme>://account/orders`) |
| any other path (`/pages/...`, `/blogs/...`, `/policies/...`, `/account/orders/<id>`, `/cart/<variant>:<qty>`, `/discount/...`) | the URL itself in the **in-app** browser |

- The host is not checked: the native app only hands the resolver the domains registered in it.
- `www.`, trailing slash, `#fragment`, upper case and the Shopify Markets language prefix (`/en/products/...`) are ignored.
- A handle with characters outside `[a-z0-9-]` opens in the in-app browser. `variant` is passed on only when it is a number.
- Unhandled paths open in the in-app browser, not the external one: with the domain verified, the external browser would reopen the app in a loop.

#### Custom-scheme short links

The vocabulary is the same for every brand: the link names the area, never the brand's Eitri-app slug.

| Link | Opens | Parameters sent |
| --- | --- | --- |
| `<scheme>://account` | account (profile or login) | `{}` |
| `<scheme>://account/favorites` | Favorites | `{ route: 'Wishlist' }` |
| `<scheme>://account/orders` | My orders | `{ route: 'Orders' }` |
| `<scheme>://categories` | Categories | `{ route: 'Categories' }` |
| `<scheme>://landingpage/<name>` | CMS landing page | `{ route: 'LandingPage', landingPageName }` |
| `<scheme>://landingpage/<name>?title=<title>` | landing page with a title | `{ route: 'LandingPage', landingPageName, title }` |

- Area and screen are case-insensitive and accept a trailing slash (`account/Favorites/` = `account/favorites`).
- `account/<other-screen>` opens the account with no route, like `account`.
- The landing page `<name>` is decoded and kept as it came. URL-encode the `title` (`Manu%20Cit`).
- Screens that only one brand has go in the [`deeplinkMap`](#deeplinks), not here.

> [!WARNING]
> Short links depend on the brand's app accepting the route (checked on 2026-12-14):
> - **Pink Cheeks:** all of them work.
> - **DLK:** `favorites` and `orders` only after login; **no landing page** (the app navigates to the route anyway and opens an empty screen).
> - **Sawary and RenovaBe:** the account ignores `route`, so `favorites` and `orders` open the account; **no landing page** (empty screen).

#### Fixed custom-scheme formats

| Link | Opens |
| --- | --- |
| `<scheme>://product/slug/<handle>` | PDP |
| `<scheme>://product/id/<id>` | PDP (a number becomes `gid://shopify/Product/<id>`) |
| `<scheme>://collection/<handle>`, `<scheme>://category/<handle>` | collection catalog |
| `<scheme>://search/<term>` | search (the term is decoded: `sun%20screen` and `sun+screen` become "sun screen") |
| `<scheme>://cart` | cart |
| `<scheme>://home` | app home |
| `<scheme>://webview/inapp/<encoded url>` | the URL in the in-app browser |
| `<scheme>://webview/<encoded url>` | the URL in the external browser |

Prefixes are case-insensitive. The scheme accepts hyphens and digits (`renovabe-dev://`).

#### Open any Eitri-app

`<scheme>://app/<eitri-app-slug>?key=value` opens the Eitri-app with that slug and hands the query over as [initialization parameters](https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos). Use it when the vocabulary above does not cover the screen.

```
mystore://app/mystore-ritual?route=Ritual&routineSlug=whey-protein
```

The Eitri-app receives `{ route: 'Ritual', routineSlug: 'whey-protein' }` from `Eitri.getInitializationInfos()`. Values arrive as strings: convert whatever must be a number or boolean. URL-encode the values (`encodeURIComponent`).

### Enabling the Default Deeplink Resolver (For Shopify)

To enable the deeplink resolver with default behaviors, follow these steps:

1. Access the [Eitri Console](https://console.eitri.tech/) and go to `Applications`
2. Select the application where you want to configure the Deeplink Resolver and then access `Your environments`
3. Click `Configure` on the desired environment and look for the `Custom settings` section to edit them
4. Click `Edit settings` and carefully modify the presented JSON and include the information described in the next sections (`deeplinkResolver` and, if necessary, `deeplink`).
5. Request the Eitri team to activate the Deeplink Resolver for your app (Not necessary if you create [your own deeplink resolver](#creating-your-own-deeplink-resolver))

> [!IMPORTANT]
> When changing the remote settings of an environment, pay attention to the JSON syntax as the effect of changes is immediate and you may break your app if the JSON is malformed.

#### deeplinkResolver

Include the `deeplinkResolver` with the slug of our Eitri-app anywhere in the root of the JSON to enable deeplink processing support.

This entry defines which Eitri-app will be responsible for processing your deeplinks.

```json
    "deeplinkResolver": {
        "slug": "eitri-shopping-addons-deeplink-resolver-shopify"
    }
```

### Customizing Deeplinks for Your App

In addition to the default deeplinks, you can define custom deeplinks for your app to further expand the possibilities of handling and opening pages in your application. To do this, include the information in your environment configuration as described below.

#### deeplinks

Add `deeplink` with `deeplinkMap` inside it to the root of the JSON: an array with one object for each link you want to handle your own way. The `deeplinkMap` is read before every format above, for `https://` and custom-scheme links.

```json
{
    "deeplink": {
        "deeplinkMap": [
            { "path": ["/pages/where-to-buy"], "forceWeb": true },
            { "path": ["/pages/returns"], "forceWeb": "https://help.mystore.com/returns" },
            {
                "path": ["/collections/kits"],
                "slug": "home",
                "params": { "route": "ProductCatalog", "params": { "type": "collection", "handle": "promo-kits" } }
            },
            { "path": ["://ritual"], "slug": "mystore-ritual", "params": { "route": "Ritual" } }
        ]
    }
}
```

Where:

- `path`: list of snippets searched for in the whole link (substring). One match is enough. The first object that matches wins, so put the most specific ones first. Empty snippets are ignored.
- `forceWeb: true`: opens the link itself in the in-app browser.
- `forceWeb: "<url>"`: opens that URL in the in-app browser.
- `slug`: slug or alias (`home`, `pdp`, `cart`, `account`) of the Eitri-app to open.
- `params`: [initialization parameters](https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos) sent to the Eitri-app, together with `deeplink` (the link received).

The snippet is searched for in the link as it arrived: in an `https://` link the path starts with `/` (`/pages/returns`); in a custom-scheme link it does not. Because matching is by substring, a bare `ritual` would also match `mystore://product/slug/ritual-kit` and `https://mystore.com/products/ritual-kit`, opening the Ritual instead of the product. For a custom-scheme shortcut, start the snippet with `://` (`://ritual` only matches `mystore://ritual...`); for an `https://` path, use the whole path from the `/`.

This is where shortcuts that only one brand has go (like `mystore://ritual` in the example); they are not part of the fixed short-link vocabulary.

#### Example Environment Configuration

```json
{
    "deeplink": {
        "deeplinkMap": [
            { "path": ["/pages/where-to-buy"], "forceWeb": true },
            { "path": ["://ritual"], "slug": "mystore-ritual", "params": { "route": "Ritual" } }
        ]
    },
    "deeplinkResolver": {
        "slug": "eitri-shopping-addons-deeplink-resolver-shopify"
    }
}
```


### Creating Your Own Deeplink Resolver

If remote configuration customizations do not meet your needs, you can also create your own Eitri-app for handling deeplinks.

To do this, use [`eitri create` with the `--template` parameter](https://docs.eitri.tech/en/eitri-cli/#available-options_1) and select the `eitri-shopping-addons-deeplink-resolver` template.

This way, instead of using our Eitri-app for deeplink handling, you can fully customize the behaviors and code of your Eitri-app to meet the most varied needs.

> [!WARNING]
> After creation, you must include the **slug of your newly created Eitri-app** in the `deeplinkResolver` entry in your environment configuration [as previously described](#deeplinkresolver).

Using this strategy, whenever your app is opened from a deeplink, access will be directed to this Eitri-app, passing the information received in the deeplink as [initialization parameters]((https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos)) so you can handle it in the most appropriate way.
