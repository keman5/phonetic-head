import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/embed.css';
import '../styles/style.css';
import '../styles/teaching.css';
import '../styles/learning.css';
import '../styles/curriculum.css';
import '../styles/lab-theme.css';
import '../styles/voice-practice.css';
import '../styles/navigation.css';
import Shell from '../shared/Shell.jsx';
import Lab from '../pages/Lab.jsx';

createRoot(document.getElementById('root')).render(
  <Shell variant="engine" subtitle="教师实验室">
    <Lab />
  </Shell>,
);
