import { Card } from "@/components/ui/card"

const steps = [
  {
    number: "01",
    title: "Crie sua Demanda",
    description: "Descreva o tipo de fotografia necessária, local, data e orçamento esperado."
  },
  {
    number: "02",
    title: "Receba Propostas",
    description: "Fotógrafos qualificados enviam propostas com portfólio e valores."
  },
  {
    number: "03",
    title: "Escolha o Profissional",
    description: "Compare perfis, avaliações e portfólios para escolher o melhor match."
  },
  {
    number: "04",
    title: "Acompanhe o Projeto",
    description: "Gerencie entregas, aprove trabalhos e processe pagamentos pela plataforma."
  }
]

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl md:text-5xl font-bold text-balance">
            Como <span className="text-primary">funciona</span>
          </h2>
          <p className="text-lg text-muted-foreground text-pretty">
            Um processo simples e transparente do início ao fim
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <Card key={step.number} className="p-6 relative">
              <div className="space-y-4">
                <div className="text-6xl font-bold text-primary/20">
                  {step.number}
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-xl">{step.title}</h3>
                  <p className="text-sm text-muted-foreground text-pretty">
                    {step.description}
                  </p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-3 w-6 h-0.5 bg-primary/20" />
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
