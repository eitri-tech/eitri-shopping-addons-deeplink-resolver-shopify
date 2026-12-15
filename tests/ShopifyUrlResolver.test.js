import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseShopifyUrl } from '../src/services/ShopifyUrlResolver.js'

const web = url => ({ kind: 'web', url })

const cases = [
	// [url, esperado]
	// Home
	['https://pinkcheeks.com.br', { kind: 'home' }],
	['https://pinkcheeks.com.br/', { kind: 'home' }],
	['https://pinkcheeks.com.br/?utm_source=x', { kind: 'home' }],
	['https://pinkcheeks.com.br/en', { kind: 'home' }],

	// Produto
	['https://pinkcheeks.com.br/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/products/kit-corrida/', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/products/kit-corrida#reviews', { kind: 'product', handle: 'kit-corrida' }],
	['https://www.pinkcheeks.com.br/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['www.pinkcheeks.com.br/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['http://pinkcheeks.com.br/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['HTTPS://PinkCheeks.com.br/Products/Kit-Corrida', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/en/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/en-us/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/products/kit-corrida?variant=4567', { kind: 'product', handle: 'kit-corrida', variantId: '4567' }],
	['https://pinkcheeks.com.br/products/kit-corrida?utm_source=x&variant=4567&utm_campaign=y', { kind: 'product', handle: 'kit-corrida', variantId: '4567' }],
	['https://pinkcheeks.com.br/products/kit-corrida?variant=abc', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/products/kit-corrida?variant=', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/products/kit-corrida?variant=gid://shopify/ProductVariant/1', { kind: 'product', handle: 'kit-corrida' }],
	['https://pinkcheeks.com.br/collections/protecao-solar/products/protetor-fps-50', { kind: 'product', handle: 'protetor-fps-50' }],
	[
		'https://pinkcheeks.com.br/collections/protecao-solar/products/protetor-fps-50?variant=99',
		{ kind: 'product', handle: 'protetor-fps-50', variantId: '99' }
	],
	['https://pinkcheeks.com.br/products/kit%2Dcorrida', { kind: 'product', handle: 'kit-corrida' }],

	// Coleção
	['https://pinkcheeks.com.br/collections/protecao-solar', { kind: 'collection', handle: 'protecao-solar' }],
	['https://pinkcheeks.com.br/collections/protecao-solar/', { kind: 'collection', handle: 'protecao-solar' }],
	['https://pinkcheeks.com.br/collections/protecao-solar?sort_by=price-ascending', { kind: 'collection', handle: 'protecao-solar' }],
	['https://pinkcheeks.com.br/collections/all', { kind: 'allProducts' }],
	['https://pinkcheeks.com.br/collections/ALL/', { kind: 'allProducts' }],
	// Páginas reservadas da loja (filtro por marca e por tipo): não são coleções da Storefront API
	['https://pinkcheeks.com.br/collections/vendors?q=Pink%20Cheeks', web('https://pinkcheeks.com.br/collections/vendors?q=Pink%20Cheeks')],
	['https://pinkcheeks.com.br/collections/types?q=Protetor', web('https://pinkcheeks.com.br/collections/types?q=Protetor')],
	['https://pinkcheeks.com.br/collections/Vendors/', web('https://pinkcheeks.com.br/collections/Vendors/')],
	['https://pinkcheeks.com.br/collections/vendors/products/kit-corrida', { kind: 'product', handle: 'kit-corrida' }],

	// Busca
	['https://pinkcheeks.com.br/search?q=protetor+solar', { kind: 'search', query: 'protetor solar' }],
	['https://pinkcheeks.com.br/search?q=protetor%20solar&type=product', { kind: 'search', query: 'protetor solar' }],
	['https://pinkcheeks.com.br/search?q=%20protetor%20', { kind: 'search', query: 'protetor' }],
	['https://pinkcheeks.com.br/search', { kind: 'search', query: '' }],
	['https://pinkcheeks.com.br/search/', { kind: 'search', query: '' }],

	// Sacola e conta
	['https://pinkcheeks.com.br/cart', { kind: 'cart' }],
	['https://pinkcheeks.com.br/cart/', { kind: 'cart' }],
	['https://pinkcheeks.com.br/account', { kind: 'shortLink', path: 'account' }],
	['https://pinkcheeks.com.br/account/login', { kind: 'shortLink', path: 'account' }],
	['https://pinkcheeks.com.br/account/orders', { kind: 'shortLink', path: 'account/orders' }],
	['https://pinkcheeks.com.br/account/orders/', { kind: 'shortLink', path: 'account/orders' }],

	// Navegador do app: o link vai como chegou
	['https://pinkcheeks.com.br/pages/onde-encontrar', web('https://pinkcheeks.com.br/pages/onde-encontrar')],
	['https://pinkcheeks.com.br/blogs/noticias', web('https://pinkcheeks.com.br/blogs/noticias')],
	['https://pinkcheeks.com.br/policies/privacy-policy', web('https://pinkcheeks.com.br/policies/privacy-policy')],
	['https://pinkcheeks.com.br/account/orders/123456', web('https://pinkcheeks.com.br/account/orders/123456')],
	['https://pinkcheeks.com.br/account/addresses', web('https://pinkcheeks.com.br/account/addresses')],
	['https://pinkcheeks.com.br/cart/123:1,456:2', web('https://pinkcheeks.com.br/cart/123:1,456:2')],
	['https://pinkcheeks.com.br/cart/c/abc?key=1', web('https://pinkcheeks.com.br/cart/c/abc?key=1')],
	['https://pinkcheeks.com.br/discount/BEMVINDA?redirect=/products/kit', web('https://pinkcheeks.com.br/discount/BEMVINDA?redirect=/products/kit')],
	['https://pinkcheeks.com.br/checkouts/cn/abc', web('https://pinkcheeks.com.br/checkouts/cn/abc')],
	['https://pinkcheeks.com.br/products', web('https://pinkcheeks.com.br/products')],
	['https://pinkcheeks.com.br/products/kit-corrida/extra', web('https://pinkcheeks.com.br/products/kit-corrida/extra')],
	['https://pinkcheeks.com.br/collections', web('https://pinkcheeks.com.br/collections')],
	['https://pinkcheeks.com.br/collections/protecao-solar/rosto', web('https://pinkcheeks.com.br/collections/protecao-solar/rosto')],
	['https://pinkcheeks.com.br/collections/protecao-solar/products', web('https://pinkcheeks.com.br/collections/protecao-solar/products')],
	// Handle fora de [a-z0-9-] ou malformado
	['https://pinkcheeks.com.br/products/kit_corrida', web('https://pinkcheeks.com.br/products/kit_corrida')],
	['https://pinkcheeks.com.br/products/%E3%81%82', web('https://pinkcheeks.com.br/products/%E3%81%82')],
	['https://pinkcheeks.com.br/products/%E0%A4%A', web('https://pinkcheeks.com.br/products/%E0%A4%A')],
	['https://pinkcheeks.com.br/collections/kits%20verao', web('https://pinkcheeks.com.br/collections/kits%20verao')],
	// Segmento de duas letras só é idioma quando vem primeiro
	['https://pinkcheeks.com.br/products/en', { kind: 'product', handle: 'en' }],
	['https://pinkcheeks.com.br/xx/yy/products/kit', web('https://pinkcheeks.com.br/xx/yy/products/kit')],

	// Inválidos
	['', { kind: 'invalid' }],
	['   ', { kind: 'invalid' }],
	['https://', { kind: 'invalid' }],
	['https://exa mple.com/products/x', { kind: 'invalid' }]
]

for (const [url, expected] of cases) {
	test(`parseShopifyUrl(${JSON.stringify(url)})`, () => {
		assert.deepEqual(parseShopifyUrl(url), expected)
	})
}

test('aceita valores que não são texto', () => {
	assert.deepEqual(parseShopifyUrl(undefined), { kind: 'invalid' })
	assert.deepEqual(parseShopifyUrl(null), { kind: 'invalid' })
	assert.deepEqual(parseShopifyUrl(42), { kind: 'invalid' })
})
