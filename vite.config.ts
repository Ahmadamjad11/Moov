import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/Moov/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [],
      manifest: {
        name: 'Moov - Fabric Inventory',
        short_name: 'Moov',
        description: 'نظام إدارة مخزون أقمشة الزيبرة والبرادي',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        start_url: base,
        scope: base,
        theme_color: '#14233b',
        background_color: '#f4f6fa',
        icons: []
      },
      workbox: {
        navigateFallback: `${base}index.html`
      }
    })
  ]
})
