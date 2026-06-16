<script>
	export default {
		onLaunch: function() {
			// 检查登录状态，未登录则跳转到登录页
			const isLogin = uni.getStorageSync('isLogin')
			if (!isLogin) {
				// 延迟跳转，确保页面栈初始化完成
				setTimeout(() => {
					uni.reLaunch({
						url: '/pages/login/login'
					})
				}, 100)
			} else {
				// 已登录，跳转到首页
				setTimeout(() => {
					uni.switchTab({
						url: '/pages/index/index'
					})
				}, 100)
			}
		},
		onShow: function() {
		},
		onHide: function() {
		}
	}
</script>

<style>
	/*每个页面公共css */
</style>
