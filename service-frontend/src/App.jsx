import { BrowserRouter } from 'react-router-dom';
import { AppShell } from './AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
