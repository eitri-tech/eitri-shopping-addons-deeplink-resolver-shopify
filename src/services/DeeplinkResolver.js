import Eitri from 'eitri-bifrost'
import { resolveDestination } from './Destination.js'
import { closeEitriApp, openBrowser, openEitriApp } from './NavigationService'
import { saveUtmParams } from './TrackingService'
import { resolveUtmParamsByQueryString } from './UtilService'

const queryOf = deeplink => {
	const queryStart = deeplink.indexOf('?')
	return queryStart === -1 ? '' : deeplink.slice(queryStart + 1)
}

const saveDeeplinkUtmParams = async deeplink => {
	try {
		await saveUtmParams(resolveUtmParamsByQueryString(queryOf(deeplink)))
	} catch (error) {
		console.error('Erro ao salvar os parâmetros UTM do deeplink', error)
	}
}

const goHome = async () => {
	try {
		await Eitri.exposedApis.appState.goHome()
	} catch (error) {
		console.error('Erro ao voltar para a home do app', error)
		closeEitriApp()
	}
}

/**
 * Abre a tela do app para um deeplink `https://` (App Link / Universal Link) ou de esquema próprio.
 * Salva as UTMs da query, escolhe o destino (Destination.js) e abre. Qualquer erro fecha o
 * resolver, e o app fica na home.
 * @param {string} deeplink `startParams.deeplink`
 * @param {unknown} deeplinkMap `deeplink.deeplinkMap` do Remote Config
 */
export const resolveDeeplink = async (deeplink, deeplinkMap) => {
	try {
		if (typeof deeplink !== 'string') {
			closeEitriApp()
			return
		}

		await saveDeeplinkUtmParams(deeplink)

		const destination = resolveDestination(deeplink, deeplinkMap)
		console.log('[deeplink-resolver]', deeplink, '→', JSON.stringify(destination))

		switch (destination.kind) {
			case 'home':
				await goHome()
				return
			case 'app':
				await openEitriApp(destination.slug, destination.initParams)
				return
			case 'web':
				await openBrowser(destination.url, destination.inApp)
				return
			default:
				closeEitriApp()
		}
	} catch (error) {
		console.error('Erro ao resolver o deeplink', error)
		closeEitriApp()
	}
}
