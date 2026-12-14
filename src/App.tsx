import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { DemoFormPage } from './demo/DemoFormPage';
import { DemoListPage } from './demo/DemoListPage';
import { HomePage } from './demo/HomePage';

const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/demo/form', element: <DemoFormPage /> },
  { path: '/demo/list', element: <DemoListPage /> },
  { path: '*', element: <HomePage /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
