import type {Metadata} from 'next'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/tajawal/arabic-400.css'
import '@fontsource/tajawal/arabic-700.css'
import './globals.css'
import './product.css'
import {Preferences} from '@/components/preferences'
export const metadata:Metadata={title:'قُرب | ولاء الحيّ',description:'برنامج ولاء للمتاجر والمشاريع المحلية',manifest:'/preview/qurb.webmanifest',icons:{icon:'/preview/brand/qurb-mark.svg'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl" suppressHydrationWarning><body><Preferences/>{children}</body></html>}
