## 从教学规划到呈现
用目标决定资料与深度。活动是可独立交互的内容块，同一知识点可有多个连续活动。依赖和链接指向已出现的活动 id。以下可选字段放在活动层。
- concept 用 id 格式，连续相同的值形成同一内容区。diagram 配短解释可随容器宽度采用主从布局，两幅相关图可并排。宽内容保留全宽。
- depth 选 brief、core、extended。先选讲解深度，再准备对应内容。简述给必要前提，核心说明机制与后果，深入补充边界、推导或迁移案例。
- requires 列出前置 id。links 数组中每项含 target、relation 和 why。partOf 指向整体，causedBy 指向原因，related 指向相关概念，applies 指向被应用的原理。why 写具体关系。
- intent 按认知任务选 structure、sequence、cause 或 relation。结构与关系供直接探索。用 sequence 表达时序，分步代码使用 trace。每个活动的状态各自保留。
- data.type 为 diagram 时，data.diagram 使用 references/lesson-payload.md 的 overview 格式，600 × 320 画布，title、base 和 frames。用公共底图保持位置，每帧给 label、caption、marks 和可选 formula。示意图应标注简化条件。用图示真实结构，避免把硬件并发关系绘为串行箭头。

# 自适应课程协议 v2

先确定学习者要做出的判断，再拆成有先后关系的活动。学习者基础未知时给最小可观察例子。每个活动只承诺一个可检查目标。首屏突出目标和主视图，深入内容随操作展开。沿用 render_lesson，传 schemaVersion:2、lessonId、title、summary、kind、activities。未升级的课件继续走原协议。活动按前置顺序排列，id 稳定，goal 选 explain / inspect / trace / experiment / compare / practice，objective 是一句可验证目标，requires 引用前面的 id。给 data.type 和匹配的数据。选择时参考下表。

|适用条件|实现与正例|反例|验收|
|---|---|---|---|
|程序改变变量|trace 用 source、language、steps，每步 anchor 引用唯一语句，variables 给执行后快照，output 仅给本次输出，expectedOutput 对齐累计值|登记回调时执行函数体|重放、回退后结果逐步一致|
|观察状态、层次或类型|graph 的 nodes 含 name、detail，可有 role，paths 的 visits 用 node 索引、via 入边、state 快照。trace 选执行路径，explain 选结构|把并行硬件画成串行调用|可检查节点、切换真实条件路径|
|请求有方向|exchange 用 left、right、messages，每条有 from、label、detail，标明协议和端口|把响应箭头画反|两端方向及载荷可查|
|连续数值关系|plot 调整线性或二次函数的系数|切换静态图冒充计算|关键点和曲线同源|
|命令与排障|terminal 用 cases 区分参数和异常，解释各字段取值、单位、后果|把演示说成机器输出|命令、预期输出、解释共同切换|
|转换输入|pipeline 用 rows 和受控规则逐步计算|只给末态|每一步能回看输入和输出|
|选型|matrix 用共享维度和约束|脱离业务指定优劣|对齐展示，改变约束后给原因|
|概念足够清晰|text 用 body 短说明|强配无关图形|文意完整|
|需要验证|活动内 check 的 choices 每项含 label、feedback，answer 为零基索引|无关问题或只说错了|反馈说明误解和修正，允许重答|

学习记录只在点击保存后写入，答对仅是本次证据。复述交由用户主动发送。代码和命令默认教学模拟。使用准确的来源，未经验证不声称实际执行。不要输出可执行页面脚本。图形不可用时保留目标与说明。

界面采用 4、8、12、16、24 像素间距，正文 15–16，代码 14–15，弱边界、单强调色、明确焦点。代码仅在需要同步观察时分栏。移动端堆叠，长内容局部滚动。播放期间控制区不移动。检查 360 至 1280 像素、键盘、减少动效和深色模式。单次切换只更新关联状态，返回活动保留进度，重置局限在本活动。

## 生成字段速查

- id 和 lessonId 使用小写英文开头、最多 48 位的英文小写字母、数字、短横线或下划线。按学习目标选择原有 kind。activities 单次最多 64 项，超出时按理解依赖拆分并保留后续内容。每项有 id、goal、objective、data，可选 requires、check。
- trace 的 steps 每步含 title、detail、anchor，可选 codeLine、endLine、actor、variables（字符串值）、cells、focus、output。数值累加可加 change，含 name、before、add，和前后快照核对。expectedOutput 按输出顺序用换行拼接。fields 项用 token、meaning，可加 value、effect。
- graph 的 paths 各含 label 和 visits。每条路径至少两个节点，node 为零基索引，首节点之后必须给 via。state 为字符串键值。exchange 的 from 只取 left 或 right。
- plot 的 power 是 1 或 2，初始 a 是 −5 到 5 的整数，b 在 −10 到 10 之间。terminal 每个 case 含 label、command、output、explain、fields，可选 abnormal。pipeline 的 rows 是字符串数组，rules 按顺序使用 trim、lowercase、nonempty、unique。matrix 有 columns、rows（label、values）和 scenarios（label、column、why）。

```json
{
  "schemaVersion": 2,
  "lessonId": "clean",
  "title": "JSON · 数据清洗",
  "kind": "algorithm",
  "summary": "先统一格式，再去掉空值和重复项。",
  "activities": [
    {
      "id": "clean",
      "goal": "trace",
      "objective": "逐步清洗字符串数组",
      "data": {
        "type": "pipeline",
        "rows": [
          " Alice ",
          "ALICE",
          "  ",
          "Bob"
        ],
        "rules": [
          "trim",
          "lowercase",
          "nonempty",
          "unique"
        ]
      }
    }
  ]
}
```
