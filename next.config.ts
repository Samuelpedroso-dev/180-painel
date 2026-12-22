import type { NextConfig } from "next";
// No GitHub Pages o site fica em /nome-do-repositorio, por isso o prefixo vem do ambiente
const config: NextConfig = { output: "export", basePath: process.env.BASE_PATH || "", images: { unoptimized: true }, devIndicators: false };
export default config;
