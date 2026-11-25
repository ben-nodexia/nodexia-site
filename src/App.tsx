import { CurrencyProvider } from './context/CurrencyContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Services from './components/Services';
import Process from './components/Process';
import Pricing from './components/Pricing';
import Projects from './components/Projects';
import WhyUs from './components/WhyUs';
import FAQ from './components/FAQ';
import Newsletter from './components/Newsletter';
import Contact from './components/Contact';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';

export default function App() {
  return (
    <CurrencyProvider>
      <div className="min-h-screen bg-mist text-ink overflow-x-hidden">
        <Navbar />
        <Hero />
        <Services />
        <Process />
        <Pricing />
        <Projects />
        <WhyUs />
        <FAQ />
        <Newsletter />
        <Contact />
        <Footer />
        <FloatingWhatsApp />
      </div>
    </CurrencyProvider>
  );
}
