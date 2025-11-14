import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { createI18n } from 'vue-i18n'
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import '../styles.css'
import App from './App.vue'
import en from './locales/en.json'

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#0284c7',
          secondary: '#0ea5e9',
          accent: '#0369a1',
          success: '#10b981',
          warning: '#f59e0b',
          error: '#ef4444',
          surface: '#ffffff'
        }
      }
    }
  }
})

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en
  }
})

createApp(App)
  .use(vuetify)
  .use(i18n)
  .mount('#app')
