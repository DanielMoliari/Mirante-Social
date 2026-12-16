import '@fontsource-variable/bricolage-grotesque/index.css'
import '@fontsource-variable/figtree/index.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { vReveal } from './composables/useReveal'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.directive('reveal', vReveal)

app.mount('#app')
