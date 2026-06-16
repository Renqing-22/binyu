<template>
	<view class="detail-container">
		<!-- 加载状态 -->
		<view class="loading-wrap" v-if="loading">
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 内容区 -->
		<scroll-view scroll-y class="content-wrap" v-else-if="animal">
			<!-- 主图区域 - 纯图片 -->
			<view class="hero-section">
				<image 
					:src="getMainImage" 
					mode="aspectFill" 
					class="hero-image"
				></image>
				<!-- 收藏按钮 -->
				<view class="like-btn" @click="toggleLike">
					<text :class="['heart-icon', isLiked ? 'active' : '']">{{ isLiked ? '♥' : '♡' }}</text>
				</view>
			</view>

			<!-- 动物信息 - 图片下方 -->
			<view class="animal-info">
				<text class="animal-name-lg">{{ animal.name }}</text>
				<text class="region-text">📍 {{ animal.region || '未知地区' }} | {{ animal.habitat || '未知栖息地' }}</text>
				<view class="meta-tags">
					<text class="meta-tag">{{ animal.category || '未知' }}</text>
					<text class="meta-tag">{{ animal.family || '未分类' }}</text>
					<view class="protection-badge" :class="getProtectionClass">{{ getProtectionText }}</view>
				</view>
			</view>

			<!-- 听故事卡片 -->
			<view class="story-card">
				<view class="story-header">
					<text class="story-icon">🎧</text>
					<text class="story-title">听故事</text>
				</view>
				<text class="story-content">{{ animal.detail || '暂无详细介绍' }}</text>
			</view>

			<!-- 体型数据 -->
			<view class="stats-grid">
				<view class="stat-item">
					<text class="stat-value">{{ animal.weight || '--' }}</text>
					<text class="stat-label">体重</text>
				</view>
				<view class="stat-item">
					<text class="stat-value">{{ animal.body_length || '--' }}</text>
					<text class="stat-label">体长</text>
				</view>
				<view class="stat-item">
					<text class="stat-value">{{ animal.shoulder_height || '--' }}</text>
					<text class="stat-label">肩高</text>
				</view>
				<view class="stat-item">
					<text class="stat-value">{{ animal.speed || '--' }}</text>
					<text class="stat-label">速度</text>
				</view>
			</view>

			<!-- 性格特点 -->
			<view class="feature-card" v-if="animal.personality">
				<view class="feature-header">
					<view class="feature-icon-wrap">
						<text class="feature-icon">💛</text>
					</view>
					<text class="feature-title">性格特点</text>
					<view class="feature-divider"></view>
				</view>
				<text class="feature-content">{{ animal.personality }}</text>
			</view>

			<!-- 保护状态 -->
			<view class="feature-card" v-if="animal.conservation_status">
				<view class="feature-header">
					<view class="feature-icon-wrap">
						<text class="feature-icon">🛡️</text>
					</view>
					<text class="feature-title">保护状态</text>
					<view class="feature-divider"></view>
				</view>
				<text class="feature-content">{{ animal.conservation_status }}</text>
			</view>

			<!-- 趣味事实 -->
			<view class="feature-card" v-if="animal.fun_fact">
				<view class="feature-header">
					<view class="feature-icon-wrap">
						<text class="feature-icon">✨</text>
					</view>
					<text class="feature-title">趣味事实</text>
					<view class="feature-divider"></view>
				</view>
				<text class="feature-content">{{ animal.fun_fact }}</text>
			</view>

			<!-- 栖息地信息 -->
			<view class="feature-card" v-if="animal.habitat">
				<view class="feature-header">
					<view class="feature-icon-wrap">
						<text class="feature-icon">🏡</text>
					</view>
					<text class="feature-title">栖息地</text>
					<view class="feature-divider"></view>
				</view>
				<text class="feature-content">{{ animal.habitat }}</text>
			</view>
		</scroll-view>

		<!-- 加载失败 -->
		<view class="error-wrap" v-else>
			<text class="error-icon">⚠</text>
			<text class="error-text">加载失败，请重试</text>
			<view class="retry-btn" @click="fetchDetail">重试</view>
		</view>
	</view>
</template>

<script>
import config from '@/common/config.js'
const BASE_URL = config.baseUrl + '/api'

export default {
	data() {
		return {
			animalId: null,
			animal: null,
			loading: true,
			isLiked: false,
			currentUserId: null
		};
	},
	
	computed: {
		// 处理图片URL（相对路径补全为完整URL）
		resolveImageUrl() {
			return (url) => {
				if (!url) return '';
				if (url.startsWith('http')) return url;
				return config.baseUrl + url;
			};
		},

		// 获取主图（优先 image_url，其次 images 数组第一张）
		getMainImage() {
			if (!this.animal) return '/static/images/animal_placeholder.png';

			// 优先使用 image_url
			if (this.animal.image_url) {
				return this.resolveImageUrl(this.animal.image_url);
			}

			// 其次使用 images 数组
			if (this.animal.images) {
				const images = Array.isArray(this.animal.images)
					? this.animal.images
					: [this.animal.images];
				return images[0] ? this.resolveImageUrl(images[0]) : '/static/images/animal_placeholder.png';
			}

			return '/static/images/animal_placeholder.png';
		},

		getProtectionText() {
			const level = this.animal?.protection_level;
			if (!level) return '未知';
			if (level.includes('CR')) return '濒危生态巨匠';
			if (level.includes('EN')) return '濒危';
			if (level.includes('VU')) return '易危';
			if (level.includes('NT')) return '近危';
			return level;
		},
		
		getProtectionClass() {
			const level = this.animal?.protection_level;
			if (!level) return '';
			if (level.includes('CR')) return 'cr';
			if (level.includes('EN')) return 'en';
			if (level.includes('VU')) return 'vu';
			if (level.includes('NT')) return 'nt';
			return '';
		}
	},
	
	onLoad(options) {
		// 读取当前登录用户ID
		const uid = uni.getStorageSync('currentUserId');
		if (uid) {
			this.currentUserId = parseInt(uid);
		}
		if (options.id) {
			this.animalId = Number(options.id);
			this.fetchDetail();
			// 从服务器获取真实收藏状态
			this.checkServerFavorite();
		} else {
			console.error('detail onLoad: 缺少 id 参数');
			this.loading = false;
		}
	},

	// 从服务器查询当前动物的收藏状态
	async checkServerFavorite() {
		if (!this.currentUserId || this.currentUserId <= 0) return;
		try {
			const res = await uni.request({
				url: `${BASE_URL}/favorites/check?user_id=${this.currentUserId}&animal_id=${this.animalId}`,
				method: 'GET'
			});
			if (res.data && res.data.code === 200) {
				this.isLiked = !!res.data.data.isFavorited;
				// 同步到本地缓存
				const fav = uni.getStorageSync('favoriteAnimals');
				const favMap = fav ? JSON.parse(fav) : {};
				if (this.isLiked) {
					favMap[this.animalId] = true;
				} else {
					delete favMap[this.animalId];
				}
				uni.setStorageSync('favoriteAnimals', JSON.stringify(favMap));
			}
		} catch (e) {
			// 兜底用本地缓存
			const fav = uni.getStorageSync('favoriteAnimals');
			const favMap = fav ? JSON.parse(fav) : {};
			this.isLiked = !!favMap[this.animalId];
		}
	},
	
	methods: {
		async fetchDetail() {
			this.loading = true;
			try {
				const res = await uni.request({
					url: `${BASE_URL}/animals/${this.animalId}`,
					method: 'GET',
					timeout: 5000
				});
				
				if (res.data && res.data.code === 200) {
					this.animal = res.data.data;
				} else {
					this.animal = null;
					uni.showToast({ title: '获取详情失败', icon: 'none' });
				}
			} catch (e) {
				console.error('请求失败:', e);
				this.animal = null;
				uni.showToast({ title: '网络请求失败', icon: 'none' });
			} finally {
				this.loading = false;
			}
		},

		getRegionText(habitat) {
			if (!habitat) return '';
			if (habitat.includes('亚洲') || habitat.includes('中国') || habitat.includes('四川') || habitat.includes('陕西') || habitat.includes('云南') || habitat.includes('长江')) return '亚洲';
			if (habitat.includes('非洲')) return '非洲';
			if (habitat.includes('俄罗斯') || habitat.includes('东北')) return '欧亚大陆';
			return '全球分布';
		},
		
		goBack() {
			uni.navigateBack();
		},
		
		async toggleLike() {
			// 未登录提示
			if (!this.currentUserId || this.currentUserId <= 0) {
				uni.showToast({ title: '请先登录', icon: 'none' });
				return;
			}

			this.isLiked = !this.isLiked;

			try {
				if (this.isLiked) {
					await uni.request({
						url: `${BASE_URL}/favorites/add`,
						method: 'POST',
						data: {
							user_id: this.currentUserId,
							animal_id: this.animalId
						}
					});
				} else {
					await uni.request({
						url: `${BASE_URL}/favorites/remove`,
						method: 'DELETE',
						data: {
							user_id: this.currentUserId,
							animal_id: this.animalId
						}
					});
				}
			} catch (e) {
				console.error('同步收藏到服务器失败:', e);
			}

			// 本地存储（兼容离线/缓存）
			const fav = uni.getStorageSync('favoriteAnimals');
			const favMap = fav ? JSON.parse(fav) : {};
			if (this.isLiked) {
				favMap[this.animalId] = true;
			} else {
				delete favMap[this.animalId];
			}
			uni.setStorageSync('favoriteAnimals', JSON.stringify(favMap));
			uni.showToast({
				title: this.isLiked ? '已收藏' : '已取消',
				icon: 'none'
			});
			// 通知列表页同步
			uni.$emit('animalLikeChanged', {
				animalId: this.animalId,
				isLiked: this.isLiked
			});
		},
		
		shareAnimal() {
			uni.showShareMenu({
				withShareTicket: true
			});
		},
		

	}
};
</script>

<style lang="scss" scoped>
.detail-container {
	display: flex;
	flex-direction: column;
	height: 100vh;
	background-color: #f5f5f5;
	color: #333;
}

/* 加载状态 */
.loading-wrap {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	background-color: #f5f5f5;
	.loading-text { font-size: 28rpx; color: #999; }
}

/* 内容区 */
.content-wrap {
	flex: 1;
}

/* 主图区 - 纯图片 */
.hero-section {
	position: relative;
	width: 100%;
	height: 480rpx;
	background-color: #e8e8e8;

	.hero-image {
		width: 100%;
		height: 100%;
	}

	.like-btn {
		position: absolute;
		right: 30rpx;
		bottom: -20rpx;
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background-color: #fff;
		box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.12);
		display: flex;
		align-items: center;
		justify-content: center;

		.heart-icon {
			font-size: 44rpx;
			color: #ccc;
			&.active { color: #e74c3c; }
		}
	}
}

/* 动物基本信息 - 图片下方 */
.animal-info {
	margin: 0 24rpx 24rpx;
	padding: 28rpx 24rpx;
	background-color: #fff;
	border-radius: 20rpx;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);

	.animal-name-lg {
		display: block;
		font-size: 42rpx;
		font-weight: bold;
		color: #222;
		margin-bottom: 8rpx;
	}

	.region-text {
		display: block;
		font-size: 24rpx;
		color: #999;
		line-height: 1.5;
		margin-bottom: 18rpx;
	}

	.meta-tags {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-wrap: wrap;

		.meta-tag {
			padding: 6rpx 18rpx;
			border-radius: 20rpx;
			font-size: 23rpx;
			background-color: #f5f5f5;
			color: #666;
		}

		.protection-badge {
			padding: 6rpx 20rpx;
			border-radius: 24rpx;
			font-size: 22rpx;
			font-weight: 500;
			color: #fff;
			&.cr { background-color: #b0b0b0; }
			&.en { background-color: #c0c0c0; }
			&.vu { background-color: #ccc; }
			&.nt { background-color: #d0d0d0; }
		}
	}
}

/* 听故事 */
.story-card {
	margin: 0 24rpx 24rpx;
	padding: 28rpx 24rpx;
	background-color: #fff;
	border-radius: 20rpx;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);

	.story-header {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 16rpx;

		.story-icon { font-size: 30rpx; }
		.story-title { font-size: 29rpx; font-weight: 600; color: #333; }
	}

	.story-content {
		font-size: 26rpx;
		color: #666;
		line-height: 1.8;
	}
}

/* 体型数据 */
.stats-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 12rpx;
	margin: 0 24rpx 24rpx;

	.stat-item {
		background-color: #fff;
		padding: 24rpx 20rpx;
		border-radius: 16rpx;
		text-align: center;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);

		.stat-value {
			display: block;
			font-size: 32rpx;
			font-weight: bold;
			color: #333;
			margin-bottom: 6rpx;
		}

		.stat-label {
			font-size: 23rpx;
			color: #999;
		}
	}
}

/* ========== 统一卡片样式 ========== */

/* 特色卡片（性格特点 / 保护状态 / 趣味事实） */
.feature-card {
	margin: 0 24rpx 24rpx;
	padding: 28rpx 24rpx;
	border-radius: 20rpx;
	background-color: #fff;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
	position: relative;
	overflow: hidden;

	.feature-header {
		display: flex;
		align-items: center;
		margin-bottom: 20rpx;

		.feature-icon-wrap {
			width: 52rpx;
			height: 52rpx;
			border-radius: 14rpx;
			background-color: #f5f5f5;
			display: flex;
			align-items: center;
			justify-content: center;
			margin-right: 16rpx;
		}

		.feature-icon {
			font-size: 26rpx;
			line-height: 1;
		}

		.feature-title {
			font-size: 29rpx;
			font-weight: 600;
			color: #333;
		}

		.feature-divider {
			flex: 1;
			height: 1rpx;
			margin-left: 16rpx;
			background-color: #e8e8e8;
		}
	}

	.feature-content {
		font-size: 26rpx;
		color: #666;
		line-height: 1.8;
	}
}

/* 错误状态 */
.error-wrap {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 20rpx;
	background-color: #f5f5f5;

	.error-icon { font-size: 80rpx; color: #ccc; }
	.error-text { font-size: 28rpx; color: #999; }

	.retry-btn {
		margin-top: 20rpx;
		padding: 16rpx 48rpx;
		background-color: #7cb342;
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
	}
}
</style>
