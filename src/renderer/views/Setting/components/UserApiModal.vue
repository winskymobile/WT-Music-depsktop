<template>
  <Teleport to="#root">
    <dialog
      v-if="modelValue" ref="modal" class="originBox ignore-esc" :data-view="step"
      role="dialog" aria-modal="true" aria-labelledby="originTitle"
      @cancel.prevent="back" @click.self="close"
    >
      <header class="originHead">
        <button v-if="step !== 'manage'" class="ib originBack" :aria-label="t('back')" :disabled="saving" @click="back"><Icon name="left" /></button>
        <h2 id="originTitle" ref="heading" tabindex="-1">{{ title }}</h2>
        <button class="ib originClose" :aria-label="t('close')" :disabled="saving" @click="close"><Icon name="close" /></button>
      </header>

      <main class="originMain scroll">
        <template v-if="step === 'manage'">
          <template v-if="userApi.list.length">
            <div class="originColumns">
              <span>{{ t('user_api__imported') }} <b>{{ userApi.list.length }}</b></span>
              <span>{{ t('user_api__alerts') }}</span>
            </div>
            <ul ref="sourceList" class="originList scroll">
              <li v-for="api in userApi.list" :key="api.id" class="originRow">
                <UserApiDetails :source="api" :active="api.id === appSetting['common.apiSource']" />
                <div v-if="removing === api.id" class="originRemove">
                  <button class="origMini" :disabled="saving" @click="removing = null">{{ t('btn_cancel') }}</button>
                  <button class="origMini destructive" :disabled="saving" @click="remove(api)">{{ t('user_api__btn_remove') }}</button>
                </div>
                <template v-else>
                  <button
                    class="originSwitch" role="switch" :aria-checked="api.allowShowUpdateAlert"
                    :aria-label="api.name + ' ' + t('user_api__alerts')" :title="t('user_api__allow_show_update_alert')"
                    :disabled="saving" @click="toggleAlert(api)"
                  ><span /></button>
                  <button class="ib originBin" :disabled="saving" :aria-label="t('user_api__btn_remove') + ' ' + api.name" @click="removing = api.id"><Icon name="remove" /></button>
                </template>
              </li>
            </ul>
          </template>
          <div v-else class="originBlank">
            <span><Icon name="wave" /></span>
            <strong>{{ t('user_api__noitem') }}</strong>
            {{ t('user_api__start') }}
          </div>
        </template>

        <form v-else-if="step === 'url'" id="originForm" class="originForm" novalidate @submit.prevent="previewOnline">
          <label for="originURL">{{ t('user_api__address') }}</label>
          <div class="originField" :class="{ hasError: error }">
            <Icon name="link" />
            <input
              id="originURL" ref="input" v-model="address" type="url" autocomplete="off" spellcheck="false"
              :readonly="busy" :placeholder="t('user_api_import_online__input_tip')" :aria-invalid="!!error"
              aria-describedby="originTip" @input="error = ''"
            >
            <button v-if="address && !busy" type="button" class="ib originClear" :aria-label="t('user_api__clear')" @click="clearInput"><Icon name="close" /></button>
          </div>
          <p id="originTip">{{ t('user_api__format') }}</p>
        </form>

        <div v-else-if="preview" class="originReview">
          <div class="originSummary"><UserApiDetails :source="preview" /></div>
          <h3>{{ t(preview.url ? 'user_api__script' : 'user_api__file') }}</h3>
          <div class="originAddress scroll" dir="ltr">
            <template v-if="preview.url">{{ preview.url.protocol }}//<strong>{{ preview.url.host }}</strong><wbr>{{ preview.url.href.slice(preview.url.origin.length) }}</template>
            <template v-else>{{ preview.path }}</template>
          </div>
        </div>

        <p v-if="error" class="originFeedback alert" role="alert"><Icon name="info" />{{ error }}</p>
        <p v-if="message" class="originFeedback" role="status"><Icon name="check" />{{ message }}</p>
        <p v-else class="originInfo"><Icon name="info" />{{ t('user_api__note') }}</p>
      </main>

      <footer class="originFoot">
        <button class="originDoc" @click="openDocs"><Icon name="book" />{{ t('user_api__readme') }}<Icon name="external" /></button>
        <div v-if="step === 'manage'">
          <button class="origBtn" :disabled="busy" @click="chooseFile"><Icon name="folder" />{{ t('user_api__btn_import') }}</button>
          <button class="origBtn origPrimary" :disabled="busy" @click="startOnline"><Icon name="link" />{{ t('user_api__btn_import_online') }}</button>
        </div>
        <div v-else>
          <button class="origBtn" :disabled="saving" @click="go('manage')">{{ t('btn_cancel') }}</button>
          <button v-if="step === 'url'" form="originForm" type="submit" class="origBtn origPrimary" :disabled="busy || !address.trim()">
            {{ t(busy ? 'user_api__reading' : 'user_api__continue') }}
          </button>
          <button v-else class="origBtn origPrimary" :disabled="busy" @click="confirmImport">
            {{ t(busy ? 'user_api_import_online__input_loading' : 'user_api_import_online__input_confirm') }}
          </button>
        </div>
      </footer>
    </dialog>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { importUserApi, removeUserApi, showSelectDialog, setAllowShowUserApiUpdateAlert } from '@renderer/utils/ipc'
import { getFileStats, readFile } from '@common/utils/nodejs'
import { openUrl } from '@common/utils/electron'
import { useI18n } from '@renderer/plugins/i18n'
import { httpFetch } from '@renderer/utils/request'
import apiSourceInfo from '@renderer/utils/musicSdk/api-source-info'
import { userApi } from '@renderer/store'
import { appSetting, updateSetting } from '@renderer/store/setting'
import Icon from '@renderer/components/music-ui/Icon.vue'
import UserApiDetails from './UserApiDetails.vue'
import { previewSource, readScript, sourceURL } from './userApiImport'

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue'])
const t = useI18n()
const modal = ref()
const input = ref()
const heading = ref()
const sourceList = ref()
const step = ref('manage')
const title = computed(() => t({
  manage: 'user_api__title',
  url: 'user_api__btn_import_online',
  review: 'user_api__review',
}[step.value]))
const address = ref('')
const preview = shallowRef(null)
const removing = ref(null)
const message = ref('')
const error = ref('')
const saving = ref(false)
const loading = ref(false)
const busy = computed(() => saving.value || loading.value)
const maxScriptSize = 9_000_000
let request
let generation = 0

function stopReading() {
  generation++
  request?.cancelHttp?.()
  request = null
  loading.value = false
}

function go(view, info = null) {
  stopReading()
  error.value = message.value = ''
  removing.value = null
  preview.value = info
  step.value = view
  if (view === 'manage') address.value = ''
  void nextTick(() => (input.value ?? heading.value)?.focus())
}

watch(() => props.modelValue, visible => {
  if (visible) {
    go('manage')
    modal.value.showModal()
  } else stopReading()
}, { flush: 'post' })
onBeforeUnmount(stopReading)

function close() {
  if (saving.value) return
  stopReading()
  modal.value.close()
  emit('update:modelValue', false)
}

function back() {
  if (saving.value) return
  if (removing.value) removing.value = null
  else if (step.value === 'manage') close()
  else go(preview.value?.url ? 'url' : 'manage')
}

function openDocs() {
  void openUrl('https://lyswhut.github.io/lx-music-doc/desktop/custom-source')
}

function clearInput() {
  error.value = address.value = ''
  input.value.focus()
}

function canImport() {
  error.value = message.value = ''
  removing.value = null
  if (userApi.list.length >= 20) error.value = t('user_api__max_tip')
  return !error.value
}

function startOnline() {
  if (canImport()) go('url')
}

async function run(task, writing = false) {
  if (busy.value) return
  const current = generation
  const pending = writing ? saving : loading
  pending.value = true
  error.value = message.value = ''
  try {
    await task(() => generation === current)
  } catch (err) {
    if (current === generation) error.value = String(err.message ?? err).replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '')
  } finally {
    if (writing || current === generation) pending.value = false
  }
}

async function fetchSource(url) {
  const active = httpFetch(url.href, { follow_max: 3 })
  request = active
  try {
    const { body, raw, statusCode } = await active.promise
    if (statusCode !== 200) throw new Error('HTTP ' + statusCode)
    if (raw.length > maxScriptSize) throw new Error(t('user_api__too_large'))
    return body
  } finally {
    if (request === active) request = null
  }
}

function previewOnline() {
  void run(async current => {
    const url = sourceURL(address.value.trim())
    if (!url) throw new Error(t('user_api_import_online__input_tip'))
    const body = await fetchSource(url)
    if (!current()) return
    const info = previewSource(body, url, t('user_api_import_online__invalid_source'))
    info.name ||= info.url.hostname
    go('review', info)
  })
}

function chooseFile() {
  if (!canImport()) return
  void run(async current => {
    const result = await showSelectDialog({
      title: t('user_api__import_file'),
      properties: ['openFile'],
      filters: [{ name: 'WT Music API File', extensions: ['js'] }, { name: 'All Files', extensions: ['*'] }],
    })
    if (!current() || result.canceled) return
    const path = result.filePaths[0]
    const stats = await getFileStats(path)
    if (!current()) return
    if (stats?.size > maxScriptSize) throw new Error(t('user_api__too_large'))
    const data = await readFile(path)
    if (!current()) return
    const info = readScript(data.toString(), t('user_api_import_online__invalid_source'))
    info.name ||= path.split(/[\\/]/).pop()
    go('review', { ...info, path })
  })
}

async function confirmImport() {
  const info = preview.value
  let script = info.script
  if (!script) {
    await run(async current => {
      const body = await fetchSource(info.url)
      if (current()) script = readScript(body, t('user_api_import_online__invalid_source')).script
    })
  }
  if (!script || info !== preview.value || !props.modelValue) return
  void run(async current => {
    const { apiInfo, apiList } = await importUserApi(script)
    userApi.list = apiList
    if (!current()) return
    go('manage')
    message.value = t('user_api__added', { name: apiInfo.name })
    await nextTick()
    sourceList.value?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  }, true)
}

function toggleAlert(api) {
  void run(async() => {
    const enabled = !api.allowShowUpdateAlert
    await setAllowShowUserApiUpdateAlert(api.id, enabled)
    api.allowShowUpdateAlert = enabled
  }, true)
}

function remove(api) {
  void run(async() => {
    userApi.list = await removeUserApi([api.id])
    if (appSetting['common.apiSource'] === api.id) {
      const fallback = apiSourceInfo.find(item => !item.disabled) ?? userApi.list[0]
      updateSetting({ 'common.apiSource': fallback?.id ?? '' })
    }
    removing.value = null
  }, true)
}
</script>

<style>
#root .originBox {
  --panel: #fff;
  --ink: #19252d;
  --secondary: #62707a;
  --tertiary: #72808a;
  --tint: #f4f6f7;
  --cut: rgba(40,55,69,.1);
  --focus: #03875e;
  --strong: #00895f;
  --onStrong: white;
  --switch: #12ae7b;
  --thumbOff: #c9d1d7;
  --positive: #007953;
  --well: #e0f5ed;
  --negative: #c33838;
  --badWell: #fff1ef;
  --lift: 0 24px 65px -18px #101c2b4a,0 3px 12px #23304110,0 0 0 .5px #273a4919;
  --inset: 26px;
  --curve: cubic-bezier(.22,.65,.23,1);
  position: fixed;
  inset: 0;
  margin: auto;
  padding: 0;
  border: 0;
  -webkit-app-region: no-drag;
  overflow: hidden;
  width: min(536px,calc(100% - 40px));
  max-height: calc(100% - 44px);
  border-radius: 20px;
  color: var(--ink);
  background: var(--panel);
  box-shadow: var(--lift);
  display: flex;
  flex-direction: column;
  font: 14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
  outline: none;
  letter-spacing: 0;
  text-align: left;
}
#root:has(.lx-desktop[data-lx-dark="true"]) .originBox {
  --panel: #20272c;
  --ink: #f4f7f9;
  --secondary: #b4c0c8;
  --tertiary: #a5b2bb;
  --tint: #2b3339;
  --cut: #d4edf117;
  --focus: #4cd3a7;
  --strong: #43cc9c;
  --onStrong: #092c21;
  --switch: #2ab68a;
  --thumbOff: #515c65;
  --positive: #58d4ad;
  --well: #1d4138;
  --negative: #ff8982;
  --badWell: #512e30;
  --lift: 0 35px 80px -15px #0204077a,0 5px 22px #0a0f142b,inset 0 0 0 1px #d6eff01f;
}
.originBox * { box-sizing: border-box; }
:where(.originBox) button {
  appearance: none;
  background: transparent;
  border: 0;
  padding: 0;
  font: inherit;
  color: inherit;
}
.originRow .originBin .lx-icon { width: 20px; height: 20px; }
.originBox::backdrop {
  background: rgba(16,29,40,.21);
  backdrop-filter: blur(7px) saturate(.82);
}
.originBox .lx-icon { width: 16px; height: 16px; flex-shrink: 0; }
.originHead .lx-icon { width: 20px; height: 20px; }
.originHead h2:focus { outline: none; }
.originDoc .lx-icon:last-child { width: 13px; height: 13px; }
.originCover .lx-icon, .originBlank .lx-icon { width: 24px; height: 24px; }
.originBox button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.originFoot { flex-wrap: wrap; }
.originFoot > div { margin-left: auto; }
.originMain > * { flex-shrink: 0; }
.originMain .originList { flex-shrink: 1; }
.originBox .originSwitch span { display: block; }
.originBox .originAddress { direction: ltr; unicode-bidi: isolate; }
.originBox button {
  transition: background .16s var(--curve),color .16s,transform .16s;
  outline-offset: 2px;
}
.originBox button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.originBox button:disabled { opacity: .52; cursor: default; }
.originBox button:not(:disabled):active { transform: scale(.97); opacity: .84; }
.originHead, .originFoot, .originFoot > div, .originInfo, .originFeedback, .originTitle, .originMeta, .originSummary, .originField, .originRemove { display: flex; align-items: center; }
.originHead {
  flex: none;
  padding: 22px calc(var(--inset) - 6px) 19px var(--inset);
  gap: 6px;
}
.originHead h2 {
  font-size: 20px;
  line-height: 1.4;
  font-weight: 650;
  letter-spacing: -.024em;
}
.originHead .ib, .originRow .ib, .originBox .originClear {
  width: 32px;
  height: 32px;
  color: var(--secondary);
  border-radius: 9px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.originHead .originClose { margin-left: auto; }
.originHead .originBack { margin-left: -8px; }
.originBox .ib:hover { background: var(--tint); color: var(--ink); }
.originMain {
  padding: 0 var(--inset);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.originColumns, .originRow {
  display: grid;
  grid-template-columns: minmax(0,1fr) 106px 39px;
  align-items: center;
}
.originColumns {
  color: var(--secondary);
  font-size: 12px;
  padding: 1px 0 10px;
  line-height: 19px;
}
.originColumns b {
  font-size: 13px;
  line-height: inherit;
  font-weight: 550;
  margin-left: 2px;
  font-variant-numeric: tabular-nums;
}
.originColumns span+span { justify-self: center; }
.originList {
  margin: 0;
  padding: 0;
  list-style: none;
  border-block: 1px solid var(--cut);
  overflow: auto;
  scrollbar-width: thin;
  max-height: min(42vh,345px);
  min-height: 76px;
}
.originRow {
  grid-template-columns: 54px minmax(0,1fr) 106px 39px;
  padding: 15px 0 15px 1px;
}
.originRow+.originRow { border-top: 1px solid var(--cut); }
.originCover, .originBlank > span {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: inline-grid;
  place-items: center;
  flex: none;
  user-select: none;
  font-size: 24px;
  line-height: 1.15;
  background: var(--well);
  color: var(--positive);
}
.originCover.rose { background: #fceced; }
.originCover.sand { background: #fbf3df; }
#root:has(.lx-desktop[data-lx-dark="true"]) .originCover.rose { background: #4a343e; }
#root:has(.lx-desktop[data-lx-dark="true"]) .originCover.sand { background: #413d30; }
.originText { min-width: 0; }
.originTitle { gap: 11px; line-height: 22px; }
.originTitle strong, .originMeta {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.originTitle strong { font-size: 15px; font-weight: 600; }
.originMeta {
  font-size: 12.5px;
  line-height: 18px;
  color: var(--secondary);
  margin-top: 2px;
  gap: 6px;
  display: block;
  font-variant-numeric: tabular-nums;
}
.originMeta:empty { display: none; }
.originMeta span { margin: 0 6px; }
.originCurrent {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--positive);
  font-size: 11.5px;
  font-weight: 500;
  flex: none;
}
.originCurrent i {
  height: 6px;
  width: 6px;
  border-radius: 100%;
  background: var(--switch);
}
.originRow .originSwitch {
  width: 46px;
  min-height: 32px;
  justify-self: center;
  align-items: center;
  justify-content: center;
  border-radius: 18px;
}
.originSwitch span {
  width: 33px;
  height: 20px;
  padding: 2px;
  background: var(--thumbOff);
  border-radius: 15px;
  transition: background .18s;
  box-shadow: inset 0 0 0 .5px #00000008;
}
.originSwitch span:after {
  content: '';
  display: block;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  box-shadow: 0 1px 3px #0002,0 0 0 .5px #161b210f;
  background: white;
  transition: transform .24s var(--curve);
}
.originSwitch[aria-checked=true] span { background: var(--switch); }
.originSwitch[aria-checked=true] span:after { transform: translateX(13px); }
.originSwitch:hover span { filter: brightness(.94); }
.originRow .originBin { justify-self: end; color: var(--tertiary); }
.originRow .originBin:hover, .origMini.destructive { background: var(--badWell); color: var(--negative); }
.originRemove { grid-column: 3/-1; gap: 4px; justify-content: flex-end; }
.origMini {
  height: 30px;
  padding: 0 8px;
  border-radius: 7px;
  color: var(--secondary);
  font-size: 12px;
  font-weight: 500;
}
.origMini:hover { background: var(--tint); }
.originInfo, .originFeedback {
  line-height: 20px;
  gap: 7px;
  color: var(--secondary);
  font-size: 12.5px;
  align-items: flex-start;
  padding: 16px 0 0;
}
.originInfo svg, .originFeedback svg { margin-top: 2.5px; }
.originFeedback { color: var(--positive); font-size: 13px; overflow-wrap: anywhere; }
.originFeedback.alert { color: var(--negative); }
.originFoot {
  flex: none;
  justify-content: space-between;
  gap: 12px;
  padding: 25px var(--inset) 23px;
}
.originFoot > div { gap: 10px; }
.originDoc {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  text-decoration: none;
  color: var(--secondary);
  font-size: 12.5px;
  line-height: 32px;
  border-radius: 5px;
}
.originDoc svg:last-child { margin-left: -4px; }
.originDoc:hover { color: var(--focus); }
.origBtn {
  font-size: 13px;
  line-height: 1;
  font-weight: 530;
  gap: 7px;
  min-width: 78px;
  height: 35px;
  padding: 0 16px;
  border-radius: 9px;
  background: var(--tint);
  color: var(--ink);
  white-space: nowrap;
}
.origBtn:hover:not(:disabled) { background: color-mix(in srgb,var(--ink) 6%,var(--tint)); }
.origBtn.origPrimary { background: var(--strong); color: var(--onStrong); }
.origBtn.origPrimary:hover:not(:disabled) { background: color-mix(in srgb,var(--strong) 90%,#081e17); }
.originForm, .originReview { padding: 1px 0; }
.originForm label, .originReview h3 {
  display: block;
  font-size: 13px;
  font-weight: 550;
  line-height: 21px;
  margin: 0 0 8px;
  color: var(--ink);
}
.originField {
  position: relative;
  border-radius: 10px;
  padding: 0 8px 0 12px;
  background: var(--tint);
  color: var(--secondary);
  border: 1px solid transparent;
  gap: 9px;
}
.originField:focus-within {
  background: var(--panel);
  border-color: var(--focus);
  box-shadow: 0 0 0 3px color-mix(in srgb,var(--focus) 13%,transparent);
}
.originField.hasError { border-color: var(--negative); box-shadow: none; }
.originBox .originField input {
  color: var(--ink);
  font: 13.5px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
  flex: 1;
  min-width: 0;
  user-select: text;
  outline: none;
  background: none;
  border: none;
  height: 41px;
  padding: 0;
  box-shadow: none;
}
.originBox .originClear { width: 24px; height: 24px; }
.originForm #originTip {
  margin: 10px 0 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--secondary);
}

.originForm+.originInfo {
  padding-top: 15px;
  border-top: 1px solid var(--cut);
  margin: 20px 0 0;
}
.originBox[data-view=url] .originFoot { padding-top: 21px; }
.originSummary { gap: 12px; padding: 0 0 20px; }
.originReview h3 { margin-bottom: 7px; color: var(--secondary); font-weight: 500; }
.originAddress {
  border-radius: 10px;
  font: 12.5px/1.65 "SF Mono",Menlo,monospace;
  overflow-wrap: anywhere;
  word-break: normal;
  user-select: text;
  padding: 12px 14px;
  background: var(--tint);
  color: var(--ink);
  max-height: 116px;
  overflow: auto;
}
.originAddress strong { color: var(--positive); font-weight: 600; }
.originAddress wbr { display: inline; }

.originBlank {
  text-align: center;
  display: grid;
  place-items: center;
  align-content: center;
  min-height: 174px;
  gap: 5px;
  color: var(--secondary);
  font-size: 13px;
  border-block: 1px solid var(--cut);
}
.originBlank > span { width: 50px; height: 50px; border-radius: 15px; margin-bottom: 4px; }
.originBlank strong { font-size: 15px; color: var(--ink); }
@media (max-height:510px),(max-width:570px) {
  #root .originBox {
    --inset: 19px;
    border-radius: 16px;
    max-height: calc(100% - 24px);
  }
  .originHead { padding-top: 14px; padding-bottom: 12px; }
  .originHead h2 { font-size: 18px; }
  .originFoot { padding-block: 16px; }
  .originRow { padding-block: 11px; }
  .originList { min-height: 72px; }
  .originInfo { padding-top: 12px; }
  .originForm+.originInfo { margin-top: 12px; }
  .origBtn { padding: 0 11px; }
  .originDoc { gap: 3px; }
  .originDoc svg:last-child { display: none; }
}
@media (max-width:430px) {
  .originFoot { flex-wrap: wrap; }
  .originFoot > div { margin-left: auto; }
  .originBox .originCurrent { font-size: 0; gap: 0; }
  .originRow { grid-template-columns: 50px minmax(0,1fr) 59px 36px; }
  .originColumns { grid-template-columns: minmax(0,1fr) 59px 36px; }
}
</style>
