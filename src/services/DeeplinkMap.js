// `deeplink.deeplinkMap` do Remote Config: atalhos e exceções de cada marca.
//
// Mesma semântica do resolver Deco (`resolveDeeplinkFromRemoteConfig`), para as marcas usarem o
// mesmo formato:
//
//   { "path": ["/pages/onde-encontrar"], "forceWeb": true }            → abre o link no navegador do app
//   { "path": ["/pages/trocas"], "forceWeb": "https://..." }           → abre a URL no navegador do app
//   { "path": ["ritual"], "slug": "<eitri-app>", "params": { ... } }   → abre o Eitri-App com { deeplink, ...params }
//
// O casamento é por substring no link inteiro e o primeiro que casa vence. Diferente do Deco,
// `path` vazio é ignorado (casaria com todo link) e entrada malformada não derruba as outras.
//
// Sem `Eitri` neste arquivo: ele é testado com `node --test` (tests/DeeplinkMap.test.js).

const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)

const matches = (deeplink, entry) =>
	isPlainObject(entry) &&
	Array.isArray(entry.path) &&
	entry.path.some(path => typeof path === 'string' && path.trim() !== '' && deeplink.indexOf(path) > -1)

const actionFor = (deeplink, entry) => {
	if (entry.forceWeb === true) return { action: 'web', url: deeplink }
	if (typeof entry.forceWeb === 'string' && entry.forceWeb.trim()) return { action: 'web', url: entry.forceWeb.trim() }
	if (typeof entry.slug === 'string' && entry.slug.trim()) {
		const params = isPlainObject(entry.params) ? entry.params : {}
		return { action: 'app', slug: entry.slug.trim(), initParams: { ...params, deeplink } }
	}
	return null
}

/**
 * Procura o link no `deeplinkMap`.
 * @param {string} deeplink link completo, como chegou ao resolver
 * @param {unknown} deeplinkMap valor de `deeplink.deeplinkMap` no Remote Config
 * @returns {{ action: 'web', url: string } | { action: 'app', slug: string, initParams: object } | null}
 *   `null` quando nenhuma entrada válida casa
 */
export const resolveDeeplinkMap = (deeplink, deeplinkMap) => {
	if (typeof deeplink !== 'string' || !deeplink || !Array.isArray(deeplinkMap)) return null

	for (const entry of deeplinkMap) {
		if (!matches(deeplink, entry)) continue
		const action = actionFor(deeplink, entry)
		if (action) return action
		console.warn('[deeplinkMap] entrada sem forceWeb nem slug, ignorada:', JSON.stringify(entry))
	}
	return null
}
