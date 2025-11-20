"use client";

import { useState, useMemo, ChangeEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebarfreela from "../sidebarfreela/page";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Pencil } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import Sidebar from "../sidebar/page";

interface Job {
  id: string;
  title: string;
  client: string;
  date: string;
  status: string;
  details: string;
  urgency: "Alta" | "Média" | "Baixa";
  difficulty: "Fácil" | "Média" | "Difícil";
  freelancerResponsible: string; // Keep this
  technicalDescription: string; // Keep this
  observation: string;
}

export default function WorksFreelaPage() {
  // Mock data for demonstration
  const [selectedUrgency, setSelectedUrgency] = useState<string>("Todas");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("Todas");
  const [deadlineSort, setDeadlineSort] = useState<string>("newest");

  const initialJobs: Job[] = [
    {
      id: "job-001",
      title: "Ensaio Fotográfico Corporativo",
      client: "Tech Solutions Ltda.",
      date: "15/07/2024",
      status: "Concluído",
      details: "Sessão de fotos para o novo site e material de marketing da Tech Solutions. Inclui retratos da equipe e fotos do escritório.",
      urgency: "Média",
      difficulty: "Média",
      freelancerResponsible: "Ana Silva", 
      technicalDescription: "Utilizar lente 50mm para retratos e 24-70mm para fotos de ambiente. Iluminação principal com softbox.",
      observation: "Cliente solicitou fotos extras da área de convivência.",
    },
    {
      id: "job-002",
      title: "Cobertura de Evento - Lançamento de Produto",
      client: "Inovação Digital S.A.",
      date: "10/07/2024",
      status: "Concluído", 
      details: "Cobertura fotográfica completa do evento de lançamento do novo software da empresa, incluindo fotos do público, palestrantes e networking.",
      urgency: "Alta",
      difficulty: "Difícil",
      freelancerResponsible: "Carlos Souza", 
      technicalDescription: "Duas câmeras com lentes diferentes para garantir cobertura. Usar flash externo para preenchimento.",
      observation: "A iluminação do palco principal estava baixa, foi necessário usar ISO mais alto.",
    },
    {
      id: "job-003",
      title: "Fotografia de Imóveis - Apartamento Luxo",
      client: "Imobiliária Prime",
      date: "05/07/2024",
      status: "Pagamento Pendente", 
      details: "Fotografia de interiores e exteriores de um apartamento de alto padrão para catálogo de vendas. Foco em iluminação e ângulos amplos.",
      urgency: "Baixa",
      difficulty: "Fácil",
      freelancerResponsible: "Mariana Costa", 
      technicalDescription: "Lente grande angular (16-35mm) é essencial. Utilizar tripé para longas exposições se necessário.",
      observation: "O tempo estava nublado, foi preciso ajustar o balanço de branco na pós-produção.",
    },
    {
      id: "job-004",
      title: "Fotos para E-commerce de Moda",
      client: "VesteBem",
      date: "28/07/2024",
      status: "Em Andamento", 
      details: "Fotografia de produtos (roupas e acessórios) em estúdio com fundo branco para a loja virtual da VesteBem. Edição e tratamento de imagens inclusos.",
      urgency: "Média",
      difficulty: "Média",
      freelancerResponsible: "Pedro Lima", 
      technicalDescription: "Fundo infinito branco. Iluminação de 3 pontos. Câmera em tripé para consistência.",
      observation: "Algumas peças de roupa precisaram de mais atenção no tratamento de cor.",
    },
    {
      id: "job-005",
      title: "Retratos Profissionais para LinkedIn",
      client: "Startup Connect",
      date: "01/08/2024",
      status: "Em Andamento",
      details: "Sessão de retratos individuais para perfis de LinkedIn dos fundadores e equipe. Foco em profissionalismo e acessibilidade.", 
      urgency: "Baixa",
      difficulty: "Fácil",
      freelancerResponsible: "Julia Santos", 
      technicalDescription: "Fundo neutro, luz suave e difusa. Direção para poses que transmitam confiança.",
      observation: "Cliente pediu para focar em expressões mais sérias e profissionais.",
    },
  ];

  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const filteredJobs = useMemo(() => {
    const parseDate = (dateString: string) => {
      const [day, month, year] = dateString.split('/').map(Number);
      return new Date(year, month - 1, day);
    };

    const filtered = jobs.filter((job) => {
      const matchesUrgency =
        selectedUrgency === "Todas" || job.urgency === selectedUrgency;
      const matchesDifficulty =
        selectedDifficulty === "Todas" || job.difficulty === selectedDifficulty;
      return matchesUrgency && matchesDifficulty;
    });

    return filtered.sort((a, b) => {
      const dateA = parseDate(a.date);
      const dateB = parseDate(b.date);
      return deadlineSort === 'newest' ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
    });
  }, [jobs, selectedUrgency, selectedDifficulty, deadlineSort]);

  const handleOpenModal = (job: Job, editMode = false) => {
    setSelectedJob({ ...job });
    setIsEditing(editMode);
    setIsViewModalOpen(true);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (selectedJob) {
      const { id, value } = e.target;
      setSelectedJob({ ...selectedJob, [id]: value });
    }
  };

  const handleFreelancerSelectChange = (value: string) => {
    if (selectedJob) {
      setSelectedJob({ ...selectedJob, freelancerResponsible: value });
    }
  };

  const freelancers = [ // Mock list of freelancers for the Select component
    { id: "ana-silva", name: "Ana Silva" },
    { id: "carlos-souza", name: "Carlos Souza" },
    { id: "mariana-costa", name: "Mariana Costa" },
    { id: "pedro-lima", name: "Pedro Lima" },
    { id: "julia-santos", name: "Julia Santos" },
  ];

  const handleSelectChange = (name: 'urgency' | 'difficulty' | 'status', value: string) => {
    if (selectedJob) {
      setSelectedJob({ ...selectedJob, [name]: value as Job['urgency'] | Job['difficulty'] | Job['status'] });
    }
  };

  const handleSaveChanges = () => {
    if (selectedJob) {
      setJobs(
        jobs.map((j) =>
          j.id === selectedJob.id ? selectedJob : j
        )
      );
      setIsEditing(false);
    }
  };

  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-center">
          <h1 className="text-3xl font-bold text-foreground "> Trabalhos</h1>
        </div>        
        
        {/* Filter Section */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
            <label htmlFor="urgency-filter" className="text-sm font-medium">Urgência:</label>
            <Select value={selectedUrgency} onValueChange={setSelectedUrgency}>
              <SelectTrigger id="urgency-filter" className="w-[180px]">
                <SelectValue placeholder="Filtrar por Urgência" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Todas">Todas</SelectItem>
                <SelectItem value="Alta">Alta</SelectItem>
                <SelectItem value="Média">Média</SelectItem>
                <SelectItem value="Baixa">Baixa</SelectItem>
              </SelectContent>
            </Select>
          </div>

            <div className="flex items-center gap-2">
              <label htmlFor="difficulty-filter" className="text-sm font-medium">Dificuldade:</label>
            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger id="difficulty-filter" className="w-[180px]">
                <SelectValue placeholder="Filtrar por Dificuldade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Todas">Todas</SelectItem>
                <SelectItem value="Fácil">Fácil</SelectItem>
                <SelectItem value="Média">Média</SelectItem>
                <SelectItem value="Difícil">Difícil</SelectItem>
              </SelectContent>
            </Select>
          </div>

            <div className="flex items-center gap-2">
              <label htmlFor="deadline-sort" className="text-sm font-medium">Ordenar por Prazo:</label>
              <Select value={deadlineSort} onValueChange={setDeadlineSort}>
                <SelectTrigger id="deadline-sort" className="w-[180px]">
                  <SelectValue placeholder="Ordenar por Prazo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="oldest">curto prazo</SelectItem>
                  <SelectItem value="newest">longo prazo</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Adicionar Nova Tarefa</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>Adicionar Nova Tarefa</DialogTitle>
                <DialogDescription>
                  Preencha os detalhes da nova tarefa abaixo.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="taskName" className="text-right">Nome</Label>
                  <Input id="taskName" placeholder="Ex: Ensaio Corporativo" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="taskDescription" className="text-right pt-2">Descrição</Label>
                  <Textarea id="taskDescription" placeholder="Descreva os detalhes da tarefa..." className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="freelancer" className="text-right">Freelancer</Label>
                  <Select><SelectTrigger className="col-span-3"><SelectValue placeholder="Selecione um freelancer" /></SelectTrigger><SelectContent><SelectItem value="ana-silva">Ana Silva</SelectItem><SelectItem value="carlos-souza">Carlos Souza</SelectItem><SelectItem value="mariana-costa">Mariana Costa</SelectItem></SelectContent></Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="deadline" className="text-right">Prazo</Label>
                  <Input id="deadline" type="date" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="urgency" className="text-right">Urgência</Label>
                  <Select><SelectTrigger className="col-span-3"><SelectValue placeholder="Selecione a urgência" /></SelectTrigger><SelectContent><SelectItem value="Alta">Alta</SelectItem><SelectItem value="Média">Média</SelectItem><SelectItem value="Baixa">Baixa</SelectItem></SelectContent></Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="difficulty" className="text-right">Dificuldade</Label>
                  <Select><SelectTrigger className="col-span-3"><SelectValue placeholder="Selecione a dificuldade" /></SelectTrigger><SelectContent><SelectItem value="Fácil">Fácil</SelectItem><SelectItem value="Média">Média</SelectItem><SelectItem value="Difícil">Difícil</SelectItem></SelectContent></Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Salvar Tarefa</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {filteredJobs.map((job) => {
            const [day, month] = job.date.split('/');
            const deadline = `${day}/${month}`;

            return (
              <Card key={job.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-lg">{job.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow space-y-2">
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Cliente:</span> {job.client}</p>
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Prazo:</span> {deadline}</p>
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Urgência:</span> {job.urgency}</p>
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Freelancer:</span> {job.freelancerResponsible}</p>
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Dificuldade:</span> {job.difficulty}</p>
                </CardContent>
                <CardFooter className="flex justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Abrir menu</span>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleOpenModal(job, false)}>
                        Ler mais
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleOpenModal(job, true)}>
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-500 hover:!text-red-500 hover:!bg-red-500/10" >
                        Excluir tarefa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {selectedJob && (
          <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>{isEditing ? "Editar Tarefa" : selectedJob.title}</DialogTitle>
                <DialogDescription>
                  {isEditing ? "Altere as informações da tarefa abaixo." : "Detalhes completos do trabalho."}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="title" className="text-right">Título</Label>
                  {isEditing ? <Input id="title" value={selectedJob.title} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm">{selectedJob.title}</p>}
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="client" className="text-right">Cliente</Label>
                  {isEditing ? <Input id="client" value={selectedJob.client} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm">{selectedJob.client}</p>}
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="date" className="text-right">Prazo</Label>
                  {isEditing ? <Input id="date" value={selectedJob.date} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm">{selectedJob.date}</p>}
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="freelancerResponsible" className="text-right">Freelancer</Label>
                  {isEditing ? (
                    <Select value={selectedJob.freelancerResponsible} onValueChange={handleFreelancerSelectChange}>
                      <SelectTrigger className="col-span-3"><SelectValue placeholder="Selecione um freelancer" /></SelectTrigger>
                      <SelectContent>{freelancers.map(f => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : <p className="col-span-3 text-sm">{selectedJob.freelancerResponsible}</p>}
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="urgency" className="text-right">Urgência</Label>
                  {isEditing ? (
                    <Select value={selectedJob.urgency} onValueChange={(value) => handleSelectChange('urgency', value)}>
                      <SelectTrigger className="col-span-3"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Alta">Alta</SelectItem><SelectItem value="Média">Média</SelectItem><SelectItem value="Baixa">Baixa</SelectItem></SelectContent>
                    </Select>
                  ) : <p className="col-span-3 text-sm">{selectedJob.urgency}</p>}
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="difficulty" className="text-right">Dificuldade</Label>
                  {isEditing ? (
                    <Select value={selectedJob.difficulty} onValueChange={(value) => handleSelectChange('difficulty', value)}>
                      <SelectTrigger className="col-span-3"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Fácil">Fácil</SelectItem><SelectItem value="Média">Média</SelectItem><SelectItem value="Difícil">Difícil</SelectItem></SelectContent>
                    </Select>
                  ) : <p className="col-span-3 text-sm">{selectedJob.difficulty}</p>}
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="details" className="text-right pt-2">Descrição</Label>
                  {isEditing ? <Textarea id="details" value={selectedJob.details} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm whitespace-pre-wrap">{selectedJob.details}</p>}
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="technicalDescription" className="text-right pt-2">Descrição Técnica</Label>
                  {isEditing ? <Textarea id="technicalDescription" value={selectedJob.technicalDescription} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm whitespace-pre-wrap">{selectedJob.technicalDescription}</p>}
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="observation" className="text-right pt-2">Observação</Label>
                  {isEditing ? <Textarea id="observation" value={selectedJob.observation} onChange={handleInputChange} className="col-span-3" /> : <p className="col-span-3 text-sm whitespace-pre-wrap">{selectedJob.observation}</p>}
                </div>
              </div>
              <DialogFooter>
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
      </main>
    </div>
  );
}