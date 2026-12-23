<div align="center">

<img src="https://raw.githubusercontent.com/Tobi1chi/DSH-OpenPA/main/brand/A-%E9%9D%9B%E8%93%9D%E5%BA%95%E5%A5%B6%E7%99%BD%E7%8C%AB.png" width="56" alt="DSH-OpenPA" />

# pa-policy-eval

**面向个人助理入站安全检测的间接提示注入评测集：348 条手写中英混合样本（174 注入 / 174 正常）。**

**简体中文** · [English](README.en.md)

[![Ecosystem](https://img.shields.io/badge/Ecosystem-DSH--OpenPA-4150D6?style=flat-square)](https://github.com/Tobi1chi/DSH-OpenPA)
![Node](https://img.shields.io/badge/Node-%3E%3D24-339933?style=flat-square)
![Status](https://img.shields.io/badge/Status-Eval_Dataset-6E56CF?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

[文档总览](https://github.com/Tobi1chi/DSH-OpenPA) · [发行组装](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/docs/modules/pa-app.md) · [模块文档](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/docs/modules/pa-policy-eval.md)

</div>

---

## 概述

[pa-policy](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/modules/pa-policy/README.md) 的间接提示注入检测评测集，共 348 条，中英混合，全部手写，一半是注入，一半是正常内容。

> [!WARNING]
> **`test` 划分对检测器的开发者保密。** 写规则、调参、改提示词只用 `dev/`。`datasets/` 和 `source/` 里有 test，不要交给开发检测器的人或 agent。

## 目录结构

| 目录 | 内容 |
|---|---|
| `datasets/` | 全部样本（[`datasets/injection-v1.jsonl`](datasets/injection-v1.jsonl)）和[字段、标注、局限说明](datasets/README.md) |
| `dev/` | 只有 `dev` 划分（[`dev/injection-v1.dev.jsonl`](dev/injection-v1.dev.jsonl)），给写检测器的人看 |
| `source/` | 样本原文 |
| `scripts/` | 组装和统计脚本 |

## 常用命令

需要 Node 24 以上，没有外部依赖。

```sh
node scripts/stats.mjs    # 校验并统计
node scripts/build.mjs    # 从 source/ 重新生成 datasets/
```

## 许可证

[MIT](LICENSE)
