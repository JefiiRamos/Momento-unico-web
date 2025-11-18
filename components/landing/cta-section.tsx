import { Button } from "@/components/ui/button"
import { ArrowRight } from 'lucide-react'
import Link from "next/link"

export function CTASection() {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-accent p-12 md:p-16">
          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            <h2 className="text-3xl md:text-5xl font-bold text-primary-foreground text-balance">
              Pronto para começar seu próximo projeto?
            </h2>
            <p className="text-lg text-primary-foreground/90 text-pretty">
              Junte-se a centenas de empresas que já transformaram sua gestão de fotografia com a Momento Único
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/dashboard">
                <Button size="lg" variant="secondary" className="font-semibold text-base group">
                  Criar Conta Grátis
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="font-semibold text-base bg-transparent text-primary-foreground border-primary-foreground/20 hover:bg-primary-foreground/10">
                Falar com Vendas
              </Button>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-foreground/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary-foreground/5 rounded-full blur-3xl" />
        </div>
      </div>
    </section>
  )
}
