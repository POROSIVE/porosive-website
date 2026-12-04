import type { Metadata } from "next";
import AboutPage from "./about";

export const metadata: Metadata = {
  title: "About",
  description: "POROSIVE — an independent software studio building open source tools, platforms, and games.",
};

export default function About() {
  return <AboutPage />;
}
