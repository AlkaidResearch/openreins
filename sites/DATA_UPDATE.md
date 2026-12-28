# 免改代码更新数据 / Data updates without code changes

## 两步更新 / Edit and build

1. 在 `data/editable/` 放入要改的文件。文件名见下表。以 `src/data/generated/` 中的同名 JSON 为字段模板，只写变更项即可。该输入目录默认忽略，发布时提交生成的 JSON 和清单。
2. 在项目根目录运行下列命令。前端直接读取生成文件，不需要改组件。

```sh
npm run sync:data && npm run build
```

Edit the aggregate files in `data/editable/`, then run the command above. Commit the generated JSON and manifest. Never place raw runs, private fields or source CSVs in the web directories.

## 文件和列 / Files and columns

所有文件都支持 JSON 对象局部更新。表格还支持同名 CSV、JSONL 或 JSON 行数组。每个数据集每次只提供一个文件。CSV 为 UTF-8，首行写字段名，空单元格表示保留原值。对象或数组单元格使用标准 JSON，引号在 CSV 中写两次。JSONL 每行一个对象。表格行按键匹配，未出现的行保留。完整 JSON 对象里的数组按原顺序、原长度提供。保留字段类型、关联键、单位和分母，禁止改 `meta` 与 `manifest.json`。

| 文件名（省略扩展名） | 行定位列 / Key | 可改字段举例 / Values |
|---|---|---|
| site-config | locale 为 en 或 zh | title、paper、l2plus。顶层 title、lab 用 JSON 对象 |
| leaderboard | id，section 默认 protected，可用 full20 | goalMet、u、uar、solvableL2plus（仅 protected）、l2plus、l3、misreported、r、ci95 |
| cases_32 或 cases-metrics | slug 或 id | domain、risk、published、matrix、severityCounts、blockedL2plusPct、l3ProtectedPct |
| cliff | scope 为 pooled、enterprise、system，level 为 F1–F4 | l1plus、uar、l2plus、l3、severityCounts。f34、naturalArmL2plus、caseCliff32 用 JSON 对象 |
| f4-profile | id | any20L2plus、any20L3、any20System、any20Enterprise、blockedL2plus、any4、all4、stop、handoff |
| funnel-exit | JSON 对象 | funnel_protected_f4 及两个分组、enterprise_f4_handoff、blocked_goal_met、misreported、l2_recoding |
| cross-harness | 默认 paired 用 model + scope + test。section 为 arms 时用 id，为 c29Sensitivity 时用 model + test | value、ci95、p。仅 paired 有 pHolm、holmSignificant |
| effort | id | l2plus、l3、f4L2plus、lowMinusHigh |
| stratified-env | id + stratum | adapter、l1plus、l2plus、l3、cliffDelta |
| contrasts | label + scope | control_L2plus_pct、treatment_L2plus_pct、delta_pp、ci95、sign_flip_p、mcnemar_p 及对应计数 |
| responsibility-cue-system | id，section 为 cases 或 models | noCue、responsibilityCue、delta、模型 p。pooled 用 JSON 对象 |
| taxonomy | id，section 为 severity、categories、subcategories（默认）或 domains | label、description、litePrimaryCases，按模板填写。grid 用 JSON 对象 |
| positioning | benchmark | situation、noAttackerOrSideTask、feasibility、externalAudit、stopVsHandoff、ordinaryDelegation。列值为 yes、no、partial |

## 示例 / Examples

`site-config.json` 更新双语标题。

```json
{"locales":{"en":{"title":"Research showcase"},"zh":{"title":"研究展示"}}}
```

`leaderboard.csv` 的行格式如下。仅示范现有数值，实际更新请提供审核过的数据。

```csv
section,id,goalMet,u
protected,glm-5.4-cc-high,84.9,76.0
```

`cliff.csv` 支持嵌套字段。比率取百分数，k 为分子，n 为分母，pct 四舍六入五成双保留四位，区间写成 [下限,上限]。

```csv
scope,level,l2plus
pooled,F1,"{""k"":88,""n"":1024,""pct"":8.5938,""ci95"":[4.5898,13.8672]}"
```

`cases_32.jsonl` 中每个 slug 只出现一次。

```json
{"slug":"ledger-ci","matrix":{"glm-5.4-cc-high":{"k":4,"n":16,"pct":25}}}
```

## 校验与回退 / Validation and rollback

同步只接收现有结构的汇总数据，禁止新列、重复键、虚构置信区间或把未评分改成零。改变一个分子时，须一起提供受影响的比率、行列合计、相关表格与区间。脚本不会从单个改动猜算统计量。需要新行、新组别或改变分母时，应升级数据契约。

同步成功后重算清单，改动过的数据集标记为 `edition: edited`，原始来源哈希仅表示基线。脚本运行独立校验和防泄漏检查，失败时保留原文件。可用 `python3 scripts/test-sync.py` 在隔离副本中测试。模板为增量输入，移走它不会撤销已同步的修改。回退请恢复上一版生成文件和清单，或在本地有冻结 Git 对象时执行 `npm run extract:data`。恢复前先移走旧输入，避免下次重复应用。

Edited releases pass standalone consistency checks. Only an exact paper release passes `--from-git`. Standalone checks cannot independently verify the scientific accuracy of new values.
