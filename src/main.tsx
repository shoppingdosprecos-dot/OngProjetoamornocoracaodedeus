import {createRoot} from 'react-dom/client';
import App from './App';
import {FirestoreErrorBoundary} from './components/FirestoreErrorBoundary';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <FirestoreErrorBoundary>
    <App />
  </FirestoreErrorBoundary>
);
