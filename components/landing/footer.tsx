import { Camera } from 'lucide-react'
import Link from "next/link"

export function Footer() {
  return (
    <footer className="border-t py-12 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <Camera className="w-6 h-6 text-primary" />
              <span className="font-bold text-xl">Momento Único	</span>
            </Link>
            <p className="text-sm text-muted-foreground text-pretty">
              Conectando empresas aos melhores fotógrafos freelancers do Brasil.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold">Sobre </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="#features" className="hover:text-primary transition-colors">Recursos</Link></li>
              <li><Link href="#how-it-works" className="hover:text-primary transition-colors">Como Funciona</Link></li>
              <li><Link href="#testimonials-section" className="hover:text-primary transition-colors">Depoiomentos</Link></li>
            </ul>
          </div>

          {/* <div className="space-y-3">
            <h4 className="font-semibold">Empresa</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="#" className="hover:text-primary transition-colors">Sobre</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Blog</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Carreiras</Link></li>
            </ul>
          </div> */}

          {/* <div className="space-y-3">
            <h4 className="font-semibold">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="#" className="hover:text-primary transition-colors">Privacidade</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Termos</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Contato</Link></li>
            </ul>
          </div> */}
        </div>

        <div className="pt-8 border-t text-center text-sm text-muted-foreground">
          <p>© 2025 PhotoHub. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  )
}
