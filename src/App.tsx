import { useState } from 'react'

type Language = 'ar' | 'en'
type Section = 'dashboard' | 'inventory' | 'withdrawals' | 'activity'

const copy = {
  ar: {
    subtitle: 'إدارة مخزون الأقمشة',
    overview: 'نظرة عامة',
    dashboard: 'الرئيسية',
    inventory: 'المخزون',
    withdrawals: 'السحوبات',
    activity: 'سجل العمليات',
    welcome: 'إدارة مخزونك، بوضوح وسهولة.',
    intro: 'تابع رولات الزيبرة والبرادي وحركات السحب من مكان واحد.',
    totalRolls: 'إجمالي الرولات',
    available: 'الأمتار المتاحة',
    today: 'سحوبات اليوم',
    models: 'الموديلات والدرجات',
    quick: 'الوصول السريع',
    manageInventory: 'إدارة المخزون',
    manageInventoryDesc: 'عرض الموديلات والدرجات والرولات',
    recordWithdrawal: 'تسجيل سحب',
    recordWithdrawalDesc: 'تسجيل كمية القماش المسحوبة',
    reviewActivity: 'مراجعة العمليات',
    reviewActivityDesc: 'متابعة السحب والتعديلات',
    latest: 'آخر العمليات',
    empty: 'لا توجد عمليات مسجلة حتى الآن',
    emptyHint: 'ستظهر هنا أحدث حركات السحب والتعديلات بعد بدء استخدام النظام.',
    noData: 'لا توجد بيانات بعد',
    inventoryTitle: 'المخزون',
    inventoryDesc: 'ستتمكن من إدارة موديلات القماش ودرجاته وكل رولة بشكل مستقل.',
    withdrawalsTitle: 'السحوبات',
    withdrawalsDesc: 'تسجيل السحب من رولة محددة مع حفظ الكمية والموظف والتاريخ.',
    activityTitle: 'سجل العمليات',
    activityDesc: 'سجل واضح للتغييرات والسحوبات، مع إمكانية تعديل عمليات اليوم فقط حسب الصلاحيات.',
    phase: 'مرحلة التأسيس',
    phaseDesc: 'هذه واجهة أولية. لم تتم إضافة بيانات أو عمليات وهمية.',
    theme: 'تغيير المظهر',
    language: 'تغيير اللغة',
    footer: 'Moov · نظام إدارة مخزون الأقمشة'
  },
  en: {
    subtitle: 'Fabric inventory management',
    overview: 'Overview',
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    withdrawals: 'Withdrawals',
    activity: 'Activity log',
    welcome: 'Manage your fabric stock, clearly and simply.',
    intro: 'Track zebra and curtain fabric rolls and withdrawals in one place.',
    totalRolls: 'Total rolls',
    available: 'Available meters',
    today: "Today's withdrawals",
    models: 'Models & shades',
    quick: 'Quick access',
    manageInventory: 'Manage inventory',
    manageInventoryDesc: 'Browse fabric models, shades and individual rolls',
    recordWithdrawal: 'Record withdrawal',
    recordWithdrawalDesc: 'Record the amount of fabric taken from a roll',
    reviewActivity: 'Review activity',
    reviewActivityDesc: 'Track withdrawals and edits',
    latest: 'Recent activity',
    empty: 'No activity recorded yet',
    emptyHint: 'Recent withdrawals and edits will appear here once the system is in use.',
    noData: 'No data yet',
    inventoryTitle: 'Inventory',
    inventoryDesc: 'Manage fabric models, shades and each roll separately.',
    withdrawalsTitle: 'Withdrawals',
    withdrawalsDesc: 'Record a withdrawal from a selected roll with quantity, staff member and date.',
    activityTitle: 'Activity log',
    activityDesc: "A clear record of withdrawals and edits. Today's records can be edited according to permissions.",
    phase: 'Setup phase',
    phaseDesc: 'This is an initial interface. No sample or fabricated stock data has been added.',
    theme: 'Toggle appearance',
    language: 'Change language',
    footer: 'Moov · Fabric inventory management'
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>('ar')
  const [dark, setDark] = useState(false)
  const [section, setSection] = useState<Section>('dashboard')
  const t = copy[language]
  const isArabic = language === 'ar'

  const navItems: { id: Section; icon: string; label: string }[] = [
    { id: 'dashboard', icon: '⌂', label: t.dashboard },
    { id: 'inventory', icon: '▤', label: t.inventory },
    { id: 'withdrawals', icon: '↘', label: t.withdrawals },
    { id: 'activity', icon: '◷', label: t.activity }
  ]

  const sectionContent = {
    inventory: [t.inventoryTitle, t.inventoryDesc, '▤'],
    withdrawals: [t.withdrawalsTitle, t.withdrawalsDesc, '↘'],
    activity: [t.activityTitle, t.activityDesc, '◷']
  } as const

  return (
    <main className={dark ? 'app dark' : 'app'} dir={isArabic ? 'rtl' : 'ltr'} lang={language}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div>
            <strong>Moov</strong>
            <span>{t.subtitle}</span>
          </div>
        </div>
        <div className="toolbar">
          <button className="icon-button" onClick={() => setDark(!dark)} aria-label={t.theme} title={t.theme}>
            {dark ? '☀' : '☾'}
          </button>
          <button className="language-button" onClick={() => setLanguage(isArabic ? 'en' : 'ar')} aria-label={t.language}>
            {isArabic ? 'EN' : 'عربي'}
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar" aria-label={t.overview}>
          <div className="nav-caption">{t.overview}</div>
          <nav>
            {navItems.map(item => (
              <button
                key={item.id}
                className={section === item.id ? 'nav-item active' : 'nav-item'}
                onClick={() => setSection(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
                {section === item.id && <span className="nav-indicator" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-note">
            <span className="note-icon">✦</span>
            <strong>{t.phase}</strong>
            <p>{t.phaseDesc}</p>
          </div>
        </aside>

        <section className="main-content">
          {section === 'dashboard' ? (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">{t.overview}</div>
                  <h1>{t.welcome}</h1>
                  <p>{t.intro}</p>
                </div>
                <span className="live-status"><i /> {t.phase}</span>
              </div>

              <div className="stats-grid">
                {[t.totalRolls, t.available, t.today, t.models].map((label, index) => (
                  <article className="stat-card" key={label}>
                    <div className="stat-top">
                      <span>{label}</span>
                      <span className="stat-icon">{['▤', '↗', '↘', '◈'][index]}</span>
                    </div>
                    <strong className="stat-value">—</strong>
                    <small>{t.noData}</small>
                  </article>
                ))}
              </div>

              <section className="section-block">
                <div className="section-title"><h2>{t.quick}</h2></div>
                <div className="quick-grid">
                  <button className="quick-card" onClick={() => setSection('inventory')}>
                    <span className="quick-icon">▤</span>
                    <strong>{t.manageInventory}</strong>
                    <small>{t.manageInventoryDesc}</small>
                    <span className="quick-arrow">←</span>
                  </button>
                  <button className="quick-card" onClick={() => setSection('withdrawals')}>
                    <span className="quick-icon">↘</span>
                    <strong>{t.recordWithdrawal}</strong>
                    <small>{t.recordWithdrawalDesc}</small>
                    <span className="quick-arrow">←</span>
                  </button>
                  <button className="quick-card" onClick={() => setSection('activity')}>
                    <span className="quick-icon">◷</span>
                    <strong>{t.reviewActivity}</strong>
                    <small>{t.reviewActivityDesc}</small>
                    <span className="quick-arrow">←</span>
                  </button>
                </div>
              </section>

              <section className="section-block activity-panel">
                <div className="section-title"><h2>{t.latest}</h2></div>
                <div className="empty-state">
                  <span className="empty-icon">◷</span>
                  <strong>{t.empty}</strong>
                  <p>{t.emptyHint}</p>
                </div>
              </section>
            </>
          ) : (
            <div className="page-heading subpage">
              <div className="eyebrow">{t.overview}</div>
              <div className="subpage-card">
                <span className="subpage-icon">{sectionContent[section][2]}</span>
                <h1>{sectionContent[section][0]}</h1>
                <p>{sectionContent[section][1]}</p>
                <span className="coming-soon">{t.phase}</span>
              </div>
            </div>
          )}
          <footer>{t.footer}</footer>
        </section>
      </div>
    </main>
  )
}
