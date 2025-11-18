import { Card } from "@/components/ui/card"
import { Star } from 'lucide-react'

const testimonials = [
  {
    name: "Maria Santos",
    role: "Gerente de Marketing",
    company: "TechStart",
    content: "A PhotoHub transformou como gerenciamos fotografia para nossas campanhas. Encontramos profissionais incríveis em questão de horas.",
    rating: 5,
    avatar: "/professional-woman-diverse.png"
  },
  {
    name: "Carlos Oliveira",
    role: "Diretor Criativo",
    company: "Studio Alpha",
    content: "Plataforma excelente! O dashboard facilita muito o acompanhamento de múltiplos projetos simultâneos.",
    rating: 5,
    avatar: "/creative-director.png"
  },
  {
    name: "Ana Paula",
    role: "Event Manager",
    company: "Eventos Premium",
    content: "Sistema de pagamentos seguro e transparente. Conseguimos organizar toda nossa demanda de fotógrafos em um só lugar.",
    rating: 5,
    avatar: "/event-manager.jpg"
  }
]

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl md:text-5xl font-bold text-balance">
            O que nossos <span className="text-primary">clientes dizem</span>
          </h2>
          <p className="text-lg text-muted-foreground text-pretty">
            Empresas e profissionais confiam na Momento Único
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial) => (
            <Card key={testimonial.name} className="p-6 space-y-4">
              <div className="flex gap-1">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-primary text-primary" />
                ))}
              </div>
              
              <p className="text-sm text-muted-foreground text-pretty">
                {testimonial.content}
              </p>

              <div className="flex items-center gap-3 pt-4 border-t">
                <img
                  src={testimonial.avatar || "/placeholder.svg"}
                  alt={testimonial.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <div className="font-semibold">{testimonial.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {testimonial.role} • {testimonial.company}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
