import { lazy, Suspense, useEffect, useState } from 'react';
import HeroScene from './components/scene/HeroScene.jsx';
import WorkPanel from './components/panels/WorkPanel.jsx';
import AboutPanel from './components/panels/AboutPanel.jsx';
import ContactPanel from './components/panels/ContactPanel.jsx';
import MenuPanel from './components/panels/MenuPanel.jsx';
import MusicPlayer from './components/MusicPlayer.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import { resumeMusicLater } from './hooks/useMusic.js';

// The Build Your Design studio only renders on /build, so keep it out of the
// initial bundle and load it on demand.
const BuildYourDesign = lazy(() => import('./components/BuildYourDesign.jsx'));

export default function App() {
  const route = useHashRoute();
  const isBuild = route === '/build';
  const [menuOpen, setMenuOpen] = useState(false);

  // Swapping between the scene and the build page starts the new view at the
  // top. Opening a panel is not a page swap, so it never scrolls anything.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [isBuild]);

  // The radio on the rooftop and the player on /build share one track, which
  // lives outside both, so the music never stops on a route change.
  useEffect(() => resumeMusicLater(), []);

  return (
    <>
      <MenuPanel route={route} open={menuOpen} onOpenChange={setMenuOpen} />

      <main id="main">
        {isBuild ? (
          <Suspense fallback={<div className="min-h-[100dvh]" />}>
            <BuildYourDesign />
          </Suspense>
        ) : (
          <HeroScene route={route} />
        )}
      </main>

      {/* Always in the HTML on the scene, so every word of About, Work and
          Contact is prerendered and indexable; closed dialogs stay hidden. */}
      {isBuild ? null : (
        <>
          <WorkPanel open={route === '/work'} />
          <AboutPanel open={route === '/about'} />
          <ContactPanel open={route === '/contact'} />
        </>
      )}

      {/* On the rooftop the radio is the music control. */}
      {isBuild ? <MusicPlayer /> : null}
    </>
  );
}
