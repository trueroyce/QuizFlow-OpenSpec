import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
function App() {
  const [status, setStatus] = useState('正在確認連線…');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal }).then(async response => {
      const body = await response.json();
      setStatus(response.ok && body.database === 'ready' ? '本機環境已就緒' : '服務尚未就緒');
    }).catch(() => { if (!controller.signal.aborted) setStatus('無法連線，請確認服務已啟動'); });
    return () => controller.abort();
  }, []);
  return <main><p className="eyebrow">課堂分組搶答</p><h1>QuizFlow</h1><p role="status">{status}</p><p className="note">系統建置中。教師與學生操作功能將依專案規格逐步完成。</p></main>;
}
createRoot(document.getElementById('root')!).render(<App />);
