import { useEffect, useState } from 'react';
import HeroScene from './components/scene/HeroScene.jsx';
import WorkPanel from './components/panels/WorkPanel.jsx';
import AboutPanel from './components/panels/AboutPanel.jsx';
import ContactPanel from './components/panels/ContactPanel.jsx';
import MenuPanel from './components/panels/MenuPanel.jsx';
import { warmTeaLater } from './components/tea/loadTea.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { resumeMusicLater } from './hooks/useMusic.js';
import { useTeaPanel } from './hooks/useTeaPanel.js';

export default function App() {
  const route = useHashRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const teaOpen = route === '/build';
  const { TeaPanel, missed: teaMissed } = useTeaPanel(teaOpen);

  // The radio on the rooftop plays one track, which lives outside the scene,
  // so the music never stops on a route change.
  useEffect(() => resumeMusicLater(), []);
  useEffect(() => warmTeaLater(), []);

  return (
    <>
      <MenuPanel route={route} open={menuOpen} onOpenChange={setMenuOpen} />

      <main id="main">
        <HeroScene route={route} teaMissed={teaMissed} />
      </main>

      {/* Always in the HTML, so every word of About, Work and Contact is
          prerendered and indexable; closed dialogs stay hidden. */}
      <WorkPanel open={route === '/work'} />
      <AboutPanel open={route === '/about'} />
      <ContactPanel open={route === '/contact'} />

      {TeaPanel ? <TeaPanel open={teaOpen} /> : null}
    </>
  );
}
