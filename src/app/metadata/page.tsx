import type { Metadata } from "next";
import { MetadataGeneratorWorkspace } from "@/components/MetadataGeneratorWorkspace";

export const metadata: Metadata = {
  title: "Free AI Metadata Generator for Adobe Stock & Microstock — CompX Orbit",
  description:
    "Generate commercial SEO titles, descriptions, keywords, and AI prompts for Adobe Stock, Shutterstock, Freepik, Vecteezy, Canva, and 18+ microstock platforms with batch CSV and ZIP export.",
};

export default function MetadataPage() {
  return <MetadataGeneratorWorkspace />;
}
