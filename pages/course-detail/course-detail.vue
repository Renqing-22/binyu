<template>
	<view class="detail-container">
		<!-- 加载状态 -->
		<view class="loading-wrap" v-if="loading">
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 内容区域 -->
		<template v-else-if="course.id">
		<!-- 顶部视频区域 -->
		<view class="video-section">
			<video
				:id="'courseVideo' + course.id"
				:src="currentVideoUrl"
				:poster="getImageUrl(course.cover)"
				class="course-video"
				controls
				show-center-play-btn
				enable-play-gesture
				object-fit="cover"
				@play="onVideoPlay"
				@pause="onVideoPause"
				@ended="onVideoEnded"
			></video>
		</view>

		<!-- 标题区域 -->
		<view class="title-section">
			<text class="course-title">{{ course.title }}</text>
			<view class="course-stats">
				<text class="stat-item">▶ {{ formatPlayCount(totalViewCount) }}</text>
				<text class="stat-item">{{ (course.chapters || []).length }}节课程</text>
				<text class="stat-item">{{ formatDate(course.publish_time) }}</text>
			</view>
		</view>

		<!-- 老师信息 + 加入购物车按钮 -->
		<view class="instructor-bar">
			<view class="instructor-info">
				<image 
					v-if="course.instructor_avatar" 
					:src="getImageUrl(course.instructor_avatar)" 
					class="instructor-avatar"
					mode="aspectFill"
				></image>
				<view class="instructor-text">
					<text class="instructor-name">{{ course.instructor }}</text>
				</view>
			</view>
			<button 
				class="cart-btn"
				:class="{ 'bought': isBought }"
				size="mini"
				@click="handleCartAction"
			>
				{{ isBought ? '已购买' : '加入购物车' }}
			</button>
		</view>

		<!-- 五个互动按钮 -->
		<view class="action-bar">
			<view 
				v-for="action in actions" 
				:key="action.key"
				class="action-item"
				@click="handleAction(action.key)"
			>
				<image 
					class="action-icon" 
					:class="{ 'active': action.active }"
					:src="`/static/course_detail/${action.active ? action.iconActive : action.iconNormal}.png`"
					mode="aspectFit"
				></image>
				<text class="action-label" :class="{ 'active-text': action.active }">{{ action.label }}</text>
			</view>
		</view>

		<!-- 课程简介 -->
		<view class="info-section">
			<view class="info-header">
				<text class="info-title">课程简介</text>
			</view>
			<view class="info-content">
				<text class="info-text">{{ course.description || '暂无课程简介' }}</text>
			</view>
		</view>

		<!-- 章节列表 -->
		<view class="chapter-section">
			<view class="section-header">
				<text class="section-title">课程章节</text>
				<text class="section-count">共 {{ (course.chapters || []).length }} 节</text>
			</view>
			<view 
				v-for="(chapter, index) in displayedChapters" 
				:key="chapter.id"
				class="chapter-item"
				:class="{ 'free': index === 0, 'locked': index > 0 && !isBought, 'active': currentChapterIndex === index }"
				@click="playChapter(chapter, index)"
			>
				<view class="chapter-left">
					<text class="chapter-num">{{ chapter.chapter_num }}</text>
					<text class="chapter-title">{{ chapter.title }}</text>
				</view>
				<view class="chapter-right">
					<text v-if="index === 0" class="chapter-tag free-tag">免费</text>
					<text v-else-if="!isBought" class="chapter-tag lock-tag">🔒</text>
					<text class="chapter-views">▶ {{ formatPlayCount(chapter.view_count) }}</text>
				</view>
			</view>
			<view 
				v-if="(course.chapters || []).length > 3" 
				class="chapter-toggle"
				@click="toggleChapterList"
			>
				<text>{{ chapterExpanded ? '收起' : '展开全部' }}</text>
			</view>
		</view>

		<!-- 相关课程推荐 -->
		<view class="recommend-section" v-if="recommendList.length > 0">
			<view class="section-header">
				<text class="section-title">相关推荐</text>
			</view>
			<view 
				v-for="rec in recommendList" 
				:key="rec.id"
				class="rec-item"
				@click="goToDetail(rec.id)"
			>
				<image 
					:src="getImageUrl(rec.cover)" 
					class="rec-cover"
					mode="aspectFill"
				></image>
				<view class="rec-info">
					<text class="rec-title">{{ truncateText(rec.title, 40) }}</text>
					<view class="rec-meta">
						<view class="rec-instructor-wrap">
							<image 
								v-if="rec.instructor_avatar"
								:src="getImageUrl(rec.instructor_avatar)" 
								class="rec-instructor-avatar"
								mode="aspectFill"
							></image>
							<text class="rec-instructor">{{ rec.instructor }}</text>
						</view>
						<text class="rec-views">▶ {{ formatPlayCount(rec.total_views) }}</text>
					</view>
				</view>
			</view>
		</view>
		<!-- 加入购物车成功弹窗 -->
		<view class="cart-modal-overlay" v-if="showCartModal" @click="closeCartModal">
			<view class="cart-modal-box" @click.stop>
				<view class="cart-modal-title">加入成功</view>
				<view class="cart-modal-content">课程已加入购物车</view>
				<view class="cart-modal-buttons">
					<view class="cart-modal-btn cancel" @click="closeCartModal">我再逛逛</view>
					<view class="cart-modal-btn confirm" @click="gotoCart">去购物车结算</view>
				</view>
			</view>
		</view>
		</template>

		<!-- 加载失败 -->
		<view class="error-wrap" v-else>
			<text class="error-icon-text">数据加载失败</text>
			<view class="retry-btn" @click="loadCourseDetail">重试</view>
		</view>
	</view>
</template>

<script>
import config from '@/common/config.js'
export default {
	data() {
		return {
			courseId: null,
			course: {},
			recommendList: [],
			loading: true,
			chapterExpanded: false,
			isBought: false,
			currentVideoUrl: '',
			currentChapterIndex: 0,
			currentChapterViewCount: 0,
			currentChapterId: null,
			viewIncremented: false, // 当前章节本页播放量是否已+1
			chapterCompleted: false, // 当前章节是否已记录完成
			actions: [
				{ key: 'like', iconNormal: 'zan', iconActive: 'zan_active', label: '点赞', active: false },
				{ key: 'dislike', iconNormal: 'dislike', iconActive: 'dislike_active', label: '不喜欢', active: false },
				{ key: 'coin', iconNormal: 'bi', iconActive: 'bi_active', label: '投币', active: false },
				{ key: 'collect', iconNormal: 'xing', iconActive: 'xing_active', label: '收藏', active: false },
				{ key: 'share', iconNormal: 'send', iconActive: 'send_active', label: '分享', active: false }
			],
			apiBaseUrl: config.baseUrl,
			showCartModal: false
		}
	},
	computed: {
		displayedChapters() {
			const chapters = this.course.chapters || [];
			if (chapters.length <= 3 || this.chapterExpanded) {
				return chapters;
			}
			return chapters.slice(0, 3);
		},
		// 总播放量 = 所有章节播放量之和，章节播放量变化时自动更新
		totalViewCount() {
			const chapters = this.course.chapters || [];
			return chapters.reduce((sum, ch) => sum + (ch.view_count || 0), 0);
		}
	},
	async onLoad(options) {
		this.courseId = options.id;
		if (this.courseId) {
			await this.loadCourseDetail();   // 先获取课程详情（拿到标题后才推荐）
			this.loadRecommendCourses();      // 标题已有，基于关键词匹配
			this.checkBoughtStatus();
		}
	},
	methods: {
		getImageUrl(path) {
			if (!path) return '/static/placeholder.png';
			if (path.startsWith('http')) return path;
			if (path.startsWith('/upload')) {
				return this.apiBaseUrl + path;
			}
			return path;
		},
		formatPlayCount(count) {
			if (!count) return '0次';
			const num = Number(count);
			if (num >= 10000) {
				return (num / 10000).toFixed(1).replace(/\.0$/, '') + 'w次';
			}
			return num + '次';
		},
		formatDate(dateStr) {
			if (!dateStr) return '';
			const date = new Date(dateStr);
			return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
		},
		truncateText(text, maxLength) {
			if (!text) return '';
			if (text.length <= maxLength) return text;
			return text.substring(0, maxLength) + '...';
		},
		async loadCourseDetail() {
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/courses/detail/${this.courseId}`,
					method: 'GET',
					timeout: 5000
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					this.course = res.data.data;
					// 默认播放第一个章节的视频
					const chapters = this.course.chapters || [];
					if (chapters.length > 0) {
						this.currentVideoUrl = this.getImageUrl(chapters[0].video_url);
						this.currentChapterIndex = 0;
						this.currentChapterId = chapters[0].id;
						this.currentChapterViewCount = chapters[0].view_count || 0;
					}
				} else {
					uni.showToast({ title: '加载课程失败', icon: 'none' });
				}
			} catch (error) {
				console.error('请求失败:', error);
				uni.showToast({ title: '网络错误', icon: 'none' });
			} finally {
				this.loading = false;
			}
		},
		async loadRecommendCourses() {
			const keyword = this.extractKeywords(this.course.title);
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/courses/related`,
					method: 'GET',
					data: { keyword, exclude_id: this.courseId, limit: 3 },
					timeout: 10000
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					this.recommendList = res.data.data || [];
				}
			} catch (error) {
				console.error('加载推荐失败:', error);
			}
		},
		// 从课程标题提取多个关键词（2字以上，逗号拼接，后端 OR LIKE 多条件匹配）
		extractKeywords(title) {
			if (!title) return '';
			const keywords = new Set();
			// 1. 按显式分隔符拆分
			const segments = title.split(/[\s\-|｜,，、·—与的和之及]+/).filter(s => s.length >= 2);
			segments.forEach(s => keywords.add(s));
			// 2. 从每个片段中提取所有 2-4 字连续子串，确保像"动物"这样的词被命中
			segments.forEach(seg => {
				const maxLen = Math.min(seg.length, 4);
				for (let len = 2; len <= maxLen; len++) {
					for (let i = 0; i <= seg.length - len; i++) {
						keywords.add(seg.substring(i, i + len));
					}
				}
			});
			return Array.from(keywords).join(',');
		},
		async checkBoughtStatus() {
			const userId = uni.getStorageSync('currentUserId');
			if (!userId) {
				this.isBought = false;
				return;
			}
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/cart/checkPurchase`,
					method: 'GET',
					data: { user_id: userId, course_id: this.courseId }
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					this.isBought = res.data.data.isBought;
				}
			} catch (e) {
				this.isBought = false;
			}
		},
		toggleChapterList() {
			this.chapterExpanded = !this.chapterExpanded;
		},
		async handleCartAction() {
			if (this.isBought) {
				uni.showToast({ title: '已购买该课程', icon: 'none' });
				return;
			}
			const userId = uni.getStorageSync('currentUserId');
			if (!userId) {
				uni.showToast({ title: '请先登录', icon: 'none' });
				setTimeout(() => { uni.navigateTo({ url: '/pages/login/login' }); }, 1500);
				return;
			}
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/cart/add`,
					method: 'POST',
					data: { user_id: userId, course_id: this.courseId }
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					if (res.data.data && res.data.data.exists) {
						uni.showToast({ title: '该课程已在购物车中', icon: 'none' });
					} else {
						this.showCartModal = true;
					}
				}
			} catch (e) {
				uni.showToast({ title: '操作失败', icon: 'none' });
			}
		},
		handleAction(key) {
			const action = this.actions.find(a => a.key === key);
			if (!action) return;
			// 点赞和不喜欢互斥
			if (key === 'like') {
				const dislikeAction = this.actions.find(a => a.key === 'dislike');
				if (dislikeAction) dislikeAction.active = false;
			}
			if (key === 'dislike') {
				const likeAction = this.actions.find(a => a.key === 'like');
				if (likeAction) likeAction.active = false;
			}
			// 所有按钮都支持 toggle：点击切换，第二次取消
			if (action.active) {
				action.active = false;
				uni.showToast({ title: '已取消' + action.label, icon: 'none' });
			} else {
				action.active = true;
				uni.showToast({ title: action.label + '成功', icon: 'none' });
			}
			// 分享额外触发分享菜单
			if (key === 'share' && action.active) {
				uni.showShareMenu({
					withShareTicket: true,
					menus: ['shareAppMessage', 'shareTimeline']
				});
			}
		},
		playChapter(chapter, index) {
			if (index > 0 && !this.isBought) {
				uni.showModal({
					title: '付费课程',
					content: '第2节起需要购买后观看，是否加入购物车？',
					confirmText: '去购买',
					cancelText: '取消',
					success: (res) => {
						if (res.confirm) {
							this.handleCartAction();
						}
					}
				});
				return;
			}
			// 切换视频源
			this.currentVideoUrl = this.getImageUrl(chapter.video_url);
			this.currentChapterIndex = index;
			this.currentChapterId = chapter.id;
			this.currentChapterViewCount = chapter.view_count || 0;
			this.viewIncremented = false;
			this.chapterCompleted = false;
			// 滚动到视频区域
			uni.pageScrollTo({
				scrollTop: 0,
				duration: 300
			});
			// 更新视频组件
			const videoContext = uni.createVideoContext('courseVideo' + this.course.id, this);
			if (videoContext) {
				videoContext.stop();
				setTimeout(() => {
					videoContext.play();
				}, 300);
			}
			// 点击章节即加一次播放量
			this.incrementChapterView();
			uni.showToast({ title: `正在播放：${chapter.title}`, icon: 'none', duration: 1500 });
		},
		incrementChapterView() {
			if (this.viewIncremented) return;
			this.viewIncremented = true;
			// 前端更新章节播放量
			this.currentChapterViewCount++;
			const chapters = this.course.chapters || [];
			if (chapters[this.currentChapterIndex]) {
				chapters[this.currentChapterIndex].view_count = (chapters[this.currentChapterIndex].view_count || 0) + 1;
			}
			// 同步更新课程总播放量（totalViewCount computed 自动重新计算）
			this.course.total_views = (this.course.total_views || 0) + 1;
			// 后端更新播放量
			if (this.currentChapterId) {
				uni.request({
					url: `${this.apiBaseUrl}/api/courses/chapter/${this.currentChapterId}/view`,
					method: 'POST',
					timeout: 5000
				});
			}
		},
		onVideoPlay() {
			// 视频播放时兜底加播放量（防止 playChapter 中 request 未及时生效）
			this.incrementChapterView();
		},
		onVideoPause() {
		},
		onVideoEnded() {
			// 视频播放完毕，记录用户完成该章节
			if (this.chapterCompleted) return;
			this.chapterCompleted = true;
			const userId = uni.getStorageSync('currentUserId');
			if (!userId || !this.currentChapterId) {
				uni.showToast({ title: '未登录，无法记录', icon: 'none' });
				return;
			}
			uni.request({
				url: `${this.apiBaseUrl}/api/courses/chapter/${this.currentChapterId}/complete`,
				method: 'POST',
				timeout: 5000,
				data: { user_id: userId },
				success: (res) => {
					if (res.statusCode === 200 && res.data.code === 200) {
						uni.showToast({ title: '学习完成', icon: 'success' });
					} else {
						uni.showToast({ title: res.data.message || '记录失败', icon: 'none' });
					}
				},
				fail: () => {
					uni.showToast({ title: '网络错误，记录失败', icon: 'none' });
				}
			});
		},
		goToDetail(id) {
			uni.redirectTo({
				url: `/pages/course-detail/course-detail?id=${id}`
			});
		},
		closeCartModal() {
			this.showCartModal = false;
		},
		gotoCart() {
			this.showCartModal = false;
			uni.navigateTo({ url: '/pages/cart/cart' });
		}
	}
}
</script>

<style lang="scss" scoped>
.detail-container {
	min-height: 100vh;
	background: #f5f5f5;
	padding-bottom: 40rpx;
}

// 加载状态
.loading-wrap {
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 200rpx 0;
	.loading-text { font-size: 28rpx; color: #999; }
}

// 错误状态
.error-wrap {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 200rpx 0;
	.error-icon-text { font-size: 28rpx; color: #999; margin-bottom: 20rpx; }
	.retry-btn {
		padding: 16rpx 48rpx;
		background-color: #4caf50;
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
	}
}

// 视频区域
.video-section {
	width: 100%;
	background: #000;

	.course-video {
		width: 100%;
		height: 420rpx;
	}
}

// 标题区域
.title-section {
	background: #ffffff;
	padding: 20rpx 30rpx;

	.course-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
		line-height: 1.5;
		display: block;
	}

	.course-stats {
		margin-top: 12rpx;
		display: flex;
		gap: 20rpx;

		.stat-item {
			font-size: 24rpx;
			color: #999999;
		}
	}
}

// 老师信息栏
.instructor-bar {
	background: #ffffff;
	padding: 16rpx 30rpx;
	display: flex;
	align-items: center;
	justify-content: space-between;

	.instructor-info {
		display: flex;
		align-items: center;
		gap: 12rpx;

		.instructor-avatar {
			width: 60rpx;
			height: 60rpx;
			border-radius: 50%;
		}

		.instructor-text {
			.instructor-name {
				font-size: 28rpx;
				color: #333333;
				font-weight: 500;
			}
		}
	}

	.cart-btn {
		margin: 0;
		padding: 12rpx 30rpx;
		font-size: 26rpx;
		border-radius: 50rpx;
		background: linear-gradient(135deg, #4caf50, #66bb6a);
		color: #ffffff;
		border: none;
		line-height: 1.5;

		&::after {
			border: none;
		}

		&.bought {
			background: #e0e0e0;
			color: #999999;
		}
	}
}

// 互动按钮栏
.action-bar {
	background: #ffffff;
	display: flex;
	justify-content: space-around;
	padding: 20rpx 0;

	.action-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6rpx;
		padding: 10rpx 20rpx;

		.action-icon {
			width: 44rpx;
			height: 44rpx;

			&.active {
				transform: scale(1.15);
			}
		}

		.action-label {
			font-size: 22rpx;
			color: #999999;

			&.active-text {
				color: #a8c46c;
			}
		}
	}
}

// 课程简介
.info-section {
	background: #ffffff;
	margin-top: 20rpx;
	padding: 20rpx 30rpx;

	.info-header {
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid #f0f0f0;

		.info-title {
			font-size: 30rpx;
			font-weight: bold;
			color: #333333;
		}
	}

	.info-content {
		padding-top: 16rpx;

		.info-text {
			font-size: 28rpx;
			color: #666666;
			line-height: 1.8;
		}
	}
}

// 章节区域
.chapter-section {
	background: #ffffff;
	margin-top: 20rpx;
	padding: 20rpx 30rpx;

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid #f0f0f0;
		margin-bottom: 10rpx;

		.section-title {
			font-size: 30rpx;
			font-weight: bold;
			color: #333333;
		}

		.section-count {
			font-size: 24rpx;
			color: #999999;
		}
	}

	.chapter-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		&:last-child {
			border-bottom: none;
		}

		&.active {
			background: #e8f5e9;
			border-radius: 12rpx;
			margin: 0 -16rpx;
			padding: 24rpx 16rpx;
			border-bottom: none;
			.chapter-title {
				color: #4caf50;
				font-weight: 600;
			}
			.chapter-num {
				background: #e8f5e9;
				color: #4caf50;
			}
			.chapter-views {
				color: #4caf50;
			}
		}

		.chapter-left {
			display: flex;
			align-items: center;
			gap: 16rpx;
			flex: 1;

			.chapter-num {
				width: 44rpx;
				height: 44rpx;
				background: #f0f0f0;
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 24rpx;
				color: #666666;
				flex-shrink: 0;
			}

			.chapter-title {
				font-size: 28rpx;
				color: #333333;
				flex: 1;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
		}

		.chapter-right {
			display: flex;
			align-items: center;
			gap: 16rpx;
			flex-shrink: 0;

			.chapter-tag {
				font-size: 22rpx;
				padding: 4rpx 12rpx;
				border-radius: 8rpx;

				&.free-tag {
					background: #e8f5e9;
					color: #4caf50;
				}

				&.lock-tag {
					font-size: 24rpx;
				}
			}

			.chapter-views {
				font-size: 22rpx;
				color: #999999;
			}
		}

		&.free .chapter-num {
			background: #f0f0f0;
			color: #8a8a8a;
		}

		&.locked .chapter-title {
			color: #999999;
		}
	}

	.chapter-toggle {
		text-align: center;
		padding: 24rpx 0 10rpx;
		font-size: 28rpx;
		font-weight: 500;
		color: #4caf50;
	}
}

// 推荐区域
.recommend-section {
	background: #ffffff;
	margin-top: 20rpx;
	padding: 20rpx 30rpx;

	.section-header {
		display: flex;
		align-items: center;
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid #f0f0f0;
		margin-bottom: 10rpx;

		.section-title {
			font-size: 30rpx;
			font-weight: bold;
			color: #333333;
		}
	}

	.rec-item {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		&:last-child {
			border-bottom: none;
		}

		.rec-cover {
			width: 240rpx;
			height: 140rpx;
			border-radius: 12rpx;
			flex-shrink: 0;
		}

		.rec-info {
			flex: 1;
			display: flex;
			flex-direction: column;
			justify-content: space-between;

			.rec-title {
				font-size: 28rpx;
				color: #333333;
				line-height: 1.5;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}

			.rec-meta {
				display: flex;
				justify-content: space-between;
				align-items: center;

				.rec-instructor-wrap {
					display: flex;
					align-items: center;
					gap: 8rpx;
				}

				.rec-instructor-avatar {
					width: 32rpx;
					height: 32rpx;
					border-radius: 50%;
				}

				.rec-instructor {
					font-size: 24rpx;
					color: #999999;
				}

				.rec-views {
					font-size: 22rpx;
					color: #999999;
				}
			}
		}
	}
}

// 加入购物车成功弹窗
.cart-modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
}
.cart-modal-box {
	width: 560rpx;
	background: #ffffff;
	border-radius: 24rpx;
	padding: 50rpx 40rpx 30rpx;
	text-align: center;
}
.cart-modal-title {
	font-size: 34rpx;
	font-weight: bold;
	color: #333333;
	margin-bottom: 16rpx;
}
.cart-modal-content {
	font-size: 28rpx;
	color: #666666;
	margin-bottom: 40rpx;
}
.cart-modal-buttons {
	display: flex;
	gap: 20rpx;
}
.cart-modal-btn {
	flex: 1;
	height: 80rpx;
	line-height: 80rpx;
	border-radius: 40rpx;
	font-size: 28rpx;
	text-align: center;
	&.cancel {
		background: #f5f5f5;
		color: #666666;
	}
	&.confirm {
		background: linear-gradient(135deg, #4caf50, #66bb6a);
		color: #ffffff;
	}
}
</style>