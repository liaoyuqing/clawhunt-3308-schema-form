import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'tdesign-react';
import { FormDrawer, FormModal, SchemaForm, UnsavedChangesGuard } from '../components';
import type { SchemaFormHandle } from '../components';
import type { FormSchema, FormValues } from '../schema/types';
import { demoInitialValues, demoSchema } from './demoSchema';
import { submitMemberRegistration } from './mockApi';

const quickSchema: FormSchema = {
  columns: 1,
  fields: [
    { name: 'title', label: '跟进主题', type: 'input', required: true },
    { name: 'due', label: '跟进日期', type: 'date' },
    { name: 'amount', label: '预计金额', type: 'money' },
  ],
};

export function DemoFormPage() {
  const formRef = useRef<SchemaFormHandle>(null);
  const [dirty, setDirty] = useState(false);
  const [submitted, setSubmitted] = useState<string>();
  const [status, setStatus] = useState('尚未提交');
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [containerResult, setContainerResult] = useState<string>();

  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1>会员入驻登记</h1>
          <p className="page__subtitle">
            由 schema 描述渲染：14 种字段类型、1/2/3 列布局、分区标题、visibleWhen / disabledWhen
            联动、同步与异步校验、422 字段错误映射、提交防重、未保存离开提示。
          </p>
        </div>
        <nav className="page__nav">
          <Link to="/demo/list">会员列表（验证离开提示）</Link>
          <Link to="/">返回首页</Link>
        </nav>
      </header>

      <section className="panel">
        <div className="panel__row">
          <span className="panel__label">未保存状态</span>
          <strong data-testid="dirty-state">{dirty ? '有未保存修改' : '无未保存修改'}</strong>
          <span className="panel__label">提交结果</span>
          <strong data-testid="submit-status">{status}</strong>
        </div>
        <div className="panel__row">
          <Button variant="outline" onClick={() => formRef.current?.reset()}>
            重置表单
          </Button>
          <Button variant="outline" onClick={() => setModalVisible(true)}>
            打开 FormModal
          </Button>
          <Button variant="outline" onClick={() => setDrawerVisible(true)}>
            打开 FormDrawer
          </Button>
          {containerResult ? (
            <code className="panel__code" data-testid="container-result">
              {containerResult}
            </code>
          ) : null}
        </div>
        <ul className="panel__hints">
          <li>切换「会员类型」为个人会员：企业名称与信用代码立即隐藏，提交数据中不会出现。</li>
          <li>手机号填 13800138000：提交后接口返回 422，错误显示在手机号字段下。</li>
          <li>企业名称包含「演示冲突」：接口返回 422，错误显示在企业名称字段下。</li>
          <li>把年度会费填成 1234.56：提交数据里的 annualFee 为整数分 123456。</li>
          <li>修改任意字段后点击右上角「会员列表」，会弹出离开确认框。</li>
        </ul>
      </section>

      <SchemaForm
        ref={formRef}
        schema={demoSchema}
        initialValues={demoInitialValues}
        onDirtyChange={setDirty}
        submitText="提交登记"
        onSubmit={async (values: FormValues) => {
          const receipt = await submitMemberRegistration(values);
          setSubmitted(JSON.stringify(values, null, 2));
          setStatus('提交成功，受理编号 ' + receipt.memberNo);
        }}
      />

      {submitted ? (
        <section className="panel">
          <h2 className="panel__title">最近一次提交数据（不含被隐藏字段）</h2>
          <pre className="panel__json" data-testid="submitted-json">
            {submitted}
          </pre>
        </section>
      ) : null}

      <UnsavedChangesGuard when={dirty} />

      <FormModal
        visible={modalVisible}
        title="新建跟进记录"
        schema={quickSchema}
        submitText="保存"
        onClose={() => setModalVisible(false)}
        onSubmit={(values) => {
          setContainerResult('FormModal 提交：' + JSON.stringify(values));
          setModalVisible(false);
        }}
      />
      <FormDrawer
        visible={drawerVisible}
        title="新建跟进记录"
        schema={quickSchema}
        submitText="保存"
        onClose={() => setDrawerVisible(false)}
        onSubmit={(values) => {
          setContainerResult('FormDrawer 提交：' + JSON.stringify(values));
          setDrawerVisible(false);
        }}
      />
    </main>
  );
}
