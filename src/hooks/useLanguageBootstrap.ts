'use client'
import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useGetLanguages } from '@/hooks/queries/useGetLanguages'
import { useLangCode } from '@/hooks/useLangCode'
import { getLanguageJsonDataApi } from '@/api/apiRoutes'
import {
    currentLanguageSelector,
    languageChange,
    setCurrentLanguageLabels,
    setLanguagesList,
} from '@/redux/reducers/languageSlice'

/**
 * Keeps the current language and its UI labels in step with the page URL.
 * Runs from Layout on every page; it used to live inside LanguageSwitcher,
 * which is only mounted on the home page, so visitors landing straight on an
 * article got English labels.
 *
 * The URL decides the language: bare URLs are the admin's default language
 * (src/proxy.ts redirects to the visitor's chosen language via the "lang"
 * cookie), prefixed URLs (/en/...) are that language.
 */
export const useLanguageBootstrap = () => {
    const dispatch = useDispatch()
    const urlLangCode = useLangCode()
    const currentLanguage = useSelector(currentLanguageSelector)
    const { data: languagesData } = useGetLanguages()
    const labelsLoadedFor = useRef<string | null>(null)

    useEffect(() => {
        const list = languagesData?.data?.data
        if (!list) return
        dispatch(setLanguagesList(list))

        const target = list.find(item => item.code === urlLangCode) ?? languagesData?.data?.default_language
        if (!target?.code) return

        if (currentLanguage.code !== target.code) {
            dispatch(languageChange(target))
        }
        document.documentElement.lang = target.code
        document.documentElement.dir = target.isRTL === 1 ? 'rtl' : 'ltr'
        // Labels are persisted in the browser; refresh once per page load (and on a
        // language change) so edits made in the admin panel show up.
        if (labelsLoadedFor.current !== target.code) {
            labelsLoadedFor.current = target.code
            getLanguageJsonDataApi({ language_code: target.code, platform_type: 'web' })
                .then(response => dispatch(setCurrentLanguageLabels({ data: response?.data ?? {}, lastFetch: Date.now() })))
                .catch(error => console.error('Error fetching language json data:', error))
        }
    }, [languagesData, urlLangCode, currentLanguage.code, dispatch])
}
