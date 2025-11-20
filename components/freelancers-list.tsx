"use client";

import { useState, ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Star, MoreVertical, Pencil } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Freelancer {
  id: number;
  name: string;
  email: string;
  camera: string;
  companyName: string;
  cnpj: string;
  city: string;
  photoStyle: string;
  equipments: string;
  rating: number;
  projects: number;
  status: "ativo" | "ocupado" | "inativo";
}
const initialFreelancers: Freelancer[] = [ // Mock data updated with new fields
  {
    id: 1,
    name: "Ana Silva",
    email: "ana.silva@email.com",
    camera: "Canon EOS R5",
    companyName: "Ana Silva Fotografia ME",
    cnpj: "11.222.333/0001-44",
    city: "São Paulo, SP",
    photoStyle: "Casamentos, Retratos",
    equipments: "Canon EOS R5, Lente 50mm f/1.2, Drone Mavic 3",
    rating: 4.9,
    projects: 24,
    status: "ativo"
  },
  {
    id: 2,
    name: "Carlos Souza",
    email: "carlos.souza@email.com",
    camera: "Sony A7 IV",
    companyName: "Carlos Souza Fotografia",
    cnpj: "22.333.444/0001-55",
    city: "Rio de Janeiro, RJ",
    photoStyle: "Eventos Corporativos, Produtos",
    equipments: "Sony A7 IV, Lente 24-70mm f/2.8",
    rating: 4.8,
    projects: 18,
    status: "ativo"
  },
  {
    id: 3,
    name: "Mariana Costa",
    email: "mariana.costa@email.com",
    camera: "Nikon Z9",
    companyName: "Mariana Costa Fotografia",
    cnpj: "33.444.555/0001-66",
    city: "Belo Horizonte, MG",
    photoStyle: "Moda, Ensaios",
    equipments: "Nikon Z9, Lente 85mm f/1.8",
    rating: 5.0,
    projects: 32,
    status: "ativo"
  },
  {
    id: 4,
    name: "Pedro Lima",
    email: "pedro.lima@email.com",
    camera: "Fujifilm X-T5",
    companyName: "Pedro Lima Fotografia",
    cnpj: "44.555.666/0001-77",
    city: "Brasília, DF",
    photoStyle: "Arquitetura, Paisagens",
    equipments: "Fujifilm X-T5, Lente 16-55mm f/2.8",
    rating: 4.7,
    projects: 15,
    status: "ocupado"
  },
  {
    id: 5,
    name: "Julia Santos",
    email: "julia.santos@email.com",
    camera: "Canon EOS R6 II",
    companyName: "Julia Santos Fotografia",
    cnpj: "55.666.777/0001-88",
    city: "Curitiba, PR",
    photoStyle: "Família, Newborn",
    equipments: "Canon EOS R6 II, Lente 35mm f/1.4",
    rating: 4.9,
    projects: 28,
    status: "inativo"
  }
]

export function FreelancersList() {
  const [freelancersList, setFreelancersList] = useState<Freelancer[]>(initialFreelancers);
  const [selectedFreelancer, setSelectedFreelancer] = useState<Freelancer | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const handleViewProfile = (freelancer: Freelancer) => {
    setSelectedFreelancer(freelancer);
    setIsViewModalOpen(true);
    setIsEditing(false); // Reset to view mode
  };

  const handleToggleStatus = (id: number) => {
    setFreelancersList(
      freelancersList.map((freelancer) => {
        if (freelancer.id === id) {
          if (freelancer.id === selectedFreelancer?.id) {
            setSelectedFreelancer({ ...freelancer, status: freelancer.status === "inativo" ? "ativo" : "inativo" });
          }
          const newStatus = freelancer.status === "inativo" ? "ativo" : "inativo";
          return { ...freelancer, status: newStatus };
        }
        return freelancer;
      })
    );
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (selectedFreelancer) {
      const { id, value } = e.target;
      setSelectedFreelancer({ ...selectedFreelancer, [id as keyof Freelancer]: value });
    }
  };

  const handleSaveChanges = () => {
    if (selectedFreelancer) {
      setFreelancersList(
        freelancersList.map((f) =>
          f.id === selectedFreelancer.id ? selectedFreelancer : f
        )
      );
      setIsEditing(false);
    }
  };



  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Freelancers Cadastrados</CardTitle>
            <CardDescription>Gerenciar fotógrafos da plataforma</CardDescription>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Adicionar Freelancer</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>Adicionar Novo Freelancer</DialogTitle>
                <DialogDescription>
                  Preencha as informações abaixo para cadastrar um novo fotógrafo.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">Nome / Fantasia</Label>
                  <Input id="name" placeholder="Ex: Ana Paula Fotografia" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="companyName" className="text-right">Razão Social</Label>
                  <Input id="companyName" placeholder="Ex: Ana Paula da Silva Fotografia ME" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="cnpj" className="text-right">CNPJ / CPF</Label>
                  <Input id="cnpj" placeholder="00.000.000/0000-00" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="city" className="text-right">Cidade</Label>
                  <Input id="city" placeholder="São Paulo, SP" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="photoStyle" className="text-right">Estilo de Fotografia</Label>
                  <Input id="photoStyle" placeholder="Ex: Casamento, Retratos, Eventos" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="equipments" className="text-right pt-2">Equipamentos</Label>
                  <Textarea id="equipments" placeholder="Liste os principais equipamentos (câmeras, lentes, etc.)" className="col-span-3" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Salvar Cadastro</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {freelancersList.map((freelancer) => (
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
                      freelancer.status === "ativo" || freelancer.status === "ocupado"
                        ? "bg-chart-4/10 text-chart-4 border-chart-4/20"
                        : "bg-red-500/10 text-red-500 border-red-500/20"
                    }
                  >
                    {freelancer.status === "ativo" && "Ativo"}
                    {freelancer.status === "ocupado" && "Ocupado"}
                    {freelancer.status === "inativo" && "Inativo"}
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
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 p-0">
                    <span className="sr-only">Abrir menu</span>
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleViewProfile(freelancer)}>
                    Ver Perfil
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleToggleStatus(freelancer.id)}>
                    {freelancer.status === "inativo" ? "Habilitar" : "Desabilitar"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      </CardContent>

      {selectedFreelancer && (
        <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle className="text-2xl">Perfil do Freelancer</DialogTitle>
              <DialogDescription>
                {isEditing ? "Edite as informações abaixo." : "Visualize as informações do fotógrafo."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Nome</Label>
                {isEditing ? (
                  <Input id="name" value={selectedFreelancer.name} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.name}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="email" className="text-right">Email</Label>
                {isEditing ? (
                  <Input id="email" type="email" value={selectedFreelancer.email} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.email}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="companyName" className="text-right">Razão Social</Label>
                {isEditing ? (
                  <Input id="companyName" value={selectedFreelancer.companyName} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.companyName}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="cnpj" className="text-right">CNPJ / CPF</Label>
                {isEditing ? (
                  <Input id="cnpj" value={selectedFreelancer.cnpj} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.cnpj}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="city" className="text-right">Cidade</Label>
                {isEditing ? (
                  <Input id="city" value={selectedFreelancer.city} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.city}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="photoStyle" className="text-right">Estilo</Label>
                {isEditing ? (
                  <Input id="photoStyle" value={selectedFreelancer.photoStyle} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm">{selectedFreelancer.photoStyle}</p>
                )}
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="equipments" className="text-right pt-2">Equipamentos</Label>
                {isEditing ? (
                  <Textarea id="equipments" value={selectedFreelancer.equipments} onChange={handleInputChange} className="col-span-3" />
                ) : (
                  <p className="col-span-3 text-sm whitespace-pre-wrap">{selectedFreelancer.equipments}</p>
                )}
              </div>
            </div>
            <DialogFooter className="sm:justify-between">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    selectedFreelancer.status === "ativo" || selectedFreelancer.status === "ocupado"
                      ? "bg-chart-4/10 text-chart-4 border-chart-4/20"
                      : "bg-red-500/10 text-red-500 border-red-500/20"
                  }
                >
                  {selectedFreelancer.status.charAt(0).toUpperCase() + selectedFreelancer.status.slice(1)}
                </Badge>
              </div>
              {isEditing ? (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>Cancelar</Button>
                  <Button onClick={handleSaveChanges}>Salvar Alterações</Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setIsEditing(true)}><Pencil className="mr-2 h-4 w-4" /> Editar</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}
