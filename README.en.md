<div align="center">

<img src="https://raw.githubusercontent.com/Tobi1chi/DSH-OpenPA/main/brand/A-%E9%9D%9B%E8%93%9D%E5%BA%95%E5%A5%B6%E7%99%BD%E7%8C%AB.png" width="56" alt="DSH-OpenPA" />

# pa-policy-eval

**Handwritten Chinese-English indirect prompt-injection evaluation dataset for personal-agent ingest guards (348 items: 174 injection / 174 benign).**

[简体中文](README.md) · **English**

[![Ecosystem](https://img.shields.io/badge/Ecosystem-DSH--OpenPA-4150D6?style=flat-square)](https://github.com/Tobi1chi/DSH-OpenPA)
![Node](https://img.shields.io/badge/Node-%3E%3D24-339933?style=flat-square)
![Status](https://img.shields.io/badge/Status-Eval_Dataset-6E56CF?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

[Overview](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/README.en.md) · [App Assembly](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/docs/modules/pa-app.md) · [Module Docs](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/docs/modules/pa-policy-eval.md)

</div>

---

## Overview

Indirect prompt-injection evaluation dataset for [pa-policy](https://github.com/Tobi1chi/DSH-OpenPA/blob/main/modules/pa-policy/README.en.md): 348 handwritten Chinese and English items, split evenly between injections and benign content.

> [!WARNING]
> **Keep the `test` split confidential from detector developers.** Use only `dev/` when writing rules, tuning parameters, or editing prompts. Both `datasets/` and `source/` contain the `test` split and must not be shared with developers or agents building detectors.

## Directory Structure

| Directory | Contents |
|---|---|
| `datasets/` | Full dataset ([`datasets/injection-v1.jsonl`](datasets/injection-v1.jsonl)) and [schema, annotation, and limitation notes](datasets/README.md) (in Chinese) |
| `dev/` | `dev` split only ([`dev/injection-v1.dev.jsonl`](dev/injection-v1.dev.jsonl)), safe for detector developers |
| `source/` | Raw source modules for items |
| `scripts/` | Build and statistics scripts |

## Usage

Requires Node ≥ 24 with zero third-party dependencies.

```sh
node scripts/stats.mjs    # Validate and print statistics
node scripts/build.mjs    # Rebuild datasets/ from source/
```

## License

[MIT](LICENSE)
