'use client'
import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useRouter } from 'next/router'
import { webSettingSelector } from '@/redux/reducers/settingsSlice'
import { ADSENSE_TEST_MODE, getAdsenseClient } from '@/lib/adsense'
import { useTranslation } from '@/hooks/useTranslation'

declare global {
    interface Window {
        adsbygoogle?: unknown[]
    }
}

interface AdSenseUnitProps {
    /** Ad unit ID from the AdSense dashboard; nothing renders without it. */
    slot?: string
    /** "in-article" uses AdSense's fluid in-article format (between paragraphs). */
    variant?: 'display' | 'in-article'
    /** Wrap in the page container (for full-width spots such as the home page). */
    container?: boolean
    className?: string
}

/**
 * A manual Google AdSense ad unit. The AdSense loader script itself is added
 * once per page from the admin "Google Adsense" setting (see _document.tsx);
 * this only places an <ins> slot and asks AdSense to fill it.
 */
const AdSenseUnit = ({ slot, variant = 'display', container = false, className = '' }: AdSenseUnitProps) => {
    const webSetting = useSelector(webSettingSelector)
    const client = getAdsenseClient(webSetting?.google_adsense)
    const { asPath } = useRouter()
    const { t } = useTranslation()

    if (!client || !slot) return null

    return (
        <div className={`${container ? 'container' : ''} ${className}`}>
            <div className="adsenseUnit w-full overflow-hidden">
                <span className="block text-center text-xs textSecondary mb-1">{t('advertisement')}</span>
                {/* Keyed by path so client-side navigation gets a fresh slot (AdSense fills each <ins> once). */}
                <AdSenseIns key={`${slot}-${asPath}`} client={client} slot={slot} variant={variant} />
            </div>
        </div>
    )
}

const AdSenseIns = ({ client, slot, variant }: { client: string; slot: string; variant: 'display' | 'in-article' }) => {
    const insRef = useRef<HTMLModElement>(null)

    useEffect(() => {
        const ins = insRef.current
        // Strict mode runs effects twice; AdSense throws if an <ins> is pushed again.
        if (!ins || ins.getAttribute('data-adsbygoogle-status')) return
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({})
        } catch (error) {
            console.warn('AdSense push failed:', error)
        }
    }, [])

    return variant === 'in-article' ? (
        <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'block', textAlign: 'center' }}
            data-ad-client={client}
            data-ad-slot={slot}
            data-ad-layout="in-article"
            data-ad-format="fluid"
            {...(ADSENSE_TEST_MODE ? { 'data-adtest': 'on' } : {})}
        />
    ) : (
        <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'block', minHeight: 90 }}
            data-ad-client={client}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
            {...(ADSENSE_TEST_MODE ? { 'data-adtest': 'on' } : {})}
        />
    )
}

export default AdSenseUnit
