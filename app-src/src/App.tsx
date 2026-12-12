import { useEffect } from 'react';
import { useRoute } from './lib/router';
import { onStoreError } from './lib/store';
import { Layout } from './components/Layout';
import { ConfirmHost, ToastHost, toast } from './components/ui';
import { Today } from './pages/Today';
import { Train, TemplateEditor } from './pages/Train';
import { WorkoutPage } from './pages/Workout';
import { Journal, WorkoutDetail } from './pages/Journal';
import { Progress, ExerciseDetail } from './pages/Progress';
import { Photos, PhotoViewer, Compare } from './pages/Photos';
import { Settings } from './pages/Settings';

function useTheme() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.classList.toggle('dark', mq.matches);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mq.matches ? '#000000' : '#f2f2f4');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
}

export default function App() {
  const route = useRoute();
  useTheme();
  useEffect(() => { onStoreError(m => toast(m, 'error')); }, []);

  const [section = '', id = ''] = route.path;
  let page;
  switch (section) {
    case 'train': page = <Train />; break;
    case 'template': page = <TemplateEditor key={id} id={id} />; break;
    case 'workout': page = <WorkoutPage />; break;
    case 'journal': page = id ? <WorkoutDetail key={id} id={id} route={route} /> : <Journal />; break;
    case 'progress': page = <Progress route={route} />; break;
    case 'exercise': page = <ExerciseDetail key={id} id={id} />; break;
    case 'photos': page = <Photos route={route} />; break;
    case 'photo': page = <PhotoViewer key={id} id={id} />; break;
    case 'compare': page = <Compare />; break;
    case 'settings': page = <Settings />; break;
    default: page = <Today />;
  }

  return (
    <>
      {section === 'workout' || section === 'photo' ? page : <Layout section={section}>{page}</Layout>}
      <ToastHost />
      <ConfirmHost />
    </>
  );
}
