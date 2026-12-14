import { Link } from 'react-router-dom';
import type { FieldType } from '../schema/types';

const FIELD_TYPES: Array<{ type: FieldType; description: string }> = [
  { type: 'input', description: '单行文本，配合 pattern / min / max 校验' },
  { type: 'textarea', description: '多行文本，自动行高' },
  { type: 'number', description: '数字输入，支持 min / max' },
  { type: 'select', description: '静态选项或异步选项加载器（可搜索）' },
  { type: 'multiSelect', description: '多选下拉' },
  { type: 'radio', description: '单选组' },
  { type: 'checkbox', description: '多选组' },
  { type: 'switch', description: '开关，值为布尔' },
  { type: 'date', description: '日期，格式 YYYY-MM-DD' },
  { type: 'dateRange', description: '日期区间，值为两个日期字符串' },
  { type: 'cascader', description: '级联选择，值为值链路数组' },
  { type: 'upload', description: '文件选择，限制类型与大小，保存文件描述' },
  { type: 'phone', description: '手机号，失焦后规范化展示' },
  { type: 'money', description: '金额按元录入，表单值为整数分' },
];

export function HomePage() {
  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1>SchemaForm</h1>
          <p className="page__subtitle">
            基于 TDesign Form 的 Schema 驱动表单组件，含 FormDrawer / FormModal 容器与离开确认。
          </p>
        </div>
        <nav className="page__nav">
          <Link to="/demo/form">进入演示页 /demo/form</Link>
        </nav>
      </header>

      <section className="panel">
        <h2 className="panel__title">字段类型</h2>
        <table className="table">
          <thead>
            <tr>
              <th>type</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {FIELD_TYPES.map((item) => (
              <tr key={item.type}>
                <td>
                  <code>{item.type}</code>
                </td>
                <td>{item.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2 className="panel__title">本地运行</h2>
        <pre className="panel__json">{'npm install\nnpm run dev\nnpm test'}</pre>
        <p className="page__subtitle">完整说明见仓库 README。</p>
      </section>
    </main>
  );
}
