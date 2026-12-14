export const delay = async (ms) => {
    return new Promise((resolve, _reject) => setTimeout(resolve, ms))
}

export const processParams = (input) => {
    const { action, value, title, utm, ...others } = input

    // Concatena os outros parâmetros com &
    const additionalParams = Object.entries(others)
        .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
        .join('&')

    const finalValue = additionalParams ? `${value}&${additionalParams}` : value

    return {
        ...(action && { action }),
        value: finalValue,
        ...(utm && { utm }),
        ...(title && { title })
    }
}

export const resolveDeeplinkUtmParams = (startParams) => {
    const utmParams = Object.fromEntries(Object.entries(startParams).filter(([key]) => key.includes('utm')))
    return utmParams
}

/**
 * UTMs da query de um deeplink, já decodificadas (`%20` e `+` viram espaço).
 * @param {string | undefined | null} queryString query sem o `?`
 * @returns {Record<string, string | null>} `{}` quando a query não tem UTM
 */
export const resolveUtmParamsByQueryString = queryString => {
    const utmParams = {}
    if (typeof queryString !== 'string' || !queryString) return utmParams

    const params = new URLSearchParams(queryString.split('#')[0])
    for (const [key, value] of params) {
        if (key.toLowerCase().startsWith('utm')) {
            utmParams[key] = value
        }
    }

    // o utm_source será definido pelo app. Só entra quando o link tem UTM: sem isso o
    // campaign_details seria enviado para todo link com query.
    if (Object.keys(utmParams).length > 0) {
        utmParams.utm_source = null
    }

    return utmParams
}