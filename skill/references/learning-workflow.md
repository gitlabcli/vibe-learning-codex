先明确学习者最后要做出的判断，再决定用哪些媒介。下表仅供参考。相同领域可以有不同方案。

- GPU 结构可先画出并列的 SM、共享缓存和显存，切换活跃单元。讲解内核执行时再演示线程索引与边界。容量估算应给单位、假设与练习。
- Python 逐行追踪保留左侧代码与右侧状态，遇到分支才切换输入。数学用公式对应几何和可调整量。网络先区分拓扑与消息时序，按需组合。
- UI/UX 优先使用有权展示的真实界面，给出布局依据和交互前后状态。缺少素材时用标明为示意的界面图。不要虚构实际操作结果。

# Choose by learning goal

Start with one relationship and show how it changes. Combine media according to the learning goal and complexity. These are choices, never mandatory headings. A short answer can end after the example. Increase depth via branches, then offer practice when useful.

| Kind | Primary experience | What to change or inspect |
|---|---|---|
| science | A real scene and a model or annotated cross-section | Compare forces, scale, angle or motion under explicit assumptions |
| math | Geometry with formula and a worked numerical case | Vary a parameter or switch between construction stages |
| code | Copyable source paired with flow | Follow variables, source lines and output |
| cli | Command with parameter fields and variants | Compare normal and abnormal output, units and recovery |
| network | Native sequences for each exchange, overview for topology | Follow direction, handshake, timeout or retry one message at a time |
| comparison | Common criteria and scenario buttons | Change constraints and justify the highlighted option |
| tutorial | Verified screenshot or labelled schematic plus action steps | Inspect before/after, expected result and recovery |
| concept | Everyday example and concept nodes or contrasting frames | Inspect relationships and one counterexample |
| architecture | Overview of components with frame-specific paths | Trace one request, separate control from data |
| algorithm | Structure in cells or a graph, plus flow | Trace indices and compare inputs |
| database | Table relationships and runnable SQL where appropriate | Show rows before/after, plans or transaction boundaries |
| ml | Tensor shapes and data transformations | Compare settings on a stated example, label simulated metrics |
| diagnosis | Symptom with a dependency map or log | Select hypotheses, compare evidence and isolate the failed step |
| operations | Service topology with command examples | Compare capacity or recovery states safely |
| permissions | Roles, resources and trust boundaries | Compare allowed and denied cases using a toy policy |
| design | Task tree or labelled interface wireframes | Switch between meaningful page states and error paths |
| language | Phrase groups and annotated examples | Compare substitutions, meaning and context |

For a mixed topic, choose the kind for the primary learning goal. For instance, a protocol implementation may combine an exchange with a code walkthrough. A question about principles rarely needs source code. Avoid templates, decorative animation, stock photography for abstractions and repeated summaries.
