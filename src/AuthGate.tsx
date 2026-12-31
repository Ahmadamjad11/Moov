import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type MoovSession = { user: User; shopId: string; shopName: string; role: 'owner' | 'staff' }
const SessionContext = createContext<MoovSession | null>(null)
export const useMoovSession = () => {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useMoovSession must be used inside AuthGate')
  return value
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<MoovSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shopName, setShopName] = useState('')
  const [message, setMessage] = useState('')
  const [needsShop, setNeedsShop] = useState(false)

  const loadMembership = async (currentUser: User) => {
    if (!supabase) return
    setLoading(true)
    const { data, error } = await supabase.from('shop_members')
      .select('shop_id, role').eq('user_id', currentUser.id).limit(1).maybeSingle()
    if (error) {
      setMessage('تعذر تحميل عضوية المتجر: ' + error.message)
      setLoading(false)
      return
    }
    if (!data) {
      setSession(null)
      setNeedsShop(true)
      setLoading(false)
      return
    }
    const { data: shop, error: shopError } = await supabase.from('shops')
      .select('id, name').eq('id', data.shop_id).single()
    if (shopError || !shop) {
      setMessage('تعذر تحميل بيانات المتجر. حاول تحديث الصفحة.')
      setLoading(false)
      return
    }
    setSession({ user: currentUser, shopId: shop.id, shopName: shop.name, role: data.role })
    setNeedsShop(false)
    setLoading(false)
  }

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      const current = data.session?.user ?? null
      setUser(current)
      if (current) void loadMembership(current)
      else setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      const current = next?.user ?? null
      setUser(current)
      if (current) void loadMembership(current)
      else { setSession(null); setNeedsShop(false); setLoading(false) }
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setMessage('')
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` },
        })
    setBusy(false)
    if (result.error) { setMessage(result.error.message); return }
    if (mode === 'signup' && !result.data.session) {
      setMessage('تم إنشاء الحساب. افحص بريدك الإلكتروني لتأكيد الحساب، وبعدها ارجع وسجّل دخول.')
    } else if (result.data.user) {
      setUser(result.data.user)
      if (result.data.session) void loadMembership(result.data.user)
    }
  }

  const createShop = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase || !user || !shopName.trim()) return
    setBusy(true); setMessage('')
    const { error } = await supabase.rpc('create_moov_shop', { p_name: shopName.trim() })
    setBusy(false)
    if (error) { setMessage(error.message); return }
    await loadMembership(user)
    setMessage('تم إنشاء المتجر بنجاح.')
  }

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null); setUser(null); setNeedsShop(false)
  }

  if (!isSupabaseConfigured || !supabase) return <main className="auth-shell" dir="rtl"><section className="auth-card"><div className="auth-brand">Moov</div><h1>إعداد الاتصال</h1><p>إعدادات Supabase غير موجودة في بيئة البناء. أضف VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY إلى متغيرات GitHub Actions ثم أعد البناء.</p></section></main>
  if (loading) return <main className="auth-shell" dir="rtl"><section className="auth-card"><div className="auth-brand">Moov</div><p>جاري التحقق من الحساب...</p></section></main>

  if (session) return <SessionContext.Provider value={session}><div className="session-bar" dir="rtl"><span>المتجر: <strong>{session.shopName}</strong> · {session.role === 'owner' ? 'المالك' : 'موظف'}</span><button onClick={signOut}>تسجيل الخروج</button></div>{children}</SessionContext.Provider>

  return <main className="auth-shell" dir="rtl"><section className="auth-card">
    <div className="auth-brand">Moov</div>
    <h1>{needsShop ? 'إنشاء متجر' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}</h1>
    <p>{needsShop ? 'حسابك جاهز. أنشئ متجر المشغل حتى تبدأ بإدارة المخزون.' : 'سجّل دخولك للوصول إلى مخزون المتجر.'}</p>
    {needsShop ? <form onSubmit={createShop}>
      <label>اسم المتجر<input value={shopName} onChange={e=>setShopName(e.target.value)} required placeholder="مثال: مشغل Moov"/></label>
      <button className="auth-submit" disabled={busy}>{busy?'جاري الإنشاء...':'إنشاء المتجر'}</button>
    </form> : <form onSubmit={submitAuth}>
      <label>البريد الإلكتروني<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" /></label>
      <label>كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete={mode==='login'?'current-password':'new-password'} /></label>
      <button className="auth-submit" disabled={busy}>{busy?'يرجى الانتظار...':mode==='login'?'دخول':'إنشاء حساب'}</button>
      <button type="button" className="auth-switch" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('')}}>{mode==='login'?'ليس لديك حساب؟ أنشئ حساباً':'لديك حساب؟ سجّل الدخول'}</button>
    </form>}
    {message&&<div className="auth-message" role="status">{message}</div>}
  </section></main>
}
