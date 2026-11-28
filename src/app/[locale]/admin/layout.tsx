import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/sidebar'
import { createClient } from '@/lib/supabase/server'
import { isLocale } from '../dictionaries'

export default async function AdminLayout({children, params}:{children:React.ReactNode; params:Promise<{locale:string}>}) {
  const {locale} = await params
  if (!isLocale(locale)) redirect('/es/login')
  const supabase = await createClient()
  const {data:{user}} = await supabase.auth.getUser()
  if (!user) redirect(`/${locale}/login`)
  return <div className="app-shell"><Sidebar locale={locale}/><main className="main-area">{children}</main></div>
}
