import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/header";
import { Hero } from "@/components/sections/hero";
import { Services } from "@/components/sections/services";
import { Process } from "@/components/sections/process";
import { Work } from "@/components/sections/work";
import { About } from "@/components/sections/about";
import { Skills } from "@/components/sections/skills";
import { Faq } from "@/components/sections/faq";
import { Order } from "@/components/sections/order";
import { Footer } from "@/components/footer";
import { FloatingContact } from "@/components/floating-contact";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services />
        <Process />
        <Work />
        <About />
        <Skills />
        <Faq />
        <Order />
      </main>
      <Footer />
      <FloatingContact />
    </>
  );
}
