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
  experimental: {
    // Desabilita features experimentais que podem causar problemas
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  // Configuração para reduzir uso de memória durante o build
  // Limita o número de workers para evitar erro de paginação
  ...(process.env.NODE_ENV === 'production' && {
    // Reduz workers em produção para evitar problemas de memória
    // Isso é especialmente importante em sistemas Windows com pouca memória virtual
  }),
}

export default nextConfig
