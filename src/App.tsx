import { useState } from 'react'

type Language = 'ar' | 'en'

export default function App() {
  const [language, setLanguage] = useState<Language>('ar')
  const [dark, setDark] = useState(false)
  const isArabic = language === 'ar'

  return (
    <main className={dark ? 'app dark' : 'app'} dir={isArabic ? 'rtl' : 'ltr'} lang={language}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div>
            <strong>Moov</strong>
            <span>{isArabic ? 'إدارة مخزون الأقمشة' : 'Fabric Inventory'}</span>
          </div>
        </div>
        <div className="toolbar">
          <button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle theme">
            {dark ? '☀' : '☾'}
          </button>
          <button className="language-button" onClick={() => setLanguage(isArabic ? 'en' : 'ar')}>
            {isArabic ? 'EN' : 'عربي'}
          </button>
        </div>
      </header>

      <section className="welcome">
        <div className="eyebrow">{isArabic ? 'نظام المشغل' : 'WORKSHOP SYSTEM'}</div>
        <h1>{isArabic ? 'إدارة مخزونك، ببساطة.' : 'Your inventory, made simple.'}</h1>
        <p>{isArabic ? 'مكان واحد لمتابعة رولات الزيبرة والبرادي وحركات السحب.' : 'One place to manage zebra and curtain fabric rolls and withdrawals.'}</p>
      </section>

      <section className="setup-card">
        <div className="status-dot" />
        <div>
          <h2>{isArabic ? 'بدأنا تأسيس النظام' : 'Project setup started'}</h2>
          <p>{isArabic ? 'الخطوة التالية: بناء الموديلات والدرجات والرولات، ثم تسجيل السحب.' : 'Next: build models, shades and rolls, then record withdrawals.'}</p>
        </div>
      </section>

      <section className="feature-grid">
        <article className="feature-card">
          <span className="feature-icon">▤</span>
          <strong>{isArabic ? 'المخزون' : 'Inventory'}</strong>
          <small>{isArabic ? 'الموديلات والدرجات والرولات' : 'Models, shades and rolls'}</small>
        </article>
        <article className="feature-card">
          <span className="feature-icon">↘</span>
          <strong>{isArabic ? 'السحب' : 'Withdrawals'}</strong>
          <small>{isArabic ? 'تسجيل الأمتار المسحوبة' : 'Record used meters'}</small>
        </article>
        <article className="feature-card">
          <span className="feature-icon">◷</span>
          <strong>{isArabic ? 'سجل العمليات' : 'Activity log'}</strong>
          <small>{isArabic ? 'متابعة الحركات والتعديلات' : 'Track actions and edits'}</small>
        </article>
      </section>

      <footer>{isArabic ? 'نسخة تأسيسية — لا تستخدمها لتسجيل مخزون حقيقي بعد.' : 'Foundation build — do not use for real stock yet.'}</footer>
    </main>
  )
}