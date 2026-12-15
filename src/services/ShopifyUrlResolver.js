// Leitura das URLs `https://` da loja Shopify (App Links no Android, Universal Links no iOS).
//
// O host não é conferido: o app nativo só entrega ao resolver os hosts do `urlMapping`, e o
// Remote Config só tem o domínio `.myshopify.com` da loja (`providerInfo.host`), não o público.
//
// Sem `Eitri` neste arquivo: ele é testado com `node --test` (tests/ShopifyUrlResolver.test.js).

// Prefixo de idioma do Shopify Markets (`/en`, `/en-us`), só no início do caminho.
const LOCALE_SEGMENT = /^[a-z]{2}(-[a-z]{2})?$/
// Handle de produto e de coleção da Shopify, depois de decodificado.
const HANDLE = /^[a-z0-9-]+$/
const NUMERIC_ID = /^\d+$/
// Páginas reservadas da loja: `/collections/vendors?q=<marca>` e `/collections/types?q=<tipo>`
// filtram o catálogo por fornecedor e por tipo. Não são coleções da Storefront API (o catálogo
// abriria vazio), então vão para o navegador do app.
const RESERVED_COLLECTIONS = ['vendors', 'types']

/**
 * Decodifica e valida um handle. Handles da Shopify são sempre minúsculos.
 * @returns {string} `''` quando o handle é malformado ou tem caractere fora de `[a-z0-9-]`
 */
const handleOf = segment => {
	try {
		const handle = decodeURIComponent(segment).toLowerCase()
		return HANDLE.test(handle) ? handle : ''
	} catch (_error) {
		return ''
	}
}

const toUrl = value => {
	const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`
	try {
		return new URL(withProtocol)
	} catch (_error) {
		return null
	}
}

const productResult = (handleSegment, searchParams) => {
	const handle = handleOf(handleSegment)
	if (!handle) return null
	const variant = searchParams.get('variant') || ''
	return NUMERIC_ID.test(variant) ? { kind: 'product', handle, variantId: variant } : { kind: 'product', handle }
}

const collectionResult = handleSegment => {
	const handle = handleOf(handleSegment)
	if (!handle || RESERVED_COLLECTIONS.includes(handle)) return null
	return handle === 'all' ? { kind: 'allProducts' } : { kind: 'collection', handle }
}

/**
 * Lê o caminho (já sem o prefixo de idioma) e devolve o destino, ou `null` quando o app não tem
 * tela para ele.
 * @param {string[]} segments segmentos do caminho como vieram na URL (ainda codificados)
 * @param {URLSearchParams} searchParams
 */
const resultForPath = (segments, searchParams) => {
	const lower = segments.map(segment => segment.toLowerCase())
	const [first, second, third, fourth] = lower

	switch (lower.length) {
		case 0:
			return { kind: 'home' }
		case 1:
			if (first === 'search') return { kind: 'search', query: (searchParams.get('q') || '').trim() }
			if (first === 'cart') return { kind: 'cart' }
			if (first === 'account') return { kind: 'shortLink', path: 'account' }
			return null
		case 2:
			if (first === 'products') return productResult(segments[1], searchParams)
			if (first === 'collections') return collectionResult(segments[1])
			if (first === 'account' && second === 'login') return { kind: 'shortLink', path: 'account' }
			if (first === 'account' && second === 'orders') return { kind: 'shortLink', path: 'account/orders' }
			return null
		case 4:
			if (first === 'collections' && third === 'products' && handleOf(segments[1])) {
				return productResult(segments[3], searchParams)
			}
			return null
		default:
			return null
	}
}

/**
 * Destino no app de uma URL da loja Shopify.
 *
 * - `/` → `home`
 * - `/products/<handle>[?variant=<n>]` e `/collections/<c>/products/<handle>` → `product`
 * - `/collections/all` → `allProducts`; `/collections/<handle>` → `collection`
 *   (`/collections/vendors` e `/collections/types` → `web`)
 * - `/search?q=<termo>` → `search` (termo decodificado, `+` vira espaço)
 * - `/cart` → `cart`
 * - `/account`, `/account/login`, `/account/orders` → `shortLink` (mesma tabela dos links curtos)
 * - qualquer outro caminho, ou handle fora de `[a-z0-9-]` → `web` (abrir a própria URL)
 * - texto que não é URL → `invalid`
 *
 * Ignora `www.`, barra final, `#fragmento`, maiúsculas e o prefixo de idioma (`/en/...`).
 *
 * @param {string} url
 * @returns {{ kind: string, [key: string]: string }}
 */
export const parseShopifyUrl = url => {
	if (typeof url !== 'string' || !url.trim()) return { kind: 'invalid' }

	const parsed = toUrl(url.trim())
	if (!parsed || !parsed.hostname) return { kind: 'invalid' }

	let segments = parsed.pathname.split('/').filter(Boolean)
	if (segments.length > 0 && LOCALE_SEGMENT.test(segments[0].toLowerCase())) {
		segments = segments.slice(1)
	}

	return resultForPath(segments, parsed.searchParams) || { kind: 'web', url: url.trim() }
}
