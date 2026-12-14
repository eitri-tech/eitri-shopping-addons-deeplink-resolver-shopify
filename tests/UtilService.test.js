import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveUtmParamsByQueryString } from '../src/services/UtilService.js'

const cases = [
	// [query, esperado]
	['', {}],
	[undefined, {}],
	[null, {}],
	['variant=123', {}],
	['q=protetor+solar', {}],
	['utm_campaign=y', { utm_campaign: 'y', utm_source: null }],
	['utm_source=x&utm_campaign=y', { utm_campaign: 'y', utm_source: null }],
	['utm_campaign=black%20friday&utm_medium=e+mail', { utm_campaign: 'black friday', utm_medium: 'e mail', utm_source: null }],
	['variant=1&utm_campaign=y#topo', { utm_campaign: 'y', utm_source: null }],
	['UTM_Campaign=y', { UTM_Campaign: 'y', utm_source: null }],
	// Escape malformado não lança: vira U+FFFD, como no navegador.
	['utm_campaign=%E0%A4%A', { utm_campaign: '�%A', utm_source: null }]
]

for (const [query, expected] of cases) {
	test(`resolveUtmParamsByQueryString(${JSON.stringify(query)})`, () => {
		assert.deepEqual(resolveUtmParamsByQueryString(query), expected)
	})
}
