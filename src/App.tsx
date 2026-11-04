import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PovertyPenaltySection from './components/PovertyPenaltySection';
import FindingSection from './components/FindingSection';
import StorePremiumChart from './components/StorePremiumChart';
import CityFinderSection from './components/CityFinderSection';
import PersonaSection from './components/PersonaSection';
import Footer from './components/Footer';
import { PAPER, PRICIER_BG } from './theme/tokens';

/**
 * One continuous wash behind the whole home page: newsprint at the top (the
 * hero), easing into the soft pricier tint through the story sections, and
 * back to newsprint before the footer. Sections themselves stay transparent.
 */
const HOME_BACKGROUND = `linear-gradient(180deg, ${PAPER} 0%, ${PAPER} 8%, ${PRICIER_BG} 22%, ${PRICIER_BG} 85%, ${PAPER} 100%)`;

function Home(): React.JSX.Element {
  return (
    <>
      <Navbar />
      <main style={{ background: HOME_BACKGROUND }}>
        <HeroSection />
        <PovertyPenaltySection />
        <FindingSection />
        <StorePremiumChart />
        <CityFinderSection />
        <PersonaSection />
      </main>
      <Footer />
    </>
  );
}

const router = createBrowserRouter(
  [
    { path: '/', element: <Home /> },
    {
      path: '/dashboard',
      // Loaded on demand so the home page doesn't download the dashboard code.
      lazy: async () => ({ Component: (await import('./pages/Dashboard')).default }),
    },
    {
      path: '/methodology',
      // Loaded on demand so the static page doesn't grow the main bundle.
      lazy: async () => ({ Component: (await import('./pages/Methodology')).default }),
    },
  ],
  { basename: import.meta.env.BASE_URL },
);

export default function App(): React.JSX.Element {
  return <RouterProvider router={router} />;
}
