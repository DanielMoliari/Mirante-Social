<script setup lang="ts">
import { PhCheckCircle, PhWarningCircle, PhInfo, PhX } from '@phosphor-icons/vue'
import { useAvisos } from '@/composables/useToast'
const { avisos, fechar } = useAvisos()
</script>

<template>
  <div class="avisos" role="region" aria-label="Avisos" aria-live="polite">
    <TransitionGroup name="aviso">
      <div v-for="a in avisos" :key="a.id" class="aviso" :class="a.tipo" :role="a.tipo === 'erro' ? 'alert' : 'status'">
        <PhCheckCircle v-if="a.tipo === 'ok'" :size="24" weight="fill" aria-hidden="true" />
        <PhWarningCircle v-else-if="a.tipo === 'erro'" :size="24" weight="fill" aria-hidden="true" />
        <PhInfo v-else :size="24" weight="fill" aria-hidden="true" />
        <p>{{ a.texto }}</p>
        <button type="button" aria-label="Dispensar aviso" @click="fechar(a.id)"><PhX :size="18" weight="bold" aria-hidden="true" /></button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.avisos { position: fixed; z-index: 4000; top: calc(var(--cab) + 12px); right: 16px; display: grid; gap: 10px; width: min(420px, calc(100vw - 32px)); pointer-events: none; }
.aviso { pointer-events: auto; display: flex; gap: 12px; align-items: flex-start; padding: 14px 8px 14px 16px; border-radius: var(--r-m); background: var(--serra); color: var(--sobre-escuro); box-shadow: var(--sombra-2); border-left: 6px solid var(--ipe); }
.aviso p { flex: 1; font-weight: 600; font-size: .98rem; line-height: 1.4; padding-top: 1px; }
.aviso svg { flex: none; margin-top: 0; color: var(--ipe); }
.aviso.erro { background: #3A0F0C; border-left-color: #FF8A80; }
.aviso.erro svg { color: #FF8A80; }
.aviso.ok { border-left-color: #7FD6B0; }
.aviso.ok svg { color: #7FD6B0; }
.aviso button { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; color: var(--sobre-escuro-2); flex: none; }
.aviso button:hover { background: rgba(255, 255, 255, .12); color: #fff; }
.aviso-enter-active { transition: transform var(--t-3) var(--ease), opacity var(--t-2) var(--ease); }
.aviso-leave-active { transition: transform 160ms ease-out, opacity 160ms ease-out; position: absolute; right: 0; left: 0; }
.aviso-enter-from { transform: translateX(24px); opacity: 0; }
.aviso-leave-to { transform: translateX(16px); opacity: 0; }
@media (max-width: 859px) {
  .avisos { right: 12px; left: 12px; width: auto; top: auto; bottom: calc(var(--nav-baixo) + 12px); }
  .aviso-enter-from { transform: translateY(16px); }
}
</style>
