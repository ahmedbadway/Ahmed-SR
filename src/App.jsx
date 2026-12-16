import { lazy, Suspense, useEffect, useState } from 'react';
import HeroScene from './components/scene/HeroScene.jsx';
import WorkPanel from './components/panels/WorkPanel.jsx';
import AboutPanel from './components/panels/AboutPanel.jsx';
import ContactPanel from './components/panels/ContactPanel.jsx';
import MenuPanel from './components/panels/MenuPanel.jsx';
import { loadTeaPanel, warmTeaLater } from './components/tea/loadTea.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { resumeMusicLater } from './hooks/useMusic.js';

// The tea page (Build) only renders once the tea is tapped, so it stays out
// of the first bundle and loads on demand.
const TeaPanel = lazy(loadTeaPanel);

export default function App() {
  const route = useHashRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  // Once opened, the tea page stays mounted, so it can play its way out and
  // keeps the visitor's tea for the next time.
  const teaOpen = route === '/build';
  const [teaUsed, setTeaUsed] = useState(teaOpen);
  if (teaOpen && !teaUsed) setTeaUsed(true);

  // The radio on the rooftop plays one track, which lives outside the scene,
  // so the music never stops on a route change.
  useEffect(() => resumeMusicLater(), []);
  useEffect(() => warmTeaLater(), []);

  return (
    <>
      <MenuPanel route={route} open={menuOpen} onOpenChange={setMenuOpen} />

      <main id="main">
        <HeroScene route={route} />
      </main>

      {/* Always in the HTML, so every word of About, Work and Contact is
          prerendered and indexable; closed dialogs stay hidden. */}
      <WorkPanel open={route === '/work'} />
      <AboutPanel open={route === '/about'} />
      <ContactPanel open={route === '/contact'} />

      {teaUsed ? (
        <Suspense fallback={null}>
          <TeaPanel open={teaOpen} />
        </Suspense>
      ) : null}
    </>
  );
}
