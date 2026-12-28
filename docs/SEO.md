# 搜索引擎优化（SEO）

依据 PRD 第 19 章。原则：只让真实内容被收录；不做关键词门页，不编造地址、评分或排名承诺。

## 收录开关

以下三项同时满足，搜索引擎才能收录；缺任何一项，全站都是 `noindex`，`robots.txt` 全部禁止，网站地图为空。

1. `SEO_INDEXING_ENABLED=true`
2. `NEXT_PUBLIC_SITE_URL` 是正式的 `https://` 域名（构建和运行时都要设置）
3. API 的 `public/h5/bootstrap` 明确返回 `demo: false`。缺少标记时保持关闭。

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

- 三种语言各自的标题、描述、规范地址，以及 `ja-JP` / `en` / `zh-CN` / `x-default` 互链。`x-default` 指向英语页，供其他语言的访客使用，与自动选择语言的规则一致。
- 分享卡片（OpenGraph、Twitter），默认图片在 `hogulink-web/public/og/`。
- 结构化数据：平台、面包屑、店铺、技师服务和价格、指南文章（含发布和更新日期）。
  - 只有审核通过且启用到店服务的店铺才输出营业地址；上门店铺不输出地址。
  - 不输出评分。
  - 技师照片不进入分享卡片和结构化数据：照片授权只覆盖店铺介绍和预约页面。

## 访客语言

- 不带语言的地址按访客语言临时跳转（307，不缓存）；没有语言信息的请求（多数爬虫）进入日语。
- `/ja`、`/en`、`/zh-cn` 开头的地址从不自动跳转，搜索结果和分享链接打开的就是标明的语言。访客语言不同时，页面顶部会提示可以切换；爬虫看不到这个提示。
- `/zh-CN`、`/zh-Hant-TW`、`/en-GB`、`/ja-JP` 等地区写法永久跳转（308）到相应的规范路径。
- 语言来自浏览器发送的 `Accept-Language`，按权重匹配，忽略无效项和权重为零的语言。手动选择的 `hogulink_lang` 优先，也可以从设置清除。网址中已有语言的处理参考 [Google 多语言网站指南](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) 和 [各语言版本的互链说明](https://developers.google.com/search/docs/specialty/international/localized-versions)。

## 内容与内部链接

关键词和对应页面见 [SEO_KEYWORDS.md](SEO_KEYWORDS.md)。一个搜索意图只对应一个页面。

地区页、公开目录与网站地图共用 `publicMenuSupply`。店铺须启用并通过审核，项目须有效且有符合该服务方式的公开技师。只有到店项目时，店铺和技师仍可展示，但不会计入上门地区。没有上门供给的地区返回 404，无有效项目的详情页设置 `noindex`。网站地图索引省略空分类。

地区页的 `ItemList` 只列页面实际展示的技师，按可见顺序给出本语言的规范链接。技师和店铺摘要优先显示服务范围与参考价，个人简介较长时也能看清关键条件。遵循 [Google 结构化数据指南](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)，不标注未经查询的空档或推测的评分。

- **地区页**：标题和正文带常用地名（如中央区的銀座・日本橋），不为每个地名单独建页。地名列表在 `landing-i18n.ts`。
- **服务介绍页**：回答“什么是上门放松”，常见问题在 `visit-questions.ts`。
- **指南**：正文在 `packages/contracts/src/discovery-content.ts`。改动文字时要同步更新 `updatedOn`，网站地图和页面都会显示这个日期。
- **链接**：首页 → 地区页和服务介绍页；店铺和技师详情 → 地区页；地区页、服务介绍页 → 指南；指南之间互相链接。

指南和常见问题写的是系统实际执行的规则（费用、扣款、取消、酒店房间号等）。规则改动时，这些文字也要一起改。

## 上线步骤

1. 审核 `seo-copy.ts` 的标题和描述，以及服务介绍、指南页的三语文字。
2. 确认顶部演示条和页脚的 “Local development preview” 已消失。它们由 API 的 `APP_MODE` 决定，不需要改代码；支付仍为模拟时会显示“试运营中 · 不会实际扣款”。
3. 设置上面的三个条件。
4. 在 Google Search Console 和 Bing 网站管理员工具添加域名，把验证码填入 `GOOGLE_SITE_VERIFICATION`、`BING_SITE_VERIFICATION`，提交 `/sitemap.xml`。
5. 检查 `/robots.txt`、`/sitemap.xml`，并在 Search Console 用“网址检查”查看首页、一家店铺、一位技师和一个地区页。

收录和排名由搜索引擎决定，代码只能保证页面可发现、可理解。上线后的效果主要取决于真实店铺资料、真实评价和外部链接。

## 自动检查

- `scripts/locale-model.test.ts`：语言选择和跳转规则。
- `scripts/seo.test.ts`：收录开关、规范地址、robots、网站地图、标题长度和用词、结构化数据。
- `scripts/smoke.mjs`：实际页面的标题、描述、分享卡片、唯一主标题和结构化数据。
