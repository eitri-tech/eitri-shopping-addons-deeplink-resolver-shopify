// Formatos fixos dos deeplinks de esquema próprio (`<esquema>://<caminho>`).
// Os links curtos (`account`, `categories`, `landingpage`) ficam em ShortLinks.js e são
// testados antes destes.
//
// Sem `Eitri` neste arquivo: ele é testado com `node --test` (tests/Destination.test.js).

const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//

const trimSlashes = value => value.replace(/^\/+|\/+$/g, '')

const safeDecode = value => {
	try {
		return { ok: true, value: decodeURIComponent(value) }
	} catch (_error) {
		return { ok: false, value }
	}
}

/**
 * Separa o caminho e a query de um deeplink de esquema próprio. O esquema aceita hífen e número
 * (ex.: `renovabe-dev://`).
 * @param {string} deeplink
 * @returns {{ path: string, query: string }}
 */
export const splitSchemeLink = deeplink => {
	const withoutScheme = deeplink.replace(SCHEME, '')
	const queryStart = withoutScheme.indexOf('?')
	if (queryStart === -1) return { path: withoutScheme, query: '' }
	return { path: withoutScheme.slice(0, queryStart), query: withoutScheme.slice(queryStart + 1) }
}

/**
 * Lê a query do deeplink como parâmetros de inicialização.
 * Os valores chegam como string: quem recebe converte o que precisar ser número ou booleano.
 * @returns {Record<string, string>} `{}` quando não há query
 */
const queryParamsOf = queryString => (queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {})

const CLOSE = { kind: 'close' }
const app = (slug, initParams) => ({ kind: 'app', slug, initParams })

/** Resto do caminho depois do prefixo, sem barras nas pontas. */
const rest = (path, prefixLength) => trimSlashes(path.slice(prefixLength))

/**
 * Destino de um deeplink de esquema próprio nos formatos fixos.
 *
 * | Caminho | Destino |
 * | --- | --- |
 * | `product/id/<id>` | PDP com `id` (número vira `gid://shopify/Product/<id>`) |
 * | `product/slug/<handle>` | PDP com `handle` |
 * | `collection/<handle>`, `category/<handle>` | catálogo da coleção |
 * | `search/<termo>` | busca com o termo decodificado |
 * | `home` | home do app |
 * | `cart` | sacola |
 * | `app/<slug>?chave=valor` | o Eitri-App do slug, com a query como parâmetros |
 * | `webview/[inapp/]<url codificada>` | a URL no navegador (do app, com `inapp/`) |
 *
 * Os prefixos não diferenciam maiúsculas. Caminho desconhecido → `close` (o app fica na home).
 *
 * @param {string} path caminho sem o esquema e sem a query
 * @param {string} query query sem o `?`
 * @returns {{ kind: 'home' } | { kind: 'close' } | { kind: 'app', slug: string, initParams: object } | { kind: 'web', url: string, inApp: boolean }}
 */
export const parseSchemeLink = (path, query) => {
	const lower = path.toLowerCase()

	if (lower.startsWith('product/id/')) {
		const decoded = safeDecode(rest(path, 'product/id/'.length))
		const id = decoded.value
		if (!id) return CLOSE
		return app('pdp', { id: /^\d+$/.test(id) ? `gid://shopify/Product/${id}` : id })
	}

	if (lower.startsWith('product/slug/')) {
		const handle = safeDecode(rest(path, 'product/slug/'.length)).value
		return handle ? app('pdp', { handle }) : CLOSE
	}

	if (lower.startsWith('category/') || lower.startsWith('collection/')) {
		const handle = safeDecode(rest(path, path.indexOf('/') + 1)).value
		return handle ? app('home', { route: 'ProductCatalog', params: { type: 'collection', handle } }) : CLOSE
	}

	if (lower.startsWith('search/')) {
		const rawTerm = rest(path, 'search/'.length).replace(/\+/g, ' ')
		const query = safeDecode(rawTerm).value.trim()
		return app('home', { route: 'Search', params: { type: 'search', query } })
	}

	const trimmedLower = trimSlashes(lower)

	if (trimmedLower === 'home') return { kind: 'home' }

	// Nenhum app de sacola lê parâmetros de inicialização.
	if (trimmedLower === 'cart' || lower.startsWith('cart/')) return app('cart', {})

	if (lower.startsWith('app/')) {
		const slug = rest(path, 'app/'.length)
		return slug ? app(slug, queryParamsOf(query)) : CLOSE
	}

	if (lower.startsWith('webview/inapp/') || lower.startsWith('webview/')) {
		const inApp = lower.startsWith('webview/inapp/')
		const decoded = safeDecode(path.slice(inApp ? 'webview/inapp/'.length : 'webview/'.length))
		if (!decoded.ok || !decoded.value) return CLOSE
		return { kind: 'web', url: decoded.value, inApp }
	}

	return CLOSE
}
