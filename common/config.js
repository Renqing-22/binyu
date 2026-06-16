// 统一 API 地址配置
// 开发者工具模拟器使用 localhost/127.0.0.1 即可
// 真机调试时，改为当前电脑的局域网 IP（cmd 输入 ipconfig 查看 IPv4 地址）
const BASE = 'http://127.0.0.1:3000'

export default {
  baseUrl: BASE,
  // 图片地址转换：相对路径 → 完整 URL
  imgUrl(path) {
    if (!path) return BASE + '/upload/user/moren.jpg'
    if (path.startsWith('http')) return path
    return BASE + path
  }
}
