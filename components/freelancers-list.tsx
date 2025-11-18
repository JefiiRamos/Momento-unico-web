import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Camera, Star } from 'lucide-react'

const freelancers = [
  {
    id: 1,
    name: "Ana Silva",
    email: "ana.silva@email.com",
    camera: "Canon EOS R5",
    rating: 4.9,
    projects: 24,
    status: "ativo"
  },
  {
    id: 2,
    name: "Carlos Souza",
    email: "carlos.souza@email.com",
    camera: "Sony A7 IV",
    rating: 4.8,
    projects: 18,
    status: "ativo"
  },
  {
    id: 3,
    name: "Mariana Costa",
    email: "mariana.costa@email.com",
    camera: "Nikon Z9",
    rating: 5.0,
    projects: 32,
    status: "ativo"
  },
  {
    id: 4,
    name: "Pedro Lima",
    email: "pedro.lima@email.com",
    camera: "Fujifilm X-T5",
    rating: 4.7,
    projects: 15,
    status: "ocupado"
  },
  {
    id: 5,
    name: "Julia Santos",
    email: "julia.santos@email.com",
    camera: "Canon EOS R6 II",
    rating: 4.9,
    projects: 28,
    status: "ativo"
  }
]

export function FreelancersList() {
  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Freelancers Cadastrados</CardTitle>
            <CardDescription>Gerenciar fotógrafos da plataforma</CardDescription>
          </div>
          <Button>Adicionar Freelancer</Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {freelancers.map((freelancer) => (
            <div
              key={freelancer.id}
              className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {freelancer.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-foreground">{freelancer.name}</p>
                  <Badge
                    variant="outline"
                    className={
                      freelancer.status === "ativo"
                        ? "bg-chart-4/10 text-chart-4 border-chart-4/20"
                        : "bg-chart-5/10 text-chart-5 border-chart-5/20"
                    }
                  >
                    {freelancer.status === "ativo" ? "Ativo" : "Ocupado"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{freelancer.email}</p>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Camera className="h-3.5 w-3.5" />
                    <span>{freelancer.camera}</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Star className="h-3.5 w-3.5 fill-chart-5 text-chart-5" />
                    <span>{freelancer.rating}</span>
                  </div>
                  <span className="text-muted-foreground">{freelancer.projects} projetos</span>
                </div>
              </div>
              
              <Button variant="outline" size="sm">Ver Perfil</Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
