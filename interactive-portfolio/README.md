# LIANG. 设计作品集

梁效瑀的双语设计作品集。包含 7 个设计案例、12 个过程章节和可操作的交互实验。网页右上角可切换中文与英文。

[打开正式作品集](https://liang-interactive-portfolio.aerialwombat2.chatgpt.site/)

## 本地运行

需要 Node.js 22.12+（或 20.19+）和 npm。

~~~sh
npm ci
npm run dev
~~~

打开终端给出的本地网址。生产构建使用 **npm run build**，产物位于 **dist/**。案例页有独立静态入口，支持从 **/project/01/** 到 **/project/07/** 直接访问。站点使用 React、TypeScript、Vite、Motion、Three.js 和 Lucide。

## 案例内容与授权

网站代码采用 [MIT License](LICENSE)，第三方依赖保留各自许可证。LIANG. 标识、案例内容以及作品原图、视频、Figma 和团队项目素材由各自权利人保留权利。

仓库引用正式作品集已上线的案例图片与视频。复用时可更换 **src/project-cases.json**、**src/project-english.ts** 与素材。设置 **VITE_PROJECT_ASSET_BASE** 可指向自己的素材目录，见[环境变量示例](.env.example)。开源版使用独立实现的导航文字、封面浮层和线场交互。

## English

Bilingual design portfolio by Liang Xiaoyu with seven case studies and an interactive lab. Run **npm ci** and **npm run dev** for local development. The MIT license covers the site code. The project media, case materials and branding retain their original rights.
