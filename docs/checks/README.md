# 自测日志

本目录保存订单验收标准（AC）对应的可复跑命令与真实输出。所有日志都是在仓库根目录执行、由同一条命令生成的原始输出，仅做了两处处理：

1. 把本机仓库绝对路径替换为 `<repo>`；
2. 去掉终端颜色控制字符。

| 日志 | 覆盖内容 | 复跑命令 |
| --- | --- | --- |
| `ac01-money.log` | AC1：money 输入 1234.56 元，表单值 123456 分 | `npx vitest run tests/ac01-money.test.tsx` |
| `ac02-visible-when.log` | AC2：visibleWhen=false 的字段不进入提交数据 | `npx vitest run tests/ac02-visible-when.test.tsx` |
| `ac03-422-mapping.log` | AC3：422 字段错误显示到对应字段下方 | `npx vitest run tests/ac03-422-mapping.test.tsx` |
| `ac04-submit-dedupe.log` | AC4：连点提交 3 次只触发 1 次 onSubmit | `npx vitest run tests/ac04-submit-dedupe.test.tsx` |
| `ac05-leave-guard.log` | AC5：有未保存修改时跳转路由弹出确认框 | `npx vitest run tests/ac05-leave-guard.test.tsx` |
| `full-test.log` | 全部 11 个测试文件、51 条测试 | `npm test` |
| `typecheck.log` | TypeScript 严格模式类型检查 | `npx tsc -p tsconfig.json --noEmit` |
| `build.log` | 生产构建 | `npm run build` |

## 复跑方式

```bash
npm install
npm test
```

单条 AC 可执行上表中的命令。日志末尾会给出 `Test Files` 与 `Tests` 汇总；全部通过时进程退出码为 0。

## 说明

- 测试运行在 jsdom 中，不依赖真实浏览器与网络。
- 演示接口的延迟由定时器模拟，测试用 fake timer 或等待断言，不依赖真实等待。
- 若在 CI 中运行，建议 Node 18 及以上，并保证 `npm install` 完整安装 devDependencies。
