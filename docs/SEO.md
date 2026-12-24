# 搜索引擎优化（SEO）

依据 PRD 第 19 章。原则：只让真实内容被收录；不做关键词门页，不编造地址、评分或排名承诺。

## 收录开关

以下三项同时满足，搜索引擎才能收录；缺任何一项，全站都是 `noindex`，`robots.txt` 全部禁止，网站地图为空。

1. `SEO_INDEXING_ENABLED=true`
2. `NEXT_PUBLIC_SITE_URL` 是正式的 `https://` 域名（构建和运行时都要设置）
3. API 返回的不是演示数据（`APP_MODE` 不是 `demo`）

判断逻辑在 `hogulink-web/src/lib/seo-model.ts` 的 `indexingOpen` 和 `seo.ts` 的 `siteIndexable`。测试环境（`compose.staging.yaml`）固定为关闭。

## 页面范围

| 页面                                                               | 开放后收录 | 说明                                                   |
| ------------------------------------------------------------------ | ---------- | ------------------------------------------------------ |
| 首页、项目、技师、店铺、发现                                       | 是         | 筛选条件的规范地址是原列表；店铺翻页各自规范           |
| 技师详情、店铺详情                                                 | 是         | 只含已公开资料；已下架返回 404                         |
| 地区页 `/areas/tokyo/*`                                            | 是         | 只列出确实有技师可上门的地区                           |
| `/services/relaxation`、`/guides/*`                                | 审核后     | 三种语言的文字经人工审核后，把路径加入 `reviewedPages` |
| 发现帖子、法律文件、入驻、账户、预约、支付、店铺端、技师端、平台端 | 否         | 固定 `noindex` 或在 `robots.txt` 禁止                  |

## 每页输出

- 三种语言各自的标题、描述、规范地址，以及 `ja-JP` / `en` / `zh-CN` / `x-default` 互链。
- 分享卡片（OpenGraph、Twitter），默认图片在 `hogulink-web/public/og/`。
- 结构化数据：平台、面包屑、店铺、技师服务和价格、指南文章。
  - 只有审核通过且启用到店服务的店铺才输出营业地址；上门店铺不输出地址。
  - 不输出评分。
  - 技师照片不进入分享卡片和结构化数据：照片授权只覆盖店铺介绍和预约页面。

## 上线步骤

1. 审核 `seo-copy.ts` 的标题和描述，以及服务介绍、指南页的三语文字。
2. 替换页面里固定的演示提示（顶部演示条、页脚 “Local development preview”）。
3. 设置上面的三个条件。
4. 在 Google Search Console 和 Bing 网站管理员工具添加域名，把验证码填入 `GOOGLE_SITE_VERIFICATION`、`BING_SITE_VERIFICATION`，提交 `/sitemap.xml`。
5. 检查 `/robots.txt`、`/sitemap.xml`，并在 Search Console 用“网址检查”查看首页、一家店铺、一位技师和一个地区页。

收录和排名由搜索引擎决定，代码只能保证页面可发现、可理解。上线后的效果主要取决于真实店铺资料、真实评价和外部链接。

## 自动检查

- `scripts/seo.test.ts`：收录开关、规范地址、robots、网站地图、标题长度和用词、结构化数据。
- `scripts/smoke.mjs`：实际页面的标题、描述、分享卡片、唯一主标题和结构化数据。
