import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveShortLink } from '../src/services/ShortLinks.js'

const cases = [
	// [path, query, esperado]
	['account', '', { app: 'account', initParams: {} }],
	['account/', '', { app: 'account', initParams: {} }],
	['account/favorites', '', { app: 'account', initParams: { route: 'Wishlist' } }],
	['account/Favorites/', '', { app: 'account', initParams: { route: 'Wishlist' } }],
	['ACCOUNT/FAVORITES', '', { app: 'account', initParams: { route: 'Wishlist' } }],
	['account/orders', '', { app: 'account', initParams: { route: 'Orders' } }],
	['account/orders', 'utm_source=x&utm_campaign=y', { app: 'account', initParams: { route: 'Orders' } }],
	['account/qualquer-coisa', '', { app: 'account', initParams: {} }],
	['account/Wishlist', '', { app: 'account', initParams: {} }],
	['account/orders/123', '', { app: 'account', initParams: {} }],
	['categories', '', { app: 'home', initParams: { route: 'Categories' } }],
	['Categories/', '', { app: 'home', initParams: { route: 'Categories' } }],
	['landingpage/criadora-modelo', '', { app: 'home', initParams: { route: 'LandingPage', landingPageName: 'criadora-modelo' } }],
	[
		'landingpage/criadora-modelo',
		'title=Manu%20Cit',
		{ app: 'home', initParams: { route: 'LandingPage', landingPageName: 'criadora-modelo', title: 'Manu Cit' } }
	],
	[
		'landingpage/criadora-modelo',
		'title=Manu+Cit&utm_source=x',
		{ app: 'home', initParams: { route: 'LandingPage', landingPageName: 'criadora-modelo', title: 'Manu Cit' } }
	],
	['LandingPage/Black-Friday/', '', { app: 'home', initParams: { route: 'LandingPage', landingPageName: 'Black-Friday' } }],
	['landingpage/black%20friday', '', { app: 'home', initParams: { route: 'LandingPage', landingPageName: 'black friday' } }],
	['landingpage/campanhas/verao', '', { app: 'home', initParams: { route: 'LandingPage', landingPageName: 'campanhas/verao' } }],
	['landingpage/criadora-modelo', 'title=', { app: 'home', initParams: { route: 'LandingPage', landingPageName: 'criadora-modelo' } }],
	// Sem nome ou com nome malformado: não é link curto.
	['landingpage', '', null],
	['landingpage/', '', null],
	['landingpage/%E0%A4%A', '', null],
	// Formatos atuais e desconhecidos: não são links curtos.
	['product/slug/kit-corrida', '', null],
	['cart', '', null],
	['app/eitri-shopping-pink-cheeks-account', 'route=Wishlist', null],
	['accounts', '', null],
	['ritual', '', null],
	['', '', null]
]

for (const [path, query, expected] of cases) {
	test(`resolveShortLink(${JSON.stringify(path)}, ${JSON.stringify(query)})`, () => {
		assert.deepEqual(resolveShortLink(path, query), expected)
	})
}

test('aceita path e query ausentes', () => {
	assert.equal(resolveShortLink(undefined, undefined), null)
	assert.equal(resolveShortLink(null, null), null)
	assert.deepEqual(resolveShortLink('account', undefined), { app: 'account', initParams: {} })
})

test('não devolve o objeto da tabela (quem recebe pode alterar)', () => {
	const first = resolveShortLink('account/favorites', '')
	first.initParams.route = 'Outra'
	assert.deepEqual(resolveShortLink('account/favorites', ''), { app: 'account', initParams: { route: 'Wishlist' } })
})
