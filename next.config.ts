import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // webpack(config) {
  //   const fileLoaderRule = config.module.rules.find(
  //     (rule: any) => rule.test?.test?.(".svg")
  //   );

  //   config.module.rules.push(
  //     {
  //       ...fileLoaderRule,
  //       test: /\.svg$/i,
  //       resourceQuery: /url/,
  //     },
  //     {
  //       test: /\.svg$/i,
  //       issuer: fileLoaderRule?.issuer,
  //       resourceQuery: { not: [...(fileLoaderRule?.resourceQuery?.not || []), /url/] },
  //       use: ["@svgr/webpack"],
  //     }
  //   );

  //   if (fileLoaderRule) fileLoaderRule.exclude = /\.svg$/i;
  //   return config;
  // },

  // turbopack: {
  //   rules: {
  //     "*.svg": {
  //       loaders: ["@svgr/webpack"],
  //       as: "*.js",
  //     },
  //   },
  // },

  // output: "standalone",
};
// FUCKING NEXT WITH ITS AGENT SHIT
// WHY IS THIS NEED TO BE DECLARED
module.exports = {
  experimental: {
    agentUpgrade: false,
  },
  agentRules: false,
}

export default nextConfig;
