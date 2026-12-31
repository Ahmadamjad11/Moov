import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useMoovSession } from './AuthGate'
import { supabase } from './lib/supabase'

type Language = 'ar' | 'en'
type Section = 'dashboard' | 'inventory' | 'withdrawals' | 'activity'
type FabricModel = { id: string; name: string }
type Shade = { id: string; modelId: string; name: string }
type Roll = { id: string; number: string; shadeId: string; initialMeters: number; remainingMeters: number; createdAt: string }
type Withdrawal = { id: string; rollId: string; meters: number; staff: string; customer: string; date: string; createdAt: string }
type Activity = { id: string; action: string; details: string; date: string }
type Store = { models: FabricModel[]; shades: Shade[]; rolls: Roll[]; withdrawals: Withdrawal[]; activities: Activity[] }
const emptyStore: Store = { models: [], shades: [], rolls: [], withdrawals: [], activities: [] }
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const shiftDate = (date: string, days: number) => { const [year, month, day] = date.split('-').map(Number); const value = new Date(Date.UTC(year, month - 1, day + days)); return value.toISOString().slice(0, 10) }
const copy = {
  ar: {
    subtitle:'إدارة مخزون الأقمشة', dashboard:'الرئيسية', inventory:'المخزون', withdrawals:'السحوبات', activity:'سجل العمليات',
    welcome:'إدارة مخزونك، بوضوح وسهولة.', intro:'تابع رولات الزيبرة والبرادي وحركات السحب من مكان واحد.',
    rolls:'إجمالي الرولات', meters:'الأمتار المتاحة', todayOut:'سحوبات اليوم (م)', models:'الموديلات', quick:'الوصول السريع',
    manage:'إدارة المخزون', record:'تسجيل سحب', history:'مراجعة العمليات', latest:'آخر العمليات', noActivity:'لا توجد عمليات مسجلة بعد',
    addModel:'إضافة موديل', modelName:'اسم الموديل', addShade:'إضافة درجة', shadeName:'اسم / رقم الدرجة', chooseModel:'اختر الموديل',
    addRoll:'إضافة رولة', rollNo:'رقم الرولة', chooseShade:'اختر الدرجة', initial:'الكمية عند الإدخال (متر)', remaining:'المتبقي',
    save:'حفظ', cancel:'إلغاء', search:'ابحث برقم الرولة أو الموديل أو الدرجة', model:'الموديل', shade:'الدرجة',
    action:'إجراء', delete:'حذف', edit:'تعديل', withdraw:'سحب من رولة', metersTaken:'كمية السحب بالمتر', staff:'اسم الموظف',
    customer:'اسم الزبون (اختياري)', selectRoll:'ابحث واختر رقم الرولة', submitWithdrawal:'تأكيد السحب', available:'المتاح',
    date:'التاريخ', amount:'الكمية', noRolls:'لا توجد رولات. أضف موديل ودرجة ورولة أولاً.',
    noMatch:'لا توجد نتائج', invalid:'تأكد من صحة البيانات والكمية المتاحة.', confirmDelete:'متأكد من الحذف؟',
    onlyToday:'يمكن تعديل أو حذف سحب اليوم فقط.', editWithdrawal:'تعديل السحب', update:'تحديث', period:'الفترة',
    from:'من تاريخ', to:'إلى تاريخ', totalPeriod:'إجمالي الأمتار المسحوبة', export:'تصدير المخزون CSV (يفتح في Excel)',
    localWarning:'البيانات محفوظة بشكل مشترك على قاعدة بيانات المتجر.', theme:'تغيير المظهر', language:'تغيير اللغة', empty:'لا توجد بيانات بعد', roll:'الرولة',
    modelAdded:'تمت إضافة موديل', shadeAdded:'تمت إضافة درجة', rollAdded:'تمت إضافة رولة', withdrawalAdded:'تم تسجيل السحب',
    withdrawalEdited:'تم تعديل السحب', deleted:'تم الحذف', metersUnit:'متر', noModel:'أضف موديل أولاً',
    select:'اختر', today:'اليوم', week:'آخر 7 أيام', month:'هذا الشهر', custom:'فترة مخصصة', notes:'التفاصيل',
    activityAdd:'إضافة', activityEdit:'تعديل', activityDelete:'حذف', remainingHint:'المتبقي بعد السحب'
  },
  en: {
    subtitle:'Fabric inventory management', dashboard:'Dashboard', inventory:'Inventory', withdrawals:'Withdrawals', activity:'Activity log',
    welcome:'Manage your fabric stock, clearly and simply.', intro:'Track zebra and curtain fabric rolls and withdrawals in one place.',
    rolls:'Total rolls', meters:'Available meters', todayOut:"Today's withdrawals (m)", models:'Models', quick:'Quick access',
    manage:'Manage inventory', record:'Record withdrawal', history:'Review activity', latest:'Recent activity', noActivity:'No activity recorded yet',
    addModel:'Add model', modelName:'Model name', addShade:'Add shade', shadeName:'Shade name / number', chooseModel:'Choose model',
    addRoll:'Add roll', rollNo:'Roll number', chooseShade:'Choose shade', initial:'Starting quantity (meters)', remaining:'Remaining',
    save:'Save', cancel:'Cancel', search:'Search roll number, model or shade', model:'Model', shade:'Shade',
    action:'Action', delete:'Delete', edit:'Edit', withdraw:'Withdraw from roll', metersTaken:'Withdrawal in meters', staff:'Staff name',
    customer:'Customer name (optional)', selectRoll:'Search and select roll number', submitWithdrawal:'Confirm withdrawal', available:'Available',
    date:'Date', amount:'Quantity', noRolls:'No rolls yet. Add a model, shade and roll first.',
    noMatch:'No results', invalid:'Check the details and available quantity.', confirmDelete:'Are you sure you want to delete?',
    onlyToday:'Only today\'s withdrawals can be edited or deleted.', editWithdrawal:'Edit withdrawal', update:'Update', period:'Period',
    from:'From', to:'To', totalPeriod:'Total meters withdrawn', export:'Export inventory CSV (Excel compatible)',
    localWarning:'Data is shared securely through the shop database.', theme:'Toggle appearance', language:'Change language', empty:'No data yet', roll:'Roll',
    modelAdded:'Model added', shadeAdded:'Shade added', rollAdded:'Roll added', withdrawalAdded:'Withdrawal saved',
    withdrawalEdited:'Withdrawal updated', deleted:'Deleted', metersUnit:'m', noModel:'Add a model first',
    select:'Select', today:'Today', week:'Last 7 days', month:'This month', custom:'Custom range', notes:'Details',
    activityAdd:'Added', activityEdit:'Edited', activityDelete:'Deleted', remainingHint:'Remaining after withdrawal'
  }
}
export default function App() {
  const { shopId, user } = useMoovSession()
  const [language, setLanguage] = useState<Language>('ar')
  const [dark, setDark] = useState(false)
  const [section, setSection] = useState<Section>('dashboard')
  const [store, setStore] = useState<Store>(emptyStore)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [modelName, setModelName] = useState('')
  const [shadeModel, setShadeModel] = useState('')
  const [shadeName, setShadeName] = useState('')
  const [rollNo, setRollNo] = useState('')
  const [rollShade, setRollShade] = useState('')
  const [rollMeters, setRollMeters] = useState('')
  const [withdrawRoll, setWithdrawRoll] = useState('')
  const [withdrawMeters, setWithdrawMeters] = useState('')
  const [staff, setStaff] = useState('')
  const [customer, setCustomer] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [range, setRange] = useState('month')
  const [from, setFrom] = useState(today().slice(0,8)+'01')
  const [to, setTo] = useState(today())
  const [loadingData, setLoadingData] = useState(true)
  const t = copy[language]
  const ar = language === 'ar'

  const refreshStore = async () => {
    if (!supabase) return
    const [modelsRes, shadesRes, rollsRes, withdrawalsRes, activityRes] = await Promise.all([
      supabase.from('fabric_models').select('id,name').eq('shop_id',shopId).order('created_at'),
      supabase.from('fabric_shades').select('id,model_id,name').eq('shop_id',shopId).order('created_at'),
      supabase.from('fabric_rolls').select('id,roll_number,shade_id,initial_meters,remaining_meters,created_at').eq('shop_id',shopId).order('created_at',{ascending:false}),
      supabase.from('fabric_withdrawals').select('id,roll_id,meters,staff_name,customer_name,withdrawal_date,created_at').eq('shop_id',shopId).order('created_at',{ascending:false}),
      supabase.from('activity_logs').select('id,action,details,created_at').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(200)
    ])
    const error = modelsRes.error || shadesRes.error || rollsRes.error || withdrawalsRes.error || activityRes.error
    if (error) throw error
    setStore({
      models:(modelsRes.data??[]).map(x=>({id:x.id,name:x.name})),
      shades:(shadesRes.data??[]).map(x=>({id:x.id,modelId:x.model_id,name:x.name})),
      rolls:(rollsRes.data??[]).map(x=>({id:x.id,number:x.roll_number,shadeId:x.shade_id,initialMeters:Number(x.initial_meters),remainingMeters:Number(x.remaining_meters),createdAt:x.created_at})),
      withdrawals:(withdrawalsRes.data??[]).map(x=>({id:x.id,rollId:x.roll_id,meters:Number(x.meters),staff:x.staff_name,customer:x.customer_name,date:x.withdrawal_date,createdAt:x.created_at})),
      activities:(activityRes.data??[]).map(x=>({id:String(x.id),action:x.action,details:typeof x.details==='string'?x.details:((x.details as {text?:string}|null)?.text??JSON.stringify(x.details??{})),date:x.created_at}))
    })
  }
  const reportError = (error: unknown) => {
    const message = error && typeof error === 'object' && 'message' in error ? String((error as {message:unknown}).message) : String(error)
    setNotice(ar ? 'تعذر حفظ العملية: '+message : 'Could not save: '+message)
  }
  const addActivity = async (action:string, details:string) => {
    if (!supabase) throw new Error('Supabase is not configured')
    const { error } = await supabase.from('activity_logs').insert({shop_id:shopId,actor_user_id:user.id,action,details:{text:details}})
    if (error) throw error
  }
  useEffect(() => {
    let alive = true
    setLoadingData(true)
    refreshStore().catch(reportError).finally(()=>{if(alive)setLoadingData(false)})
    return ()=>{alive=false}
  }, [shopId])
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 4200); return () => window.clearTimeout(timer) } }, [notice])
  const addModel = async () => {
    const name=modelName.trim()
    if(!name || store.models.some(x=>x.name.toLowerCase()===name.toLowerCase())) return
    if(!supabase) return
    try { const {error}=await supabase.from('fabric_models').insert({shop_id:shopId,name}); if(error) throw error; await addActivity('inventory.model_added',name); await refreshStore(); setModelName(''); setNotice(t.modelAdded) } catch(e){reportError(e)}
  }
  const addShade = async () => {
    const name=shadeName.trim()
    if(!shadeModel||!name||store.shades.some(x=>x.modelId===shadeModel&&x.name.toLowerCase()===name.toLowerCase())) return
    if(!supabase) return
    try { const {error}=await supabase.from('fabric_shades').insert({shop_id:shopId,model_id:shadeModel,name}); if(error) throw error; const model=store.models.find(x=>x.id===shadeModel)?.name??''; await addActivity('inventory.shade_added',model+' / '+name); await refreshStore(); setShadeName(''); setNotice(t.shadeAdded) } catch(e){reportError(e)}
  }
  const addRoll = async () => {
    const qty=Number(rollMeters), number=rollNo.trim()
    if(!number||!rollShade||!Number.isFinite(qty)||qty<=0||store.rolls.some(x=>x.number.toLowerCase()===number.toLowerCase())) return
    if(!supabase) return
    try { const {error}=await supabase.from('fabric_rolls').insert({shop_id:shopId,roll_number:number,shade_id:rollShade,initial_meters:qty}); if(error) throw error; await addActivity('inventory.roll_added',number+' · '+qty+' '+t.metersUnit); await refreshStore(); setRollNo(''); setRollMeters(''); setNotice(t.rollAdded) } catch(e){reportError(e)}
  }
  const saveWithdrawal = async () => {
    const qty=Number(withdrawMeters), roll=store.rolls.find(x=>x.id===withdrawRoll)
    if(!roll||!Number.isFinite(qty)||qty<=0||!staff.trim()){setNotice(t.invalid);return}
    if(!editing&&qty>roll.remainingMeters){setNotice(t.invalid);return}
    if(!supabase)return
    try {
      const result = editing
        ? await supabase.rpc('edit_today_fabric_withdrawal',{p_shop_id:shopId,p_withdrawal_id:editing,p_new_roll_id:roll.id,p_new_meters:qty,p_staff_name:staff.trim(),p_customer_name:customer.trim()})
        : await supabase.rpc('record_fabric_withdrawal',{p_shop_id:shopId,p_roll_id:roll.id,p_meters:qty,p_staff_name:staff.trim(),p_customer_name:customer.trim()})
      if(result.error) throw result.error
      await refreshStore()
      setEditing(null);setWithdrawMeters('');setStaff('');setCustomer('')
      setNotice(editing?t.withdrawalEdited:t.withdrawalAdded)
    } catch(e){reportError(e)}
  }
  const startEdit = (w:Withdrawal) => {
    if(w.date!==today()){setNotice(t.onlyToday);return}
    setEditing(w.id);setWithdrawRoll(w.rollId);setWithdrawMeters(String(w.meters));setStaff(w.staff);setCustomer(w.customer);setSection('withdrawals')
  }
  const deleteWithdrawal = async (w:Withdrawal) => {
    if(w.date!==today()){setNotice(t.onlyToday);return}
    if(!window.confirm(t.confirmDelete)||!supabase)return
    try { const {error}=await supabase.rpc('delete_today_fabric_withdrawal',{p_shop_id:shopId,p_withdrawal_id:w.id}); if(error)throw error; await refreshStore(); setNotice(t.deleted) } catch(e){reportError(e)}
  }
  const deleteRoll = async (r:Roll) => {
    if(store.withdrawals.some(w=>w.rollId===r.id)){setNotice(ar?'لا يمكن حذف رولة لها سحوبات مسجلة.':'Cannot delete a roll with withdrawal records.');return}
    if(!window.confirm(t.confirmDelete)||!supabase)return
    try { const {error}=await supabase.from('fabric_rolls').delete().eq('id',r.id).eq('shop_id',shopId);if(error)throw error;await addActivity('inventory.roll_deleted',r.number);await refreshStore();setNotice(t.deleted) } catch(e){reportError(e)}
  }
  const deleteShade = async (s:Shade) => {
    if(store.rolls.some(r=>r.shadeId===s.id)){setNotice(ar?'لا يمكن حذف درجة مرتبطة برولات.':'Cannot delete a shade that has rolls.');return}
    if(!window.confirm(t.confirmDelete)||!supabase)return
    try { const {error}=await supabase.from('fabric_shades').delete().eq('id',s.id).eq('shop_id',shopId);if(error)throw error;await addActivity('inventory.shade_deleted',s.name);await refreshStore();setNotice(t.deleted) } catch(e){reportError(e)}
  }
  const deleteModel = async (m:FabricModel) => {
    const shadeIds=store.shades.filter(s=>s.modelId===m.id).map(s=>s.id)
    if(store.rolls.some(r=>shadeIds.includes(r.shadeId))){setNotice(ar?'لا يمكن حذف موديل يحتوي على رولات.':'Cannot delete a model that has rolls.');return}
    if(!window.confirm(t.confirmDelete)||!supabase)return
    try { if(shadeIds.length){const shadesDelete=await supabase.from('fabric_shades').delete().eq('shop_id',shopId).in('id',shadeIds);if(shadesDelete.error)throw shadesDelete.error} const {error}=await supabase.from('fabric_models').delete().eq('id',m.id).eq('shop_id',shopId);if(error)throw error;await addActivity('inventory.model_deleted',m.name);await refreshStore();setNotice(t.deleted) } catch(e){reportError(e)}
  }
  const filteredRolls = useMemo(()=>store.rolls.filter(r=>{
    const s=store.shades.find(x=>x.id===r.shadeId), m=store.models.find(x=>x.id===s?.modelId)
    return [r.number,s?.name,m?.name].some(v=>v?.toLowerCase().includes(query.toLowerCase()))
  }),[store,query])
  const periodStart = range==='today'?today():range==='week'?shiftDate(today(),-6):range==='month'?today().slice(0,8)+'01':from
  const periodEnd = range==='custom'?to:today()
  const periodWithdrawals=store.withdrawals.filter(w=>w.date>=periodStart&&w.date<=periodEnd)
  const periodTotal=periodWithdrawals.reduce((sum,w)=>sum+w.meters,0)
  const todayTotal=store.withdrawals.filter(w=>w.date===today()).reduce((sum,w)=>sum+w.meters,0)
  const exportInventory=()=>{
    const rows=[[t.rollNo,t.model,t.shade,t.initial,t.remaining],...store.rolls.map(r=>{const s=store.shades.find(x=>x.id===r.shadeId),m=store.models.find(x=>x.id===s?.modelId);return [r.number,m?.name??'',s?.name??'',r.initialMeters,r.remainingMeters]})]
    const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='moov-inventory.csv';a.click();URL.revokeObjectURL(url)
  }
  const rollLabel=(r:Roll)=>{const s=store.shades.find(x=>x.id===r.shadeId),m=store.models.find(x=>x.id===s?.modelId);return r.number+' · '+(m?.name??'')+' / '+(s?.name??'')}
  const nav: {id:Section;icon:string;label:string}[]=[{id:'dashboard',icon:'⌂',label:t.dashboard},{id:'inventory',icon:'▤',label:t.inventory},{id:'withdrawals',icon:'↘',label:t.withdrawals},{id:'activity',icon:'◷',label:t.activity}]
  const Field=({label,children}:{label:string;children:ReactNode})=><label className="field"><span>{label}</span>{children}</label>
  return <main className={dark?'app dark':'app'} dir={ar?'rtl':'ltr'} lang={language}>
    <header className="topbar"><div className="brand"><div className="brand-mark">M</div><div><strong>Moov</strong><span>{t.subtitle}</span></div></div><div className="toolbar"><button className="icon-button" onClick={()=>setDark(!dark)} aria-label={t.theme}>{dark?'☀':'☾'}</button><button className="language-button" onClick={()=>setLanguage(ar?'en':'ar')}>{ar?'EN':'عربي'}</button></div></header>
    <div className="workspace"><aside className="sidebar"><div className="nav-caption">{t.dashboard}</div><nav>{nav.map(n=><button key={n.id} className={section===n.id?'nav-item active':'nav-item'} onClick={()=>setSection(n.id)}><span className="nav-icon">{n.icon}</span><span>{n.label}</span></button>)}</nav><div className="sidebar-note"><span className="note-icon">!</span><strong>{ar?'تنبيه التخزين':'Storage notice'}</strong><p>{t.localWarning}</p></div></aside>
    <section className="main-content">
      {loadingData&&<div className="notice" role="status">{ar?'جاري تحميل بيانات المتجر...':'Loading shop data...'}</div>}
      {notice&&<div className="notice" role="status">{notice}</div>}
      {section==='dashboard'&&<><div className="page-heading"><div><div className="eyebrow">{t.dashboard}</div><h1>{t.welcome}</h1><p>{t.intro}</p></div><span className="live-status"><i/>{ar?'متصل بقاعدة البيانات':'Database connected'}</span></div>
        <div className="stats-grid">{[[t.rolls,String(store.rolls.length)],[t.meters,store.rolls.reduce((s,r)=>s+r.remainingMeters,0).toFixed(2)],[t.todayOut,todayTotal.toFixed(2)],[t.models,String(store.models.length)]].map(([label,value])=><article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon">◈</span></div><strong className="stat-value">{value}</strong><small>{t.metersUnit}</small></article>)}</div>
        <section className="section-block"><div className="section-title"><h2>{t.quick}</h2></div><div className="quick-grid"><button className="quick-card" onClick={()=>setSection('inventory')}><span className="quick-icon">▤</span><strong>{t.manage}</strong><small>{t.addModel} · {t.addShade} · {t.addRoll}</small></button><button className="quick-card" onClick={()=>setSection('withdrawals')}><span className="quick-icon">↘</span><strong>{t.record}</strong><small>{t.rollNo} · {t.metersTaken}</small></button><button className="quick-card" onClick={()=>setSection('activity')}><span className="quick-icon">◷</span><strong>{t.history}</strong><small>{t.totalPeriod}</small></button></div></section>
        <section className="section-block activity-panel"><div className="section-title"><h2>{t.latest}</h2></div>{store.activities.length?store.activities.slice(0,5).map(a=><div className="activity-row" key={a.id}><strong>{a.action}</strong><span>{a.details}</span><small>{new Date(a.date).toLocaleString(ar?'ar-JO':'en-US')}</small></div>):<div className="empty-state"><strong>{t.noActivity}</strong></div>}</section>
      </>}
      {section==='inventory'&&<><div className="page-heading"><div><div className="eyebrow">{t.inventory}</div><h1>{t.manage}</h1><p>{t.localWarning}</p></div><button className="secondary-button" onClick={exportInventory}>{t.export}</button></div>
        <div className="forms-grid">
          <section className="form-card"><h2>{t.addModel}</h2><Field label={t.modelName}><input value={modelName} onChange={e=>setModelName(e.target.value)} placeholder={t.modelName}/></Field><button className="primary-button" onClick={addModel}>{t.save}</button></section>
          <section className="form-card"><h2>{t.addShade}</h2><Field label={t.chooseModel}><select value={shadeModel} onChange={e=>setShadeModel(e.target.value)}><option value="">{t.select}</option>{store.models.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field><Field label={t.shadeName}><input value={shadeName} onChange={e=>setShadeName(e.target.value)} placeholder={t.shadeName}/></Field><button className="primary-button" onClick={addShade} disabled={!store.models.length}>{t.save}</button></section>
          <section className="form-card"><h2>{t.addRoll}</h2><Field label={t.chooseShade}><select value={rollShade} onChange={e=>setRollShade(e.target.value)}><option value="">{t.select}</option>{store.shades.map(s=><option key={s.id} value={s.id}>{store.models.find(m=>m.id===s.modelId)?.name} / {s.name}</option>)}</select></Field><Field label={t.rollNo}><input value={rollNo} onChange={e=>setRollNo(e.target.value)} placeholder={t.rollNo}/></Field><Field label={t.initial}><input type="number" min="0.01" step="0.01" value={rollMeters} onChange={e=>setRollMeters(e.target.value)}/></Field><button className="primary-button" onClick={addRoll} disabled={!store.shades.length}>{t.save}</button></section>
        </div>
        <div className="section-block"><div className="section-title"><h2>{t.inventory} ({store.rolls.length})</h2><input className="search-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/></div>
          <div className="table-wrap"><table><thead><tr><th>{t.rollNo}</th><th>{t.model}</th><th>{t.shade}</th><th>{t.initial}</th><th>{t.remaining}</th><th>{t.action}</th></tr></thead><tbody>{filteredRolls.map(r=><tr key={r.id}><td><strong>{r.number}</strong></td><td>{store.models.find(m=>m.id===store.shades.find(s=>s.id===r.shadeId)?.modelId)?.name}</td><td>{store.shades.find(s=>s.id===r.shadeId)?.name}</td><td>{r.initialMeters.toFixed(2)}</td><td><strong>{r.remainingMeters.toFixed(2)}</strong></td><td><button className="text-button danger" onClick={()=>deleteRoll(r)}>{t.delete}</button></td></tr>)}</tbody></table>{!filteredRolls.length&&<div className="empty-state">{store.rolls.length?t.noMatch:t.noRolls}</div>}</div>
        </div>
        <div className="forms-grid compact-lists"><section className="form-card"><h2>{t.models}</h2>{store.models.map(m=><div className="mini-row" key={m.id}><span>{m.name}</span><button className="text-button danger" onClick={()=>deleteModel(m)}>{t.delete}</button></div>)}</section><section className="form-card"><h2>{t.shade}</h2>{store.shades.map(s=><div className="mini-row" key={s.id}><span>{store.models.find(m=>m.id===s.modelId)?.name} / {s.name}</span><button className="text-button danger" onClick={()=>deleteShade(s)}>{t.delete}</button></div>)}</section></div>
      </>}
      {section==='withdrawals'&&<><div className="page-heading"><div><div className="eyebrow">{t.withdrawals}</div><h1>{editing?t.editWithdrawal:t.record}</h1><p>{t.localWarning}</p></div></div><section className="form-card withdrawal-form">
        <Field label={t.selectRoll}><select value={withdrawRoll} onChange={e=>setWithdrawRoll(e.target.value)}><option value="">{t.select}</option>{store.rolls.map(r=><option key={r.id} value={r.id}>{rollLabel(r)} — {t.available}: {r.remainingMeters.toFixed(2)} {t.metersUnit}</option>)}</select></Field>
        {withdrawRoll&&<p className="available-note">{t.available}: {store.rolls.find(r=>r.id===withdrawRoll)?.remainingMeters.toFixed(2)} {t.metersUnit}</p>}
        <div className="forms-grid"><Field label={t.metersTaken}><input type="number" min="0.01" step="0.01" value={withdrawMeters} onChange={e=>setWithdrawMeters(e.target.value)}/></Field><Field label={t.staff}><input value={staff} onChange={e=>setStaff(e.target.value)} placeholder={t.staff}/></Field><Field label={t.customer}><input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder={t.customer}/></Field></div>
        <div className="button-row"><button className="primary-button" onClick={saveWithdrawal} disabled={!store.rolls.length}>{editing?t.update:t.submitWithdrawal}</button>{editing&&<button className="secondary-button" onClick={()=>{setEditing(null);setWithdrawMeters('');setStaff('');setCustomer('')}}>{t.cancel}</button>}</div>
      </section>
      <div className="section-block"><h2>{t.latest}</h2><div className="table-wrap"><table><thead><tr><th>{t.date}</th><th>{t.rollNo}</th><th>{t.amount}</th><th>{t.staff}</th><th>{t.customer}</th><th>{t.action}</th></tr></thead><tbody>{store.withdrawals.slice(0,30).map(w=><tr key={w.id}><td>{w.date}</td><td>{store.rolls.find(r=>r.id===w.rollId)?.number??'—'}</td><td>{w.meters.toFixed(2)}</td><td>{w.staff}</td><td>{w.customer||'—'}</td><td>{w.date===today()?<><button className="text-button" onClick={()=>startEdit(w)}>{t.edit}</button><button className="text-button danger" onClick={()=>deleteWithdrawal(w)}>{t.delete}</button></>:<small>{t.onlyToday}</small>}</td></tr>)}</tbody></table>{!store.withdrawals.length&&<div className="empty-state">{t.noActivity}</div>}</div></div></>}
      {section==='activity'&&<><div className="page-heading"><div><div className="eyebrow">{t.activity}</div><h1>{t.history}</h1></div></div><section className="form-card"><h2>{t.period}</h2><div className="filter-row"><select value={range} onChange={e=>setRange(e.target.value)}><option value="today">{t.today}</option><option value="week">{t.week}</option><option value="month">{t.month}</option><option value="custom">{t.custom}</option></select>{range==='custom'&&<><Field label={t.from}><input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></Field><Field label={t.to}><input type="date" value={to} onChange={e=>setTo(e.target.value)}/></Field></>}</div><div className="period-total"><span>{t.totalPeriod}</span><strong>{periodTotal.toFixed(2)} {t.metersUnit}</strong><small>{periodWithdrawals.length} {ar?'عملية سحب':'withdrawals'}</small></div></section><div className="section-block"><h2>{t.activity}</h2><div className="table-wrap"><table><thead><tr><th>{t.date}</th><th>{t.notes}</th><th>{t.action}</th></tr></thead><tbody>{store.activities.map(a=><tr key={a.id}><td>{new Date(a.date).toLocaleString(ar?'ar-JO':'en-US')}</td><td>{a.details}</td><td>{a.action}</td></tr>)}</tbody></table>{!store.activities.length&&<div className="empty-state">{t.noActivity}</div>}</div></div></>}
      <footer>Moov · {t.subtitle}</footer>
    </section></div>
  </main>
}
