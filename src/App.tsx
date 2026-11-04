import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PovertyPenaltySection from './components/PovertyPenaltySection';
import FindingSection from './components/FindingSection';
import StorePremiumChart from './components/StorePremiumChart';
import CityFinderSection from './components/CityFinderSection';
import PersonaSection from './components/PersonaSection';
import Footer from './components/Footer';
import { PAPER } from './theme/tokens';

function Home(): React.JSX.Element {
  return (
    <>
      <Navbar />
      {/* Same newsprint background as the dashboard, behind every home section. */}
      <main style={{ backgroundColor: PAPER }}>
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
