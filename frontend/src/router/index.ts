import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/HomePage.vue'
import { useAuth } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, salvo) {
    if (salvo) return { ...salvo, behavior: 'instant' }
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 80 }
    return { top: 0, behavior: 'instant' }
  },
  routes: [
    { path: '/', name: 'home', component: HomePage, meta: { titulo: 'Projetos sociais de Nova Friburgo' } },
    { path: '/login', name: 'login', component: () => import('@/LoginPage.vue'), meta: { titulo: 'Entrar', semRodape: true } },
    { path: '/createUser', name: 'createUser', component: () => import('@/CreateUserPage.vue'), meta: { titulo: 'Criar conta', semRodape: true } },
    { path: '/about', name: 'about', component: () => import('@/AboutPage.vue'), meta: { titulo: 'Sobre' } },
    { path: '/personalizedPages/:slug', name: 'personalized-page', component: () => import('@/PersonalizedPage.vue'), meta: { titulo: 'Projeto' } },
    { path: '/createSocialProject', name: 'createSocialProject', component: () => import('@/CreateSocialProjectPage.vue'), meta: { titulo: 'Cadastrar projeto', auth: true, foco: true, semRodape: true } },
    { path: '/mySocialProjects', name: 'mySocialProjects', component: () => import('@/ProjectsByUser.vue'), meta: { titulo: 'Meus projetos', auth: true } },
    { path: '/map', name: 'map', component: () => import('@/MapPage.vue'), meta: { titulo: 'Mapa', semRodape: true } },
    { path: '/:resto(.*)*', name: 'nao-encontrada', component: () => import('@/NotFoundPage.vue'), meta: { titulo: 'Página não encontrada' } },
  ],
})

// Quem não entrou vai para o login e volta para onde queria ir.
router.beforeEach(async (to) => {
  if (!to.meta.auth) return true
  const auth = useAuth()
  await auth.verificar()
  if (!auth.logado) return { name: 'login', query: { next: to.fullPath } }
  return true
})

// Aba aberta durante uma publicação pede blocos que já não existem: recarrega uma vez, direto no destino.
const CHAVE_RECARGA = 'mirante:recarga'
router.onError((erro, to) => {
  if (!/dynamically imported module|Importing a module script failed|error loading dynamically|preload CSS/i.test(String(erro?.message))) return
  if (sessionStorage.getItem(CHAVE_RECARGA) === to.fullPath) return
  sessionStorage.setItem(CHAVE_RECARGA, to.fullPath)
  window.location.assign(to.fullPath)
})

router.afterEach((to, _from, falha) => {
  if (falha) return
  sessionStorage.removeItem(CHAVE_RECARGA)
  const t = to.meta.titulo as string | undefined
  if (to.name !== 'personalized-page') document.title = t ? `${t} · Mirante Social` : 'Mirante Social'
})

export default router
