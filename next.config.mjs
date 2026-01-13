/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Configurações para reduzir uso de memória no build
  compress: true,
  // Reduz o número de páginas geradas em paralelo
  experimental: {
    // Desabilita features experimentais que podem causar problemas
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
}

export default nextConfig
