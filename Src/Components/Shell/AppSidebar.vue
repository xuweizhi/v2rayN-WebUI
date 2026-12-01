<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { UiProps } from '../types'
import UiIcon from '../UiIcon.vue'

const { t } = useI18n()
const props = defineProps<UiProps>()
const state = props.state
const actions = props.actions
</script>

<template>
  <aside
    class="app-sidebar"
    :class="{ collapsed: state.appearance?.sidebarCollapsed }"
    :aria-label="t('brand')"
  >
    <nav class="sidebar-nav" :aria-label="t('brand')">
      <button
        v-for="item in state.navItems"
        :key="item.id"
        type="button"
        :class="['sidebar-item', { selected: state.activePage === item.id }]"
        :title="state.appearance?.sidebarCollapsed ? t(item.key) : undefined"
        :aria-current="state.activePage === item.id ? 'page' : undefined"
        @click="actions.navigate(item.id)"
      >
        <UiIcon class="nav-icon" :name="item.icon" :size="15" />
        <span class="sidebar-item-label">{{ t(item.key) }}</span>
        <span v-if="item.id === 'subscriptions'" class="nav-badge">{{ state.subscriptions.length }}</span>
      </button>
    </nav>
    <div class="sidebar-footer">
      <button
        type="button"
        class="sidebar-collapse-toggle"
        :aria-expanded="!state.appearance?.sidebarCollapsed"
        :aria-label="state.appearance?.sidebarCollapsed ? t('appearance.expandSidebar') : t('appearance.collapseSidebar')"
        :title="state.appearance?.sidebarCollapsed ? t('appearance.expandSidebar') : t('appearance.collapseSidebar')"
        @click="actions.toggleSidebar()"
      >
        <UiIcon name="panel-left" :size="14" />
        <span class="sidebar-collapse-label">{{ t('appearance.collapseSidebar') }}</span>
      </button>
    </div>
  </aside>
</template>
