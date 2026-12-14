import { Link } from 'react-router-dom';

export function DemoListPage() {
  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1>会员列表</h1>
          <p className="page__subtitle">用于验证「有未保存修改时跳转路由弹出确认框」。</p>
        </div>
        <nav className="page__nav">
          <Link to="/demo/form">返回登记页</Link>
          <Link to="/">返回首页</Link>
        </nav>
      </header>
      <section className="panel">
        <p data-testid="list-page-text">演示页面：此处仅说明路由已切换成功。</p>
      </section>
    </main>
  );
}
