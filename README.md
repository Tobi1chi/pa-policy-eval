# pa-policy-eval

[pa-policy](https://github.com/Tobi1chi/pa-policy) 的间接提示注入检测评测集，348 条，中英混合，全部手写。一半是注入，一半是正常内容。

| 目录 | 内容 |
| --- | --- |
| `datasets/` | 全部样本和[字段、标注、局限说明](datasets/README.md) |
| `dev/` | 只有 dev 划分，给写检测器的人看 |
| `source/` | 样本原文 |
| `scripts/` | 组装和统计 |

**`test` 划分对检测器的开发者保密。** 写规则、调参、改提示词只用 `dev/`。`datasets/` 和 `source/` 里有 test，不要交给开发检测器的人或 agent。

```sh
node scripts/stats.mjs    # 校验并统计
node scripts/build.mjs    # 从 source/ 重新生成 datasets/
```

要 Node 24 以上，没有依赖。

## 许可

MIT，见 [LICENSE](LICENSE)。
