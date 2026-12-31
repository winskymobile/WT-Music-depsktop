<template lang="pug">
dt#about {{ $t('setting__about') }}
dd
  .p.small
    | WT Music 基于开源项目&nbsp;
    base-btn(min @click="openUrl('https://github.com/lyswhut/lx-music-desktop')") LX Music Desktop
    | &nbsp;二次开发并编译，免费使用。
  .p.small
    base-btn(min @click="openUrl(projectUrl)") WT Music 项目主页
    base-btn.gap-left(min @click="openUrl(releasesUrl)") 下载正式版本
    base-btn.gap-left(min @click="openUrl(projectUrl + '/issues')") 反馈问题
  .p.small
    base-btn(min @click="isShowPact = true") 许可协议
    base-btn.gap-left(min @click="openUrl(projectUrl + '/blob/main/LICENSE')") Apache License 2.0
  .p.small 本项目没有微信公众号或官方客服，请注意甄别第三方渠道。
</template>

<script setup>
import { projectUrl, releasesUrl } from '@common/release'
import { isShowPact } from '@renderer/store'
import { openUrl } from '@common/utils/electron'
</script>
