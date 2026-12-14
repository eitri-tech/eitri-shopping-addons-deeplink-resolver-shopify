import { useEffect } from 'react'
import { Window, Text } from 'eitri-luminus'
import Eitri from 'eitri-bifrost'
import { App } from 'eitri-shopping-shopify-shared'
import { deeplinkActionsExecutor } from '../services/NotificationDeepLinkService'
import { resolveDeeplink } from '../services/DeeplinkResolver'
import { closeEitriApp } from '../services/NavigationService'
import { processParams, resolveDeeplinkUtmParams } from '../services/UtilService'
import { saveUtmParams } from '../services/TrackingService'

export default function Home(props) {
	useEffect(() => {
		startHome()
		Eitri.navigation.setOnResumeListener(() => {
			closeEitriApp()
		})
	}, [])

	const startHome = async () => {
		await loadConfigs()
		await resolveContent()
	}

	const loadConfigs = async () => {
		try {
			await App.configure({ verbose: false })
		} catch (error) {
			console.error('Erro ao buscar configurações', error)
		}
	}

	// O App do eitri-shopping-shopify-shared não expõe o Remote Config: lido aqui.
	const loadDeeplinkMap = async () => {
		try {
			const remoteConfigs = await Eitri.environment.getRemoteConfigs()
			const deeplinkMap = remoteConfigs?.deeplink?.deeplinkMap
			return Array.isArray(deeplinkMap) ? deeplinkMap : []
		} catch (error) {
			console.error('Erro ao ler o deeplink.deeplinkMap do Remote Config', error)
			return []
		}
	}

	const resolveContent = async () => {
		try {
			const startParams = await Eitri.getInitializationInfos()
			if (!startParams) {
				closeEitriApp()
				return
			}

			await processStartParams(startParams)
		} catch (error) {
			console.error('Erro ao resolver parâmetros de inicialização:', error)
			closeEitriApp()
		}
	}

	const processStartParams = async startParams => {
		try {
			const { action, value, title, deeplink } = startParams
			
			if (deeplink) {
				const deeplinkMap = await loadDeeplinkMap()
				await resolveDeeplink(deeplink, deeplinkMap)
				return
			}

			if (action && value) {
				const utmParams = await resolveDeeplinkUtmParams(startParams)
				saveUtmParams(utmParams)

				const processedParameters = processParams(startParams)
				deeplinkActionsExecutor(startParams)
			}

			closeEitriApp()
		} catch (error) {
			console.error('Erro ao processar os parametros de inicializacao', error)
			closeEitriApp()
		}
	}

	return (
		<Window>
			<Text></Text>
		</Window>
	)
}
