/** @type {import('next').NextConfig} */
const isStaticExport = process.env.NEXT_OUTPUT_MODE === "export"

const nextConfig = {
  ...(isStaticExport ? { output: "export" } : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
   allowedDevOrigins: ['127.0.0.1'],
}

export default nextConfig
