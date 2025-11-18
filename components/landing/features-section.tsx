import { Card } from "@/components/ui/card"
import { Camera, Users, BarChart3, CreditCard, MapPin, Star } from 'lucide-react'

const features = [
  {
    icon: Camera,
    title: "Portfólio Profissional",
    description: "Fotógrafos apresentam seus trabalhos com galerias de alta qualidade e equipamentos disponíveis."
  },
  {
    icon: Users,
    title: "Matching Inteligente",
    description: "Conecte-se automaticamente com fotógrafos que atendem suas necessidades específicas."
  },
  {
    icon: BarChart3,
    title: "Dashboard Completo",
    description: "Acompanhe métricas, status de demandas e performance em tempo real."
  },
  {
    icon: CreditCard,
    title: "Pagamentos Seguros",
    description: "Sistema integrado de pagamentos com rastreamento e comprovantes automáticos."
  },
  {
    icon: MapPin,
    title: "Cobertura Nacional",
    description: "Encontre fotógrafos em todas as regiões do Brasil para seus projetos."
  },
  {
    icon: Star,
    title: "Avaliações Verificadas",
    description: "Sistema de reviews transparente para garantir qualidade e confiança."
  }
]

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl md:text-5xl font-bold text-balance">
            Tudo que você precisa em{" "}
            <span className="text-primary">uma plataforma</span>
          </h2>
          <p className="text-lg text-muted-foreground text-pretty">
            Recursos profissionais para gerenciar demandas fotográficas do início ao fim
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <Card key={feature.title} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground text-pretty">
                    {feature.description}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
