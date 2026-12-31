import "@fontsource-variable/bricolage-grotesque/index.css";
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://kerala-startup-map.vercel.app"),
  title: {default: "Kerala Startup Map", template: "%s · Kerala Startup Map"},
  description: "Explore Kerala’s startups and tech companies by district, sector and office location.",
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
