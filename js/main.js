import { app } from './app.js';
import { $, toast } from './ui/dom.js';
import { bindGym, initGym } from './ui/gym.js';
import { bindRing, openRing } from './ui/ring.js';
import { bindStart, openForm, openStart, resumeCareer } from './ui/start.js';

app.onSaveFail = () => toast('This browser won’t save the game. Progress is lost when you close it.', 6000);
app.applyPrefs();
bindStart();
bindGym();
bindRing();
initGym({ fight: openRing, start: openStart, fresh: openForm });
if (!app.career) openStart();
else resumeCareer();
document.body.dataset.ready = $('ring').hidden ? 'gym' : 'ring';
