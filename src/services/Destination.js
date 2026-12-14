// Escolhe o destino de um deeplink, sem abrir nada. Quem abre é DeeplinkResolver.js.
//
// Ordem:
// 1. `deeplink.deeplinkMap` do Remote Config (atalhos e exceções da marca), para os dois tipos de link;
// 2. link `https://` ou `www.`: URL da loja Shopify (ShopifyUrlResolver.js);
// 3. esquema próprio: link curto (ShortLinks.js) e, depois, os formatos fixos (SchemeLinkResolver.js).
//
// Os Eitri-Apps da marca são abertos pelos aliases genéricos (`home`, `pdp`, `cart`, `account`).
//
// Sem `Eitri` neste arquivo: ele é testado com `node --test` (tests/Destination.test.js).

import { resolveDeeplinkMap } from './DeeplinkMap.js'
import { resolveShortLink } from './ShortLinks.js'
import { parseShopifyUrl } from './ShopifyUrlResolver.js'
import { parseSchemeLink, splitSchemeLink } from './SchemeLinkResolver.js'

/**
 * @typedef {{ kind: 'home' }
 *   | { kind: 'close' }
 *   | { kind: 'app', slug: string, initParams: object }
 *   | { kind: 'web', url: string, inApp: boolean }} Destination
 */

const CLOSE = { kind: 'close' }
const app = (slug, initParams) => ({ kind: 'app', slug, initParams })

/** `https://`, `http://` ou `www.` no início: link da loja, não de esquema próprio. */
export const isWebLink = deeplink => /^(https?:\/\/|www\.)/i.test(deeplink)

const fromShortLink = (path, query) => {
	const shortLink = resolveShortLink(path, query)
	return shortLink ? app(shortLink.app, shortLink.initParams) : null
}

/** @returns {Destination} */
const fromShopifyUrl = deeplink => {
	const parsed = parseShopifyUrl(deeplink)
	switch (parsed.kind) {
		case 'home':
			return { kind: 'home' }
		case 'product':
			return app('pdp', parsed.variantId ? { handle: parsed.handle, variantId: parsed.variantId } : { handle: parsed.handle })
		case 'collection':
			return app('home', { route: 'ProductCatalog', params: { type: 'collection', handle: parsed.handle } })
		case 'allProducts':
			// Catálogo de busca vazia: todos os produtos (é o padrão do ProductCatalog da PKC).
			return app('home', { route: 'ProductCatalog', params: { type: 'search', query: '' } })
		case 'search':
			return app('home', { route: 'Search', params: { type: 'search', query: parsed.query } })
		case 'cart':
			return app('cart', {})
		case 'shortLink':
			return fromShortLink(parsed.path, '') || CLOSE
		case 'web':
			// Navegador do app: no navegador externo o link da loja reabriria o app, em loop.
			return { kind: 'web', url: parsed.url, inApp: true }
		default:
			return CLOSE
	}
}

/**
 * @param {unknown} deeplink link como chegou ao resolver (`startParams.deeplink`)
 * @param {unknown} deeplinkMap `deeplink.deeplinkMap` do Remote Config
 * @returns {Destination}
 */
export const resolveDestination = (deeplink, deeplinkMap) => {
	if (typeof deeplink !== 'string' || !deeplink.trim()) return CLOSE
	const link = deeplink.trim()

	const mapped = resolveDeeplinkMap(link, deeplinkMap)
	if (mapped?.action === 'web') return { kind: 'web', url: mapped.url, inApp: true }
	if (mapped?.action === 'app') return app(mapped.slug, mapped.initParams)

	if (isWebLink(link)) return fromShopifyUrl(link)

	const { path, query } = splitSchemeLink(link)
	if (!path) return CLOSE
	return fromShortLink(path, query) || parseSchemeLink(path, query)
}
