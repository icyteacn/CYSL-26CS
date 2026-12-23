<!-- 文件路径: /cysl-web/app-uniapp/pages/records/records.vue -->
<template>
  <view class="page safe-bottom">
    <view class="filter">
      <text v-for="t in types" :key="t" class="chip" :class="{ on: type === t }" @click="type = t">{{ t }}</text>
    </view>

    <view class="card">
      <view v-if="!list.length" class="mut">暂无{{ type === '全部' ? '' : type }}记录</view>
      <view v-for="(r, i) in list" :key="i" class="rec">
        <view class="r-head">
          <text class="r-title">{{ r.title }}</text>
          <text class="tag r-tag">{{ r.type || r.category || r.label || '活动' }}</text>
        </view>
        <text class="r-meta">{{ dateText(r.date) }}<text v-if="r.location"> · {{ r.location }}</text><text v-if="r.attendees"> · {{ r.attendees }}人</text></text>
        <text class="r-sum" :class="{ open: openMap[i] }" v-if="r.summary" @click="toggle(i)">{{ r.summary }}</text>
        <text class="r-more" v-if="r.summary" @click="toggle(i)">{{ openMap[i] ? '收起 ▴' : '展开全文 ▾' }}</text>
        <view class="r-flags">
          <text class="tag f" v-if="r.signin || r.hasSignIn">签到</text>
          <text class="tag f" v-if="r.minutes || r.hasMinutes">纪要</text>
          <text class="tag f" v-if="r.photos || r.hasPhotos">照片</text>
          <text class="tag f" v-if="r.archived || r.hasArchive">归档</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app';
import { fetchAll, recordsList, dateText } from '../../utils/api.js';

const type = ref('全部');
const openMap = ref({});
const toggle = (i) => { openMap.value[i] = !openMap.value[i]; };
const types = ['全部', '支部团员大会', '支部委员会', '团小组会', '团员教育评议', '年度团籍注册', '团课', '主题团日', '谈心谈话', '推优入党', '志愿活动', '立项活动', '其他'];
const list = computed(() => {
  const rs = recordsList();
  if (type.value === '全部') return rs;
  return rs.filter(r =>
    String(r.type || r.category || r.label || '').includes(type.value)
    || (r.extraCats || []).some(c => String(c).includes(type.value))
    || (r.types || []).some(c => String(c).includes(type.value)));
});
onShow(() => fetchAll());
onPullDownRefresh(async () => { await fetchAll(true); uni.stopPullDownRefresh(); });
</script>

<style>
.filter { display: flex; flex-wrap: wrap; padding: 20rpx 24rpx 0; gap: 14rpx; }
.chip { font-size: 24rpx; background: #fff; color: #5a5f66; border-radius: 999rpx; padding: 10rpx 24rpx; }
.chip.on { background: #c62828; color: #fff; }
.rec { padding: 22rpx 24rpx; border-top: none; background: #fff; border-radius: 16rpx; margin-bottom: 16rpx; box-shadow: 0 2rpx 10rpx rgba(31, 35, 41, .05); }
.rec:first-child { border-top: none; }
.r-head { display: flex; align-items: center; justify-content: space-between; }
.r-title { font-size: 30rpx; font-weight: 600; line-height: 1.45; flex: 1; padding-right: 12rpx; }
.r-tag { background: #fdecea; color: #c62828; flex-shrink: 0; border-radius: 999rpx; padding: 4rpx 14rpx; font-size: 20rpx; }
.r-meta { display: block; font-size: 22rpx; color: #8a8f99; margin-top: 8rpx; }
.r-sum { display: block; font-size: 25rpx; color: #4a4f57; margin-top: 12rpx; line-height: 1.75; white-space: pre-wrap; max-height: 18rem; overflow: hidden; }
.r-sum.open { max-height: none; }
.r-more { display: block; text-align: right; font-size: 22rpx; color: #c62828; margin-top: 8rpx; }
.r-flags { margin-top: 12rpx; display: flex; gap: 10rpx; }
.f { background: #e8f5e9; color: #2e7d32; }
</style>
