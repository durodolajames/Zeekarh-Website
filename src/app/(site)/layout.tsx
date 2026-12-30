import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { LoadingScreen } from "@/components/layout/LoadingScreen";

/**
 * Public marketing site: home, about, services, blog, contact, legal.
 * Everything here is static; nothing in this layout may read cookies or the
 * database, or every public page opts into dynamic rendering.
 */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <LoadingScreen />
      {/* Pre-paint: hide the splash on repeat visits in the same session
          before the client component decides to unmount it. Inline on purpose —
          a deferred script would flash the page underneath first. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            'try{if(sessionStorage.getItem("zk-loader-done")==="1"){var p=document.getElementById("preloader");if(p)p.style.display="none"}}catch(e){}',
        }}
      />
      {/* No JS → nothing would ever animate content in or lift the overlay. */}
      <noscript>
        <style>{`#preloader{display:none}.fade-up{opacity:1;transform:none}.scroll-fill-overlay{clip-path:none}`}</style>
      </noscript>
      <Nav />
      <main>{children}</main>
      <Footer />
    </>
  );
}
