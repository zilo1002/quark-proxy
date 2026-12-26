# quark-proxy

夸克网盘分享解析 + 下载中转代理，部署在 Netlify Functions（免费版每月 100GB 流量）。
只转发夸克分享的 token/detail/preview 接口和 CDN 文件分片下载（仅允许 *.drive.quark.cn），CORS 仅放行 https://zilo1002.github.io。
