import type {SupabaseClient} from '@supabase/supabase-js'
let client:Promise<SupabaseClient>|undefined
export const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
export async function cloud(){
 if(!configured) throw new Error('اتصال المتجر بخدمة الحسابات غير مهيّأ.')
 return client??=import('@supabase/supabase-js').then(({createClient})=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'qurb-auth'}}))
}
