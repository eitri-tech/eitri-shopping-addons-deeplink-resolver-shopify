import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveDestination } from '../src/services/Destination.js'

const app = (slug, initParams) => ({ kind: 'app', slug, initParams })
const web = (url, inApp = true) => ({ kind: 'web', url, inApp })
const HOME = { kind: 'home' }
const CLOSE = { kind: 'close' }
const catalog = handle => app('home', { route: 'ProductCatalog', params: { type: 'collection', handle } })
const search = query => app('home', { route: 'Search', params: { type: 'search', query } })

const DEEPLINK_MAP = [
	{ path: ['/pages/onde-encontrar'], forceWeb: true },
	{ path: ['/collections/kits'], slug: 'home', params: { route: 'ProductCatalog', params: { type: 'collection', handle: 'kits' } } },
	{ path: ['://ritual'], slug: 'eitri-shopping-pink-cheeks-ritual', params: { route: 'Ritual' } }
]

const cases = [
	// [link, esperado] — seção 11 do plano: links https://
	['https://pinkcheeks.com.br/products/kit-corrida', app('pdp', { handle: 'kit-corrida' })],
	['https://pinkcheeks.com.br/products/kit-corrida?variant=4567', app('pdp', { handle: 'kit-corrida', variantId: '4567' })],
	['https://pinkcheeks.com.br/collections/protecao-solar/products/protetor-fps-50', app('pdp', { handle: 'protetor-fps-50' })],
	['https://pinkcheeks.com.br/collections/protecao-solar', catalog('protecao-solar')],
	['https://pinkcheeks.com.br/collections/all', app('home', { route: 'ProductCatalog', params: { type: 'search', query: '' } })],
	['https://pinkcheeks.com.br/search?q=protetor+solar', search('protetor solar')],
	['https://pinkcheeks.com.br/cart', app('cart', {})],
	['https://pinkcheeks.com.br/account', app('account', {})],
	['https://pinkcheeks.com.br/account/login', app('account', {})],
	['https://pinkcheeks.com.br/account/orders', app('account', { route: 'Orders' })],
	['https://pinkcheeks.com.br/pages/onde-encontrar', web('https://pinkcheeks.com.br/pages/onde-encontrar')],
	['https://pinkcheeks.com.br/blogs/noticias', web('https://pinkcheeks.com.br/blogs/noticias')],
	['https://www.pinkcheeks.com.br/products/kit-corrida', app('pdp', { handle: 'kit-corrida' })],
	['www.pinkcheeks.com.br/products/kit-corrida', app('pdp', { handle: 'kit-corrida' })],
	['https://pinkcheeks.com.br/products/kit-corrida?utm_source=x&utm_campaign=y', app('pdp', { handle: 'kit-corrida' })],
	['https://pinkcheeks.com.br/', HOME],
	['https://', CLOSE],

	// Links curtos
	['pinkcheeks://account', app('account', {})],
	['pinkcheeks://account/favorites', app('account', { route: 'Wishlist' })],
	['pinkcheeks://account/Favorites/', app('account', { route: 'Wishlist' })],
	['pinkcheeks://account/orders', app('account', { route: 'Orders' })],
	['pinkcheeks://account/orders?utm_source=x', app('account', { route: 'Orders' })],
	['pinkcheeks://account/qualquer-coisa', app('account', {})],
	['pinkcheeks://categories', app('home', { route: 'Categories' })],
	[
		'pinkcheeks://landingpage/criadora-modelo?title=Manu%20Cit',
		app('home', { route: 'LandingPage', landingPageName: 'criadora-modelo', title: 'Manu Cit' })
	],
	['renovabe-dev://account/favorites', app('account', { route: 'Wishlist' })],

	// Regressão: formatos atuais de esquema próprio
	['pinkcheeks://product/slug/kit-corrida', app('pdp', { handle: 'kit-corrida' })],
	['pinkcheeks://Product/Slug/kit-corrida/', app('pdp', { handle: 'kit-corrida' })],
	['pinkcheeks://product/id/123', app('pdp', { id: 'gid://shopify/Product/123' })],
	['pinkcheeks://PRODUCT/ID/123/', app('pdp', { id: 'gid://shopify/Product/123' })],
	['pinkcheeks://product/id/gid%3A%2F%2Fshopify%2FProduct%2F123', app('pdp', { id: 'gid://shopify/Product/123' })],
	['pinkcheeks://product/slug/', CLOSE],
	['pinkcheeks://product/id/', CLOSE],
	['pinkcheeks://collection/protecao-solar', catalog('protecao-solar')],
	['pinkcheeks://collection/protecao-solar/', catalog('protecao-solar')],
	['pinkcheeks://category/maquiagem', catalog('maquiagem')],
	['pinkcheeks://Collection/kits', catalog('kits')],
	['pinkcheeks://collection/', CLOSE],
	['pinkcheeks://collection/protecao%2Dsolar', catalog('protecao-solar')],
	['pinkcheeks://category/kits%20verao', catalog('kits verao')],
	['pinkcheeks://collection/%E0%A4%A', catalog('%E0%A4%A')],
	['pinkcheeks://search/protetor', search('protetor')],
	['pinkcheeks://search/protetor%20solar', search('protetor solar')],
	['pinkcheeks://search/protetor+solar', search('protetor solar')],
	['pinkcheeks://search/protetor%E0%A4%A', search('protetor%E0%A4%A')],
	['pinkcheeks://search/', search('')],
	['pinkcheeks://cart', app('cart', {})],
	['pinkcheeks://cart/', app('cart', {})],
	['pinkcheeks://home', HOME],
	['pinkcheeks://app/eitri-shopping-pink-cheeks-account?route=Wishlist', app('eitri-shopping-pink-cheeks-account', { route: 'Wishlist' })],
	[
		'pinkcheeks://app/eitri-shopping-pink-cheeks-home?route=LandingPage&landingPageName=criadora-modelo&title=Manu%20Cit',
		app('eitri-shopping-pink-cheeks-home', { route: 'LandingPage', landingPageName: 'criadora-modelo', title: 'Manu Cit' })
	],
	['pinkcheeks://app/eitri-shopping-pink-cheeks-ritual/', app('eitri-shopping-pink-cheeks-ritual', {})],
	['pinkcheeks://app/', CLOSE],
	[
		'pinkcheeks://webview/inapp/https%3A%2F%2Fpinkcheeks.com.br%2Fpages%2Fonde-encontrar',
		web('https://pinkcheeks.com.br/pages/onde-encontrar', true)
	],
	['pinkcheeks://webview/https%3A%2F%2Fpinkcheeks.com.br%2Fpages%2Fonde-encontrar', web('https://pinkcheeks.com.br/pages/onde-encontrar', false)],
	['pinkcheeks://webview/inapp/%E0%A4%A', CLOSE],
	['pinkcheeks://webview/', CLOSE],

	// Desconhecidos e vazios
	['pinkcheeks://qualquer-coisa', CLOSE],
	['pinkcheeks://ritual', CLOSE],
	['pinkcheeks://', CLOSE],
	['', CLOSE]
]

for (const [link, expected] of cases) {
	test(`resolveDestination(${JSON.stringify(link)})`, () => {
		assert.deepEqual(resolveDestination(link, undefined), expected)
	})
}

test('aceita valores que não são texto', () => {
	assert.deepEqual(resolveDestination(undefined, DEEPLINK_MAP), CLOSE)
	assert.deepEqual(resolveDestination(null, DEEPLINK_MAP), CLOSE)
	assert.deepEqual(resolveDestination({}, DEEPLINK_MAP), CLOSE)
})

test('deeplinkMap vem antes dos formatos fixos (https://)', () => {
	assert.deepEqual(resolveDestination('https://pinkcheeks.com.br/collections/kits', DEEPLINK_MAP), {
		kind: 'app',
		slug: 'home',
		initParams: {
			route: 'ProductCatalog',
			params: { type: 'collection', handle: 'kits' },
			deeplink: 'https://pinkcheeks.com.br/collections/kits'
		}
	})
})

test('deeplinkMap: forceWeb abre no navegador do app', () => {
	assert.deepEqual(
		resolveDestination('https://pinkcheeks.com.br/pages/onde-encontrar', DEEPLINK_MAP),
		web('https://pinkcheeks.com.br/pages/onde-encontrar')
	)
})

test('deeplinkMap: atalho exclusivo de esquema próprio', () => {
	assert.deepEqual(resolveDestination('pinkcheeks://ritual', DEEPLINK_MAP), {
		kind: 'app',
		slug: 'eitri-shopping-pink-cheeks-ritual',
		initParams: { route: 'Ritual', deeplink: 'pinkcheeks://ritual' }
	})
})

test('sem casamento no deeplinkMap, segue os formatos fixos', () => {
	assert.deepEqual(
		resolveDestination('pinkcheeks://product/slug/kit-ritual-de-protecao', DEEPLINK_MAP),
		app('pdp', { handle: 'kit-ritual-de-protecao' })
	)
	assert.deepEqual(
		resolveDestination('https://pinkcheeks.com.br/products/kit-ritual-de-protecao', DEEPLINK_MAP),
		app('pdp', { handle: 'kit-ritual-de-protecao' })
	)
	assert.deepEqual(resolveDestination('pinkcheeks://product/slug/kit-corrida', DEEPLINK_MAP), app('pdp', { handle: 'kit-corrida' }))
	assert.deepEqual(resolveDestination('pinkcheeks://account/favorites', DEEPLINK_MAP), app('account', { route: 'Wishlist' }))
})
