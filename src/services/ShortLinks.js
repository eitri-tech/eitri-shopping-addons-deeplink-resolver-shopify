// Links curtos de esquema próprio: `<esquema>://<área>/<tela>`.
//
// O vocabulário é o mesmo para todas as marcas: o link nunca leva o slug do Eitri-App da
// marca, e sim a área (`account`, `categories`, `landingpage`). Aqui ela vira o alias genérico
// (`home`, `account`) e a rota do app. Se uma tela mudar de nome ou de app, muda só esta tabela.
//
// Telas exclusivas de uma marca não entram aqui: vão no `deeplink.deeplinkMap` do Remote Config.
//
// Sem `Eitri` neste arquivo: ele é testado com `node --test` (tests/ShortLinks.test.js).

/**
 * Link curto (área/tela em minúsculas, sem barras nas pontas) → Eitri-App (alias) e `initParams`.
 * @type {Record<string, { app: string, initParams: Record<string, string> }>}
 */
export const SHORT_LINKS = {
	account: { app: 'account', initParams: {} },
	'account/favorites': { app: 'account', initParams: { route: 'Wishlist' } },
	'account/orders': { app: 'account', initParams: { route: 'Orders' } },
	categories: { app: 'home', initParams: { route: 'Categories' } }
}

const LANDING_PAGE_PREFIX = 'landingpage/'

const trimSlashes = value => value.replace(/^\/+|\/+$/g, '')

/**
 * Lê um parâmetro da query, já decodificado (`%20` e `+` viram espaço).
 * @param {string | undefined | null} queryString
 * @param {string} key
 * @returns {string} `''` quando o parâmetro não existe ou a query não pode ser lida
 */
const queryParam = (queryString, key) => {
	if (!queryString) return ''
	try {
		return new URLSearchParams(queryString).get(key) || ''
	} catch (_error) {
		return ''
	}
}

/**
 * `landingpage/<nome>`: o nome é decodificado e mantido como veio (maiúsculas e barras internas).
 * @returns {string} `''` quando não há nome ou ele não pode ser decodificado
 */
const landingPageNameOf = path => {
	const rawName = trimSlashes(path.slice(LANDING_PAGE_PREFIX.length))
	if (!rawName) return ''
	try {
		return decodeURIComponent(rawName)
	} catch (_error) {
		return ''
	}
}

/**
 * Traduz um link curto para o Eitri-App e os parâmetros de inicialização.
 *
 * A área e a tela são comparadas sem diferenciar maiúsculas e sem a barra final.
 * `account/<tela>` com tela fora da tabela abre a conta sem rota: a tela desconhecida não é
 * repassada como `route`, porque há app de conta que navega para qualquer rota.
 * A query só alimenta os UTMs, exceto o `title` da landing page.
 *
 * @param {string | undefined | null} path caminho do deeplink sem o esquema e sem a query
 * @param {string | undefined | null} queryString query do deeplink, sem o `?`
 * @returns {{ app: string, initParams: Record<string, string> } | null} `null` quando não é link curto
 */
export const resolveShortLink = (path, queryString) => {
	if (typeof path !== 'string') return null
	const trimmedPath = trimSlashes(path)
	const key = trimmedPath.toLowerCase()
	if (!key) return null

	const entry = SHORT_LINKS[key]
	if (entry) {
		return { app: entry.app, initParams: { ...entry.initParams } }
	}

	if (key.startsWith('account/')) {
		return { app: 'account', initParams: {} }
	}

	if (key.startsWith(LANDING_PAGE_PREFIX)) {
		const landingPageName = landingPageNameOf(trimmedPath)
		if (!landingPageName) return null

		const title = queryParam(queryString, 'title')
		return {
			app: 'home',
			initParams: { route: 'LandingPage', landingPageName, ...(title && { title }) }
		}
	}

	return null
}
