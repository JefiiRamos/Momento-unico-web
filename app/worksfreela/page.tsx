"use client";

import { useState, useMemo } from "react";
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
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function WorksFreelaPage() {
  // Mock data for demonstration
  const [selectedUrgency, setSelectedUrgency] = useState<string>("Todas");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("Todas");

  const jobs = [
    {
      id: "job-001",
      title: "Ensaio Fotográfico Corporativo",
      client: "Tech Solutions Ltda.",
      date: "15/07/2024",
      status: "Concluído",
      details: "Sessão de fotos para o novo site e material de marketing da Tech Solutions. Inclui retratos da equipe e fotos do escritório.",
      urgency: "Média",
      difficulty: "Média",
      technicalDescription: "Utilizar lente 50mm para retratos e 24-70mm para fotos de ambiente. Iluminação principal com softbox.",
      location: "Escritório da Tech Solutions, Av. Paulista, 123",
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
      technicalDescription: "Duas câmeras com lentes diferentes para garantir cobertura. Usar flash externo para preenchimento.",
      location: "Centro de Convenções, Sala A",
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
      technicalDescription: "Lente grande angular (16-35mm) é essencial. Utilizar tripé para longas exposições se necessário.",
      location: "Condomínio Luxo, Rua das Flores, 456",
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
      technicalDescription: "Fundo infinito branco. Iluminação de 3 pontos. Câmera em tripé para consistência.",
      location: "Estúdio do Fotógrafo",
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
      technicalDescription: "Fundo neutro, luz suave e difusa. Direção para poses que transmitam confiança.",
      location: "Escritório da Startup Connect",
    },
  ];

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesUrgency =
        selectedUrgency === "Todas" || job.urgency === selectedUrgency;
      const matchesDifficulty =
        selectedDifficulty === "Todas" || job.difficulty === selectedDifficulty;
      return matchesUrgency && matchesDifficulty;
    });
  }, [jobs, selectedUrgency, selectedDifficulty]);

  return (
    <div className="flex">
      <Sidebarfreela />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Meus Trabalhos</h1>
        
        {/* Filter Section */}
        <div className="flex flex-wrap gap-4 justify-center mb-8">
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
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Dificuldade:</span> {job.difficulty}</p>
                </CardContent>
                <CardFooter className="flex gap-2">
                  {/* Dialog for "Ler mais" */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex-1">Ler mais</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>{job.title}</DialogTitle>
                        <DialogDescription>
                          Detalhes completos do trabalho.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <p><span className="font-semibold">Cliente:</span> {job.client}</p>
                        <p><span className="font-semibold">Data de Entrega:</span> {job.date}</p>
                        <p><span className="font-semibold">Status:</span> {job.status}</p>
                        <p><span className="font-semibold">Urgência:</span> {job.urgency}</p>
                        <p><span className="font-semibold">Local:</span> {job.location}</p>
                        <p><span className="font-semibold">Dificuldade:</span> {job.difficulty}</p>
                        <p><span className="font-semibold">Descrição:</span> {job.details}</p>
                        <p><span className="font-semibold">Descrição Técnica:</span> {job.technicalDescription}</p>
                      </div>
                      <div className="flex justify-end pt-4 border-t">
                        <Button className="w-full">Enviar e Finalizar</Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Dialog for "Registro de Andamento" */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="secondary" className="flex-1">Registro de Andamento</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Registro de Andamento: {job.title}</DialogTitle>
                        <DialogDescription>
                          Adicione e visualize o progresso da tarefa.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        {/* Placeholder for progress log */}
                        <p className="text-sm text-muted-foreground">Aqui será exibido o histórico de andamento.</p>
                        <Textarea placeholder="Adicionar nova atualização..." />
                      </div>
                      <div className="flex justify-end"><Button>Salvar Andamento</Button></div>
                    </DialogContent>
                  </Dialog>

                  {/* Dialog for "Upload e Finalizar" */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="flex-1">Upload e Finalizar</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Upload de Fotos para {job.title}</DialogTitle>
                        <DialogDescription>
                          Arraste e solte suas fotos aqui ou clique para selecionar os arquivos.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        {/* Placeholder for upload area */}
                        <div className="flex items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/30 transition-colors">
                          <p className="text-muted-foreground">Arraste e solte ou clique para selecionar</p>
                        </div>
                        {/* Hidden file input for actual file selection */}
                        <input type="file" multiple className="hidden" id={`file-upload-${job.id}`} />
                        <div className="grid w-full gap-1.5">
                          <Label htmlFor={`observation-${job.id}`}>Observações (opcional)</Label>
                          <Textarea placeholder="Deixe uma observação para o cliente..." id={`observation-${job.id}`} />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button>Finalizar Upload</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}