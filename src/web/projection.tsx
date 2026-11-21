import {createRoot} from 'react-dom/client';
import {Projection} from './nine-items';
import {Results} from './results';
import './style.css';
const id=new URL(window.location.href).searchParams.get('activity')??'';
createRoot(document.getElementById('root')!).render(<Projection id={id} renderResults={s=><Results s={s}/>}/>);
