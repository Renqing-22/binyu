<template>
	<view class="mylikeani-container">
		<!-- 加载状态 -->
		<view class="loading-wrap" v-if="loading && !animalList.length">
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 内容区 -->
		<scroll-view 
			v-else
			scroll-y 
			class="content-scroll" 
			@scrolltolower="loadMore"
			:refresher-enabled="true"
			:refresher-triggered="refreshing"
			@refresherrefresh="onRefresh"
		>
			<!-- 动物列表 -->
			<view class="animal-grid" v-if="animalList.length">
				<view 
					class="animal-card" 
					v-for="animal in animalList" 
					:key="animal.id"
					@click="goDetail(animal.id)"
				>
					<view class="card-image-wrap">
						<image 
							:src="getImageUrl(animal)" 
							mode="aspectFill" 
							class="card-image"
						></image>
						<view class="card-like-btn" @click.stop="removeFavorite(animal)">
							<text class="heart-text liked">♥</text>
						</view>
					</view>
					<view class="card-info">
						<text class="animal-name">{{ animal.name }}</text>
						<text class="animal-family">{{ animal.family || animal.category }}</text>
					</view>
				</view>
			</view>

			<!-- 加载更多 -->
			<view class="loading-more" v-if="animalList.length">
				<text v-if="loadingMore">加载中...</text>
				<text v-else-if="noMore">— 没有更多了 —</text>
			</view>

			<!-- 空状态 -->
			<view class="empty-state" v-if="!animalList.length && !loading">
				<text class="empty-icon">♡</text>
				<text class="empty-title">暂无收藏</text>
				<text class="empty-desc">去科普页面逛逛，收藏喜欢的动物吧</text>
				<view class="go-kepu-btn" @click="goToKepu">
					<text>去科普</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
import config from '@/common/config.js'
const BASE_URL = config.baseUrl + '/api'

export default {
	data() {
		return {
			animalList: [],
			page: 1,
			limit: 10,
			loading: false,
			loadingMore: false,
			refreshing: false,
			noMore: false,
			userId: null
		};
	},
	onLoad() {
		const userInfo = uni.getStorageSync('userInfo');
		if (userInfo && userInfo.id) {
			this.userId = userInfo.id;
			this.fetchFavorites();
		} else {
			uni.showToast({ title: '请先登录', icon: 'none' });
			setTimeout(() => {
				uni.navigateBack();
			}, 1500);
		}
	},
	methods: {
		async fetchFavorites(isRefresh) {
			if (!this.userId) return;
			if (isRefresh) {
				this.page = 1;
				this.refreshing = true;
			} else {
				this.loading = true;
			}

			try {
				const res = await uni.request({
					url: `${BASE_URL}/favorites`,
					method: 'GET',
					data: {
						user_id: this.userId,
						page: this.page,
						limit: this.limit
					}
				});

				if (res.data && res.data.code === 200) {
					const list = res.data.data || [];
					// 标记全部为已收藏
					list.forEach(a => { a.isLiked = true; });

					if (isRefresh || this.page === 1) {
						this.animalList = list;
					} else {
						this.animalList = [...this.animalList, ...list];
					}

					const pagination = res.data.pagination || {};
					if (this.animalList.length >= pagination.total) {
						this.noMore = true;
					} else {
						this.noMore = false;
					}
				}
			} catch (e) {
				console.error('获取收藏列表失败:', e);
				uni.showToast({ title: '网络请求失败', icon: 'none' });
			} finally {
				this.loading = false;
				this.loadingMore = false;
				this.refreshing = false;
			}
		},

		onRefresh() {
			this.page = 1;
			this.noMore = false;
			this.fetchFavorites(true);
		},

		loadMore() {
			if (this.loadingMore || this.noMore) return;
			this.loadingMore = true;
			this.page++;
			this.fetchFavorites();
		},

		async removeFavorite(animal) {
			try {
				const res = await uni.request({
					url: `${BASE_URL}/favorites/remove`,
					method: 'DELETE',
					data: {
						user_id: this.userId,
						animal_id: animal.id
					}
				});

				if (res.data && res.data.code === 200) {
					// 从列表中移除
					this.animalList = this.animalList.filter(a => a.id !== animal.id);
					// 同步本地存储
					const fav = uni.getStorageSync('favoriteAnimals');
					const favMap = fav ? JSON.parse(fav) : {};
					delete favMap[String(animal.id)];
					uni.setStorageSync('favoriteAnimals', JSON.stringify(favMap));
					// 通知科普页同步
					uni.$emit('animalLikeChanged', {
						animalId: animal.id,
						isLiked: false
					});
					uni.showToast({ title: '已取消收藏', icon: 'none' });
				}
			} catch (e) {
				console.error('取消收藏失败:', e);
				uni.showToast({ title: '操作失败', icon: 'none' });
			}
		},

		// 解析图片URL
		resolveImageUrl(url) {
			if (!url) return '';
			if (url.startsWith('http')) return url;
			return config.baseUrl + url;
		},

		// 获取图片URL
		getImageUrl(animal) {
			if (animal.image_url) {
				return this.resolveImageUrl(animal.image_url);
			}
			const images = animal.images;
			if (!images) return '/static/images/animal_placeholder.png';
			try {
				const arr = typeof images === 'string' ? JSON.parse(images) : images;
				return arr && arr.length ? this.resolveImageUrl(arr[0]) : '/static/images/animal_placeholder.png';
			} catch (e) {
				return '/static/images/animal_placeholder.png';
			}
		},

		// 跳转详情页
		goDetail(id) {
			uni.navigateTo({
				url: `/pages/detail/detail?id=${id}`
			});
		},

		// 跳转科普页
		goToKepu() {
			uni.switchTab({
				url: '/pages/kepu/kepu'
			});
		}
	}
};
</script>

<style scoped>
.mylikeani-container {
	height: 100vh;
	display: flex;
	flex-direction: column;
	background-color: #f5f6f8;
}

.content-scroll {
	flex: 1;
	height: 100%;
}

/* 加载状态 */
.loading-wrap {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 400rpx;
}

.loading-text {
	font-size: 28rpx;
	color: #999;
}

/* 动物网格 */
.animal-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 20rpx;
	padding: 24rpx;
}

.animal-card {
	background-color: #ffffff;
	border-radius: 20rpx;
	overflow: hidden;
	border: 2rpx solid #eee;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.card-image-wrap {
	position: relative;
	width: 100%;
	height: 280rpx;
}

.card-image {
	width: 100%;
	height: 100%;
}

.card-like-btn {
	position: absolute;
	right: 16rpx;
	bottom: 16rpx;
	width: 56rpx;
	height: 56rpx;
	border-radius: 50%;
	background-color: rgba(255, 255, 255, 0.9);
	display: flex;
	align-items: center;
	justify-content: center;
	box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.15);
}

.heart-text {
	font-size: 32rpx;
	color: #e74c3c;
	line-height: 1;
}

.heart-text.liked {
	color: #e74c3c;
}

.card-info {
	padding: 18rpx 20rpx 20rpx;
}

.animal-name {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
	display: block;
	margin-bottom: 6rpx;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.animal-family {
	font-size: 22rpx;
	color: #999;
	display: block;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

/* 加载更多 */
.loading-more {
	text-align: center;
	padding: 30rpx;
	font-size: 24rpx;
	color: #bbb;
}

/* 空状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;
}

.empty-icon {
	font-size: 100rpx;
	color: #ddd;
	margin-bottom: 24rpx;
}

.empty-title {
	font-size: 32rpx;
	color: #666;
	margin-bottom: 12rpx;
	font-weight: 500;
}

.empty-desc {
	font-size: 26rpx;
	color: #aaa;
	margin-bottom: 40rpx;
}

.go-kepu-btn {
	background: linear-gradient(135deg, #4CAF50, #2E7D32);
	border-radius: 40rpx;
	padding: 20rpx 60rpx;
}

.go-kepu-btn text {
	color: #fff;
	font-size: 28rpx;
	font-weight: 500;
}
</style>
