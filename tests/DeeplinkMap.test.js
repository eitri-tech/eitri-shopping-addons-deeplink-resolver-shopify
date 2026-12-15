import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveDeeplinkMap } from '../src/services/DeeplinkMap.js'

const MAP = [
	{ path: ['/pages/onde-encontrar'], forceWeb: true },
	{ path: ['/pages/trocas'], forceWeb: 'https://ajuda.pinkcheeks.com.br/trocas' },
	{
		path: ['/collections/kits'],
		slug: 'home',
		params: { route: 'ProductCatalog', params: { type: 'collection', handle: 'kits' } }
	},
	{ path: ['://ritual'], slug: 'eitri-shopping-pink-cheeks-ritual', params: { route: 'Ritual' } },
	{ path: ['quiz', 'diagnostico'], slug: 'eitri-shopping-pink-cheeks-home' }
]

test('forceWeb: true abre o próprio link', () => {
	const link = 'https://pinkcheeks.com.br/pages/onde-encontrar?utm_source=x'
	assert.deepEqual(resolveDeeplinkMap(link, MAP), { action: 'web', url: link })
})

test('forceWeb: "<url>" abre a URL', () => {
	assert.deepEqual(resolveDeeplinkMap('https://pinkcheeks.com.br/pages/trocas', MAP), {
		action: 'web',
		url: 'https://ajuda.pinkcheeks.com.br/trocas'
	})
})

test('slug + params abre o Eitri-App com { deeplink, ...params }', () => {
	const link = 'https://pinkcheeks.com.br/collections/kits'
	assert.deepEqual(resolveDeeplinkMap(link, MAP), {
		action: 'app',
		slug: 'home',
		initParams: { deeplink: link, route: 'ProductCatalog', params: { type: 'collection', handle: 'kits' } }
	})
})

test('vale para esquema próprio (caminho sem barra inicial)', () => {
	assert.deepEqual(resolveDeeplinkMap('pinkcheeks://ritual', MAP), {
		action: 'app',
		slug: 'eitri-shopping-pink-cheeks-ritual',
		initParams: { deeplink: 'pinkcheeks://ritual', route: 'Ritual' }
	})
})

test('qualquer item de path casa; sem params manda só o deeplink', () => {
	assert.deepEqual(resolveDeeplinkMap('pinkcheeks://diagnostico', MAP), {
		action: 'app',
		slug: 'eitri-shopping-pink-cheeks-home',
		initParams: { deeplink: 'pinkcheeks://diagnostico' }
	})
})

test('casamento por substring: o primeiro que casa vence', () => {
	const map = [
		{ path: ['kits'], slug: 'primeiro' },
		{ path: ['/collections/kits'], slug: 'segundo' }
	]
	assert.equal(resolveDeeplinkMap('https://loja.com/collections/kits', map).slug, 'primeiro')
})

test('o deeplink do link vence um deeplink dentro de params', () => {
	const map = [{ path: ['x'], slug: 'a', params: { deeplink: 'outro', route: 'R' } }]
	assert.deepEqual(resolveDeeplinkMap('pinkcheeks://x', map).initParams, { deeplink: 'pinkcheeks://x', route: 'R' })
})

test('"://ritual" casa só com <esquema>://ritual; "ritual" casa também com produtos', () => {
	const shortcut = [{ path: ['://ritual'], slug: 'ritual' }]
	assert.equal(resolveDeeplinkMap('pinkcheeks://ritual', shortcut).slug, 'ritual')
	assert.equal(resolveDeeplinkMap('pinkcheeks://ritual?utm_source=x', shortcut).slug, 'ritual')
	assert.equal(resolveDeeplinkMap('pinkcheeks://product/slug/kit-ritual-de-protecao', shortcut), null)
	assert.equal(resolveDeeplinkMap('https://pinkcheeks.com.br/products/kit-ritual-de-protecao', shortcut), null)

	const loose = [{ path: ['ritual'], slug: 'ritual' }]
	assert.equal(resolveDeeplinkMap('pinkcheeks://product/slug/kit-ritual-de-protecao', loose).slug, 'ritual')
})

test('sem casamento: null', () => {
	assert.equal(resolveDeeplinkMap('https://pinkcheeks.com.br/products/kit-corrida', MAP), null)
})

test('mapa ausente ou malformado: null', () => {
	const link = 'pinkcheeks://ritual'
	assert.equal(resolveDeeplinkMap(link, undefined), null)
	assert.equal(resolveDeeplinkMap(link, null), null)
	assert.equal(resolveDeeplinkMap(link, {}), null)
	assert.equal(resolveDeeplinkMap(link, 'ritual'), null)
	assert.equal(resolveDeeplinkMap(undefined, MAP), null)
	assert.equal(resolveDeeplinkMap('', MAP), null)
})

test('entradas malformadas são ignoradas, sem derrubar as outras', () => {
	const map = [
		null,
		'ritual',
		{ path: null, slug: 'a' },
		{ path: 'ritual', slug: 'b' },
		{ path: [''], slug: 'casa-tudo' },
		{ path: ['   '], slug: 'casa-espaco' },
		{ path: [null, 42], slug: 'c' },
		{ path: ['ritual'] },
		{ path: ['ritual'], slug: '' },
		{ path: ['ritual'], forceWeb: false },
		{ path: ['ritual'], slug: 'certo', params: 'nao-objeto' }
	]
	assert.deepEqual(resolveDeeplinkMap('pinkcheeks://ritual', map), {
		action: 'app',
		slug: 'certo',
		initParams: { deeplink: 'pinkcheeks://ritual' }
	})
})

test('forceWeb vence slug na mesma entrada', () => {
	const map = [{ path: ['x'], slug: 'a', forceWeb: true }]
	assert.deepEqual(resolveDeeplinkMap('https://loja.com/x', map), { action: 'web', url: 'https://loja.com/x' })
})
