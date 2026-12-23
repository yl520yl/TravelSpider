# 云览云南 · 云南文旅舆情监测与智能问答平台

《大数据分析及安全》与《机器学习 / 深度学习》两门课程的共用项目，当前以「云览云南」平台形态交付：面向云南 16 个州（市）的文旅舆情监测与问答服务。底层是文旅评论与笔记的多源采集、清洗去重、情感与主题分析、加密存储与安全防护；在此之上做出地区舆情看板、负面率预警与处置记录，以及「决策分析 / 旅游咨询」双模式的在线问答，游客可按地点、预算、人群与交通偏好咨询行程。AI 侧另有从零训练的字符级 TextCNN 情感三分类，并补充对抗鲁棒性、模型文件安全与低置信度兜底三项实验。

> 仓库地址：<https://github.com/yl520yl/TravelSpider> ｜ 主分支：`main`

## 项目速览

| 维度 | 说明 |
|---|---|
| 交付形态 | 「云览云南」舆情监测与智能问答平台（FastAPI + LangGraph + 在线大模型，8768）+ 数据分析与安全存储工程（Flask，8000） |
| 课程 | 《大数据分析及安全》期末大作业 + 《机器学习 / 深度学习》课程项目 |
| 团队 | 云南大学软件学院，2 人组 |
| 覆盖范围 | 云南 16 个州（市）；地区统计覆盖 112 篇笔记、24 个对象，其中 11 个州市有样本 |
| 数据底座 | 31,833 条原始评论 → 清洗去重后 26,487 条有效语料；平台演示用 7,820 条酒店评论 + 3,370 篇笔记（全库 11,190 条） |
| 技术栈 | Python 3.11 · Flask · FastAPI · LangGraph · ECharts · pandas / numpy · cryptography · PyTorch（独立环境） |
| 代码规模 | 约 7,100 行，六类核心算法（SimHash / Jaccard / TF-IDF / 情感词典 / K-Means / PCA）全部手写 |
| 交付物 | 舆情地图与预警演示 + 双模式问答 + 六页面可视化站点 + 安全演示 + 双课程报告（图 22 张、表 8 张、问答手册 37 问） |

## 获取项目（组员从这里开始）

```powershell
# 方式一：克隆（推荐，后续可直接 pull 更新）
git clone https://github.com/yl520yl/TravelSpider.git
cd TravelSpider-main

# 方式二：不装 Git，打开仓库页面 → Code → Download ZIP，解压即用
```

已经克隆过的，拉取最新改动：

```powershell
git pull
```

仓库里已包含必要数据（`rednote_notes.csv`、`rebuildPlan/tourism-agent/data/` 下的样例表）与全部报告图表，克隆下来不用再找素材；`data/raw`、`models/*.pt`、`.localdeps`、虚拟环境、缓存等按 `.gitignore` 不入库，需要时由脚本重建。

## 环境准备

```powershell
# 主环境（采集 / 分析 / 站点 / 安全模块）：Python 3.11
python --version
pip install -r requirements.txt

# 验证安装
python -m pytest -q
```

说明：

- 主环境**不安装 PyTorch**，深度学习部分单独一套环境（见下文「深度学习扩展」），两边通过 JSON 产物和 `state_dict` 交接。
- `requirements.txt` 里的版本是实测可用的组合（numpy 1.26 / pandas 2.0 / pyarrow 11）。如果本机已有全局包冲突，建议建虚拟环境：

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## 快速开始

```powershell
# 0. 安装依赖
pip install -r requirements.txt

# 1. 看采集计划（默认 dry-run，零网络请求）
python main.py crawl

# 2. 小规模实抓（必须显式加 --live 才会发请求）
python main.py crawl --live --limit 20 --source qyer

# 3. 清洗 + 去重 + 聚合
python main.py pipeline

# 4. 启动可视化站点（默认 http://127.0.0.1:8000；要演示加密传输加 --tls 走自签 HTTPS）
python main.py serve

# 5. 启动安全演示（http://127.0.0.1:8100，独立进程、内存数据；同样支持 --tls）
python main.py demo

# 6. 查看当前数据状态
python main.py status
```

## 云览云南平台（舆情监测与智能问答）

主交付形态就在同一个仓库里：`rebuildPlan/tourism-agent/`，与本机 8000 端口的 Flask 站点相互独立，端口 8768。

```powershell
cd rebuildPlan\tourism-agent
python -m pip install -r requirements.txt
copy .env.example .env        # 填入自己的模型密钥，未配置时问答会提示原因而不是编答案
python start_8768.py          # 打开 http://127.0.0.1:8768/
```

- **地区分析**：地图、地区榜或下拉框选择 16 个州（市）之一，按月份筛选；可展开样本摘录，核对笔记编号、日期与正文片段。地图归属取对象地区字段，不用作者 IP。
- **预警演示**：按模拟对象与自然月比对「当月负面率 vs 前三个月基线」，增幅 ≥5 个百分点为关注、≥10 为预警，附问题分布与处置登记。
- **决策分析 / 旅游咨询**：两种模式分开处理，答案内嵌引用与可展开的联网资料；追问会带上最近四轮上下文。决策分析不联网，旅游咨询可接搜索服务。
- **使用边界**：地图颜色表示样本覆盖量，酒店评论的对象与日期为模拟映射，预警仅用于课程演示；页面上的数字不代表云南各地真实游客满意度。

`.env` 与真实密钥不入库；换电脑不必拷贝 `.localdeps`，用新虚拟环境装 `requirements.txt` 即可。

## 目录结构

```
main.py                 命令行入口（crawl / import / clean / build / pipeline / serve / demo / status）
config/                 YAML 配置：运行参数、采集源、POI 别名、数据表字段映射
collector/              HTTP 客户端、优先队列调度器、站点解析器、批量导入
processing/             归一化、SimHash/Jaccard 去重、TF-IDF、情感打分、K-Means、PCA、聚合
security/               AES-256-GCM、JWT、审计、TLS、令牌桶、独立安全演示
ml/                     字符级 TextCNN（导出 / 训练 / 评估 / 对抗），独立 PyTorch 环境
models/                 模型 state_dict + SHA-256 + manifest.json（权重不入库）
web/                    Flask 站点（6 页面 + 9 个只读 API）与前端静态资源
tests/                  77 项单元与端到端测试
tools/                  图表生成、Word 导出、页面截图等辅助脚本
outputs/figures/        报告用图 22 张（fig01–fig21，另有 legacy/）
outputs/report/         双课程报告：大数据版（00–06）+ AI 版（ai/）
rebuildPlan/            「云览云南」主平台：地区舆情地图、预警演示、双模式问答（FastAPI + LangGraph）
```

`rebuildPlan/tourism-agent/` 就是「云览云南」主平台（方面级情感分析 ABSA、地区预警、决策分析 / 旅游咨询双模式问答、行程规划，FastAPI + LangGraph + ECharts），目录内有独立的 README、`requirements.txt`、运行说明与优化说明，可单独启动；只关心底层数据分析与 Flask 站点的组员可以完全不进这一层。

## 深度学习扩展（AI 课程）

训练与推理跑在独立的 PyTorch 环境，产物落 JSON，Flask 只读，主环境不安装 torch。先把下面命令里的 `<torch-venv>\python.exe` 换成你自己的 PyTorch 解释器路径（也可先 `python -m venv .venv-torch` 建一个独立环境，再装 `torch`）：

```powershell
# 1. 导出数据集（从清洗后的语料切分训练 / 验证 / 测试）
<torch-venv>\python.exe ml\export_dataset.py

# 2. 训练字符级 TextCNN
<torch-venv>\python.exe ml\train_textcnn.py

# 3. 评估（准确率、macro-F1、混淆矩阵）
<torch-venv>\python.exe ml\evaluate.py

# 4. 对抗鲁棒性实验
<torch-venv>\python.exe ml\attack.py
```

跑完后打开 `http://127.0.0.1:8000/ai`。模型为字符级 TextCNN（25.99 万参数），测试集 7,427 条上 accuracy 88.85%、macro-F1 72.83%。

## 设计约定

- **默认不联网。** `HttpClient.fetch()` 在 `allow_network=False` 时直接抛 `NetworkDisabled`，dry-run 只打印计划。
- **失败不造数。** `SourceResult` 在构造时强制校验：状态不是 `ok` 就必须零行，否则抛异常。
- **算法自实现。** SimHash、Jaccard、TF-IDF、情感词典打分、K-Means（k-means++ 初始化 + Lloyd 迭代）、PCA 全部手写在 `processing/`。scikit-learn 只出现在测试里做对拍。
- **聚合前置。** 所有统计在 `build` 阶段算好写 JSON，接口只读不计算，保证点击响应在毫秒级。
- **训练与展示解耦。** AI 产物同样是 JSON，`web/` 不 import torch；模型只存 `state_dict`，加载用 `weights_only=True`。
- **安全与展示分离。** 主系统（8000）只读展示；安全演示（8100）独立进程、独立配置、内存数据，进程退出即清空。

## 数据集接入

如果拿到的是结构化评论表，改 `config/dataset_map.yaml` 里的列映射即可，不用动代码：

```yaml
profiles:
  mydata:
    source: "external"
    required: ["text"]
    columns:
      poi_name: "店铺名"
      rating: "评分"
      text: "评论内容"
      date: "评论时间"
    rating_scale: 5
```

```powershell
python main.py import --path D:/data/reviews.csv --profile mydata
python main.py pipeline
```

## 测试

```powershell
python -m pytest -q
```

77 项全部通过。测试覆盖解析器、去重、情感、TF-IDF、K-Means、加密、鉴权、Cookie 加固、限流、API、端到端流水线，以及 AI 侧的归一化、标签映射、词表、时间切分与混淆矩阵手算。

## 文档索引

| 文件 | 内容 |
|---|---|
| `大作业要求.md` | 课程原始要求与评分口径 |
| `项目介绍.md` | 选题背景、系统设计、关键代码位置、数据口径（面向答辩与评审） |
| `AI改造方案.md` | 从大数据版到 AI 版的改造思路与实验设计 |
| `outputs/report/00-报告正文.md` | 大数据课程报告正文（七章，另有同名 `.docx`） |
| `outputs/report/01-汇报思路与讲稿.md` | 答辩讲稿 |
| `outputs/report/02-PPT大纲.md` | 汇报 PPT 结构 |
| `outputs/report/04-答辩问答手册.md` | 37 个预设问题与答复 |
| `outputs/report/05-算法原理速查.md` | 各算法公式与解释速查 |
| `outputs/report/06-项目结构与开发过程.md` | 模块职责、开发顺序、踩坑记录 |
| `outputs/report/ai/` | AI 课程报告、汇报方案、TextCNN 专题 |
| `rebuildPlan/tourism-agent/云览云南完整优化说明.md` | 平台改造说明：三个视图的统计口径、预警规则、问答模式与验收方式 |
| `rebuildPlan/tourism-agent/云览云南运行说明.md` | 本机启动、模型配置、演示路线与代码入口 |

## 协作约定

- 主分支 `main` 保持可运行：提交前先跑 `python -m pytest -q`，别把红着的测试推上来。
- 各自改动走独立分支，提 PR 合并，避免直接在 `main` 上互相覆盖：

```powershell
git checkout -b feature/你的改动
git add -A
git commit -m "改动说明：做了什么、为什么"
git push -u origin feature/你的改动
```

- 提交信息用中文写清「做了什么」，大改动附上影响范围（哪些模块、哪些产物会变）。
- 数据、模型权重、虚拟环境、日志不要提交（`.gitignore` 已覆盖，别用 `git add -f` 绕开）。
- 密钥走环境变量（如 `KUNMING_SECRET_KEY`）或本地 `.env`，`.env` 不入库；需要样例就看 `rebuildPlan/tourism-agent/.env.example`。

## 常见问题

**`python main.py crawl` 什么都没抓？** 默认就是 dry-run，只打印计划；要真抓必须加 `--live`。

**站点起来但图表空白？** 先跑 `python main.py pipeline` 生成 `outputs/` 下的聚合 JSON，接口只读不算。

**`/ai` 页面 404 或数据为空？** AI 页面依赖 `ml/` 脚本产出的 JSON，先在 PyTorch 环境里把四个脚本跑完。

**装依赖时 pyarrow / numpy 报版本冲突？** 用虚拟环境重装（见「环境准备」），别混用全局包。

**端口被占用？** `python main.py serve --port 8010`、`python main.py demo --port 8110` 换端口。
