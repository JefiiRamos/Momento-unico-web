import { Button } from "@/components/ui/button"
import { ArrowRight, Camera } from 'lucide-react'
import Link from "next/link"



export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <Camera className="w-4 h-4" />
            A plataforma completa para fotografia profissional
          </div>

          {/* Heading */}
          <h1 className="text-5xl md:text-7xl font-bold leading-tight text-balance">
            Conecte-se com os{" "}
            <span className="text-primary ">melhores fotógrafos</span> do Brasil
          </h1>

          {/* Description */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto text-pretty">
            Gerencie demandas fotográficas, encontre freelancers qualificados e acompanhe projetos em tempo real. Tudo em uma única plataforma.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/dashboard">
              <Button size="lg" className="font-semibold text-base group">
                Começar Agora
                <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="font-semibold text-base">
              Ver Como Funciona
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 pt-12 max-w-3xl mx-auto">
            <div className="space-y-1">
              <div className="text-3xl md:text-4xl font-bold text-primary">500+</div>
              <div className="text-sm text-muted-foreground">Fotógrafos Ativos</div>
            </div>
            <div className="space-y-1">
              <div className="text-3xl md:text-4xl font-bold text-primary">2.5k+</div>
              <div className="text-sm text-muted-foreground">Projetos Concluídos</div>
            </div>
            <div className="space-y-1">
              <div className="text-3xl md:text-4xl font-bold text-primary">98%</div>
              <div className="text-sm text-muted-foreground">Satisfação</div>
            </div>
          </div>
        </div>
      </div>

      {/* Decorative camera icon */}
      <div className="absolute bottom-10 right-10 opacity-5">
        <Camera className="w-96 h-96" />
      </div>
    </section>
  )
}
