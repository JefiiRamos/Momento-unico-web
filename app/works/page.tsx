"use client";

import { useEffect, useState, useMemo, ChangeEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "../sidebar/page";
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

interface Job {
  id: string;
  title: string;
  client: string;
  date: string;
  status: string;
  details: string;
  urgency: "Alta" | "Média" | "Baixa";
  difficulty: "Fácil" | "Média" | "Difícil";
  freelancerResponsible: string;
  technicalDescription: string;
  observation: string;
}

export default function Works() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // filtros
  const [selectedUrgency, setSelectedUrgency] = useState("Todas");
  const [selectedDifficulty, setSelectedDifficulty] = useState("Todas");
  const [deadlineSort, setDeadlineSort] = useState("newest");

  // Carregar do banco
  const loadJobs = async () => {
    const res = await fetch("/api/works");
    const data = await res.json();
    setJobs(data);
  };

  useEffect(() => {
    loadJobs();
  }, []);

  // Salvar edição no banco
  const handleSaveChanges = async () => {
    if (!selectedJob) return;

    await fetch(`/api/works/${selectedJob.id}`, {
      method: "PUT",
      body: JSON.stringify(selectedJob),
    });

    await loadJobs();
    setIsEditing(false);
  };

  // Criar nova tarefa
  const handleCreateJob = async (formData: any) => {
    await fetch("/api/works", {
      method: "POST",
      body: JSON.stringify(formData),
    });

    setIsViewModalOpen(false);
    loadJobs();
  };

  // Deletar
  const handleDelete = async (id: string) => {
    await fetch(`/api/works/${id}`, { method: "DELETE" });
    loadJobs();
  };

  // Filtros
  const filteredJobs = useMemo(() => {
    // CORREÇÃO APLICADA AQUI: Garante que a data não é undefined antes de usar split
    const parseDate = (str: string | undefined): number => {
      if (!str || typeof str !== 'string' || !str.includes('/')) {
        return 0; // Retorna 0 para que a ordenação não quebre
      }

      const [d, m, y] = str.split("/").map(Number);
      if (isNaN(d) || isNaN(m) || isNaN(y)) {
        return 0; 
      }
      return new Date(y, m - 1, d).getTime();
    };

    const filtered = jobs.filter((job) => {
      const u = selectedUrgency === "Todas" || job.urgency === selectedUrgency;
      const d = selectedDifficulty === "Todas" || job.difficulty === selectedDifficulty;
      return u && d;
    });

    return filtered.sort((a, b) =>
      deadlineSort === "newest"
        ? parseDate(b.date) - parseDate(a.date)
        : parseDate(a.date) - parseDate(b.date)
    );
  }, [jobs, selectedUrgency, selectedDifficulty, deadlineSort]);

  const freelancers = [
    "Ana Silva",
    "Carlos Souza",
    "Mariana Costa",
    "Pedro Lima",
    "Julia Santos",
  ];

  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-center">Trabalhos</h1>

        {/* botão nova tarefa */}
        <Dialog>
          <DialogTrigger asChild><Button>Novo trabalho</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Nova Tarefa</DialogTitle>
            </DialogHeader>

            {/* FORM NOVO */}
            <JobForm onSubmit={handleCreateJob} />
          </DialogContent>
        </Dialog>

        {/* LISTAGEM */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredJobs.map((job) => (
            <Card key={job.id}>
              <CardHeader>
                <CardTitle className="text-lg">{job.title}</CardTitle>
              </CardHeader>

              <CardContent>
                <p><b>Cliente:</b> {job.client}</p>
                <p><b>Prazo:</b> {job.date}</p>
                <p><b>Freelancer:</b> {job.freelancerResponsible}</p>
                <p><b>Urgência:</b> {job.urgency}</p>
              </CardContent>

              <CardFooter className="flex justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost"><MoreVertical /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => {
                      setSelectedJob(job);
                      setIsEditing(false);
                      setIsViewModalOpen(true);
                    }}>
                      Ver detalhes
                    </DropdownMenuItem>

                    <DropdownMenuItem onClick={() => {
                      setSelectedJob(job);
                      setIsEditing(true);
                      setIsViewModalOpen(true);
                    }}>
                      Editar
                    </DropdownMenuItem>

                    <DropdownMenuItem className="text-red-500" onClick={() => handleDelete(job.id)}>
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* modal de leitura/edição */}
        {selectedJob && (
          <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{isEditing ? "Editar Tarefa" : selectedJob.title}</DialogTitle>
              </DialogHeader>

              {isEditing ? (
                <JobForm initial={selectedJob} onSubmit={handleSaveChanges} />
              ) : (
                <JobView job={selectedJob} />
              )}
            </DialogContent>
          </Dialog>
        )}
      </main>
    </div>
  );
}

/* ----------------------------- FORM COMPONENT ----------------------------- */

function JobForm({ initial, onSubmit }: any) {
  const [form, setForm] = useState(
    initial ?? {
      title: "",
      client: "",
      date: "",
      status: "Em Andamento",
      details: "",
      urgency: "Média",
      difficulty: "Média",
      freelancerResponsible: "",
      technicalDescription: "",
      observation: "",
    }
  );

  const handle = (e: any) => {
    setForm({ ...form, [e.target.id]: e.target.value });
  };

  return (
    <div className="grid gap-4">
      <Input id="title" placeholder="Título" value={form.title} onChange={handle} />
      <Input id="client" placeholder="Cliente" value={form.client} onChange={handle} />
      <Input id="date" placeholder="DD/MM/AAAA" value={form.date} onChange={handle} />
      <Textarea id="details" placeholder="Detalhes" value={form.details} onChange={handle} />
      <Textarea id="technicalDescription" placeholder="Descrição técnica" value={form.technicalDescription} onChange={handle} />
      <Textarea id="observation" placeholder="Observação" value={form.observation} onChange={handle} />

      <Button onClick={() => onSubmit(form)}>Salvar</Button>
    </div>
  );
}

/* ----------------------------- VIEW COMPONENT ----------------------------- */

function JobView({ job }: { job: Job }) {
  return (
    <div className="space-y-2">
      <p><b>Cliente:</b> {job.client}</p>
      <p><b>Prazo:</b> {job.date}</p>
      <p><b>Urgência:</b> {job.urgency}</p>
      <p><b>Dificuldade:</b> {job.difficulty}</p>
      <p><b>Detalhes:</b> {job.details}</p>
      <p><b>Descrição técnica:</b> {job.technicalDescription}</p>
      <p><b>Observação:</b> {job.observation}</p>
    </div>
  );
}