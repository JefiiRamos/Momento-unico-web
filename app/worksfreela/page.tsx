"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { Calendar, Clock, User, AlertCircle, Target, MapPin, FileText, Info } from "lucide-react";
import Sidebarfreela from "../sidebarfreela/page";

/* ============================
   TIPAGEM
============================ */
type JobImage = {
  id: number;
  url: string;
  filename: string;
};

type Job = {
  id: number;
  title: string;
  client: string;
  date: string;
  status: string;
  details: string;
  urgency: string;
  difficulty: string;
  technicalDescription: string;
  observation?: string;
  location?: string;
  images?: JobImage[];
};

/* ============================
   HELPERS
============================ */
function formatDate(raw: string | null | undefined): string {
  if (!raw) return "-";
  if (raw.includes("-")) {
    const d = new Date(raw);
    if (!isNaN(d.getTime())) return d.toLocaleDateString("pt-BR");
  }
  return raw;
}

function getStatusInfo(status: string) {
  const s = status?.toUpperCase?.() ?? "";

  switch (s) {
    case "CONCLUIDA":
    case "CONCLUÍDA":
      return {
        label: "Concluído",
        className: "bg-emerald-100 text-emerald-700 border border-emerald-200",
      };
    case "EM_ANDAMENTO":
      return {
        label: "Em andamento",
        className: "bg-amber-100 text-amber-700 border border-amber-200",
      };
    case "PENDENTE":
      return {
        label: "Pendente",
        className: "bg-rose-100 text-rose-700 border border-rose-200",
      };
    default:
      return {
        label: "Aberta",
        className: "bg-sky-100 text-sky-700 border border-sky-200",
      };
  }
}

/* ============================
   COMPONENTE DE UPLOAD
============================ */
function UploadDialog({ job, onUploadSuccess }: { job: Job; onUploadSuccess?: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [observation, setObservation] = useState("");
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset do input apenas quando o diálogo for fechado após upload bem-sucedido
  useEffect(() => {
    if (!open) {
      setFiles([]);
      setObservation("");
    }
  }, [open]);

  function handleAreaClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    if (!input.files || input.files.length === 0) {
      setFiles([]);
      return;
    }

    // Aceita qualquer arquivo que seja uma imagem ou tenha extensão de imagem
    const list = Array.from(input.files).filter((file) => {
      const isImageType = file.type.startsWith("image/");
      const hasImageExt = /\.(jpg|jpeg|png|gif|webp|heic|heif|bmp|svg)$/i.test(
        file.name
      );
      return isImageType || hasImageExt;
    });

    if (list.length > 0) {
      setFiles(list);
    } else {
      setFiles([]);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const list = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    setFiles(list);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
  }

  async function handleUpload() {
    if (!files.length) return;

    try {
      setUploading(true);

      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      if (observation.trim()) {
        formData.append("observation", observation.trim());
      }

      const res = await fetch(`/api/works/${job.id}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Erro desconhecido' }));
        alert(`Erro ao fazer upload: ${errorData.error || 'Erro desconhecido'}`);
        return;
      }

      const result = await res.json();
      
      if (result.success) {
        setFiles([]);
        setObservation("");
        setOpen(false);

        // Reset do input após upload bem-sucedido
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        // Notificar sucesso e recarregar lista
        alert('Fotos enviadas com sucesso! O trabalho foi marcado como concluído.');
        if (onUploadSuccess) {
          onUploadSuccess();
        }
      }
    } catch (err) {
      console.error("UPLOAD FRONT ERROR:", err);
      alert('Erro ao fazer upload. Tente novamente.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex-1" disabled={uploading}>
          {uploading ? "Enviando..." : "Upload e finalizar"}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Upload de fotos para {job.title}</DialogTitle>
          <DialogDescription>
            Arraste e solte suas fotos aqui ou clique para selecionar os
            arquivos.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/30 transition-colors text-center px-4"
            onClick={handleAreaClick}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <p className="text-muted-foreground text-sm mb-1">
              Arraste e solte ou clique para selecionar
            </p>
            {!!files.length && (
              <p className="text-xs text-foreground">
                {files.length} arquivo(s) selecionado(s)
              </p>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="grid w-full gap-1.5">
            <Label>Observações (opcional)</Label>
            <Textarea
              placeholder="Deixe uma observação para o cliente..."
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleUpload} disabled={uploading || !files.length}>
            {uploading ? "Finalizando..." : "Finalizar upload"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================
   MODAL DE DETALHES + IMAGENS
============================ */
function JobDetailsDialog({ job }: { job: Job }) {
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<JobImage[]>([]);
  const [loading, setLoading] = useState(false);

  async function loadImages() {
    try {
      setLoading(true);
      
      // Buscar imagens (WorkImage) e anexos (WorkAttachment que são imagens)
      const [imagesRes, attachmentsRes] = await Promise.all([
        fetch(`/api/works/${job.id}/images`),
        fetch(`/api/works/${job.id}/attachments`)
      ]);

      const allImages: JobImage[] = [];

      // Adicionar imagens (WorkImage)
      if (imagesRes.ok) {
        const imagesData = await imagesRes.json();
        if (Array.isArray(imagesData)) {
          allImages.push(...imagesData.map((img: any) => ({
            id: img.id,
            url: img.url,
            filename: img.filename,
          })));
        }
      }

      // Adicionar anexos que são imagens (WorkAttachment com mimeType de imagem)
      if (attachmentsRes.ok) {
        const attachmentsData = await attachmentsRes.json();
        if (Array.isArray(attachmentsData)) {
          const imageAttachments = attachmentsData
            .filter((att: any) => {
              // Verificar se é uma imagem pelo mimeType ou extensão do arquivo
              const mimeType = att.mimeType || '';
              const filename = att.filename || '';
              const isImageMime = mimeType.startsWith('image/');
              const isImageExt = /\.(jpg|jpeg|png|gif|webp|heic|heif|bmp|svg)$/i.test(filename);
              return isImageMime || isImageExt;
            })
            .map((att: any) => ({
              id: att.id,
              url: att.url,
              filename: att.filename,
            }));
          allImages.push(...imageAttachments);
        }
      }

      setImages(allImages);
    } catch (error) {
      console.error("Erro ao carregar imagens:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) loadImages();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="flex-1">
          Ver mais
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0 border-b">
          <DialogTitle className="text-2xl font-bold">{job.title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Informações completas do trabalho
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4 overflow-y-auto flex-1 space-y-6">
          {/* Informações Gerais */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <div className="h-1 w-1 rounded-full bg-primary"></div>
              Informações Gerais
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Cliente
                  </Label>
                  <p className="text-sm font-semibold text-foreground">{job.client}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 shrink-0">
                  <Calendar className="h-5 w-5 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Prazo de Entrega
                  </Label>
                  <p className="text-sm font-semibold text-foreground">{job.date}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 shrink-0">
                  <MapPin className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Localização
                  </Label>
                  <p className="text-sm font-semibold text-foreground">
                    {job.location || "Não informado"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 shrink-0">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Urgência
                  </Label>
                  <p className="text-sm font-semibold text-foreground">{job.urgency}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/10 shrink-0">
                  <Target className="h-5 w-5 text-rose-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Dificuldade
                  </Label>
                  <p className="text-sm font-semibold text-foreground">{job.difficulty}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-500/10 shrink-0">
                  <Info className="h-5 w-5 text-slate-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                    Status
                  </Label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusInfo(job.status).className}`}>
                    {getStatusInfo(job.status).label}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Detalhes do Projeto */}
          {!!job.details && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Detalhes do Projeto
              </h3>
              <div className="p-4 bg-muted/50 rounded-lg border border-border/50">
                <p className="text-sm text-foreground whitespace-pre-wrap">{job.details}</p>
              </div>
            </div>
          )}

          {/* Descrição Técnica */}
          {!!job.technicalDescription && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Descrição Técnica
              </h3>
              <div className="p-4 bg-muted/50 rounded-lg border border-border/50">
                <p className="text-sm text-foreground whitespace-pre-wrap">{job.technicalDescription}</p>
              </div>
            </div>
          )}

          {/* Observações */}
          {!!job.observation && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" />
                Observações
              </h3>
              <div className="p-4 bg-muted/50 rounded-lg border border-border/50">
                <p className="text-sm text-foreground whitespace-pre-wrap">{job.observation}</p>
              </div>
            </div>
          )}

          {/* Imagens */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <div className="h-1 w-1 rounded-full bg-primary"></div>
              Imagens
            </h3>

            {loading ? (
              <div className="py-12 text-center">
                <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  Carregando imagens...
                </div>
              </div>
            ) : images.length === 0 ? (
              <div className="py-12 text-center p-4 bg-muted/30 rounded-lg border border-dashed">
                <p className="text-sm text-muted-foreground">Nenhuma imagem enviada ainda.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {images.map((img) => (
                  <a
                    key={img.id}
                    href={img.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative overflow-hidden rounded-lg border border-border hover:border-primary transition-all hover:shadow-lg"
                  >
                    <img
                      src={img.url}
                      alt={img.filename}
                      className="object-cover w-full h-40 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================
   PÁGINA PRINCIPAL
============================ */
export default function WorksFreelaPage() {
  const [selectedUrgency, setSelectedUrgency] = useState("Todas");
  const [selectedDifficulty, setSelectedDifficulty] = useState("Todas");
  const [selectedStatus, setSelectedStatus] = useState("Todas");
  const [sortBy, setSortBy] = useState('newest'); // newest, oldest, title-asc, title-desc, status, urgency, difficulty
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/works/freela");
      const data = await res.json();

      const normalized: Job[] = data.map((w: any) => {
        // Prioridade: w.client (campo direto) > clientUserName (do User) > fallback
        let clientName = "Cliente não identificado";
        if (w.client && w.client.trim() !== "" && w.client !== "Cliente Desconhecido") {
          clientName = w.client;
        } else if (w.clientUserName && w.clientUserName.trim() !== "") {
          clientName = w.clientUserName;
        }

        return {
          id: w.id,
          title: w.title,
          client: clientName,
          date: formatDate(w.dueDate),
          status: w.status || "ABERTA",
          details: w.details || "",
          urgency: w.urgency || "Média",
          difficulty: w.difficulty || "Média",
          technicalDescription: w.technicalDescription || "",
          observation: w.observation || undefined,
          location: w.location || "",
        };
      });

      setJobs(normalized);
    } catch (error) {
      console.error("Erro ao carregar trabalhos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    const parseDate = (str: string | undefined): number => {
      if (!str || typeof str !== 'string') {
        return 0;
      }
      // Tenta parsear formato DD/MM/YYYY
      if (str.includes('/')) {
        const [d, m, y] = str.split('/').map(Number);
        if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
          return new Date(y, m - 1, d).getTime();
        }
      }
      // Tenta parsear formato ISO
      const date = new Date(str);
      if (!isNaN(date.getTime())) {
        return date.getTime();
      }
      return 0;
    };

    const normalizeStatusForComparison = (status: string): string => {
      return status
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/_/g, ' ')
        .trim();
    };

    const filtered = jobs.filter((job) => {
      const u = selectedUrgency === "Todas" || job.urgency === selectedUrgency;
      const d = selectedDifficulty === "Todas" || job.difficulty === selectedDifficulty;
      const s = selectedStatus === "Todas" || 
        normalizeStatusForComparison(job.status) === normalizeStatusForComparison(selectedStatus);
      return u && d && s;
    });

    // Ordenação
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return parseDate(b.date) - parseDate(a.date);
        case 'oldest':
          return parseDate(a.date) - parseDate(b.date);
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'title-desc':
          return b.title.localeCompare(a.title);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'urgency':
          const urgencyOrder = { 'Alta': 3, 'Média': 2, 'Baixa': 1 };
          return (urgencyOrder[b.urgency as keyof typeof urgencyOrder] || 0) - 
                 (urgencyOrder[a.urgency as keyof typeof urgencyOrder] || 0);
        case 'difficulty':
          const difficultyOrder = { 'Difícil': 3, 'Média': 2, 'Fácil': 1 };
          return (difficultyOrder[b.difficulty as keyof typeof difficultyOrder] || 0) - 
                 (difficultyOrder[a.difficulty as keyof typeof difficultyOrder] || 0);
        default:
          return parseDate(b.date) - parseDate(a.date);
      }
    });
  }, [jobs, selectedUrgency, selectedDifficulty, selectedStatus, sortBy]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarfreela />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-center">Meus Trabalhos</h1>

        {/* Filtros */}
        <div className="flex flex-wrap gap-4 items-center justify-center">
          {/* Status */}
          <div className="flex items-center gap-2">
            <Label htmlFor="status-filter" className="text-sm font-medium">
              Status:
            </Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger id="status-filter" className="w-[150px]">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Todas">Todas</SelectItem>
                <SelectItem value="aberta">Aberta</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="em andamento">Em Andamento</SelectItem>
                <SelectItem value="concluída">Concluída</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Urgência */}
          <div className="flex items-center gap-2">
            <Label htmlFor="urgency-filter" className="text-sm font-medium">
              Urgência:
            </Label>
            <Select value={selectedUrgency} onValueChange={setSelectedUrgency}>
              <SelectTrigger id="urgency-filter" className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Todas">Todas</SelectItem>
                <SelectItem value="Alta">Alta</SelectItem>
                <SelectItem value="Média">Média</SelectItem>
                <SelectItem value="Baixa">Baixa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Dificuldade */}
          <div className="flex items-center gap-2">
            <Label htmlFor="difficulty-filter" className="text-sm font-medium">
              Dificuldade:
            </Label>
            <Select
              value={selectedDifficulty}
              onValueChange={setSelectedDifficulty}
            >
              <SelectTrigger id="difficulty-filter" className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Todas">Todas</SelectItem>
                <SelectItem value="Fácil">Fácil</SelectItem>
                <SelectItem value="Média">Média</SelectItem>
                <SelectItem value="Difícil">Difícil</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Ordenação */}
          <div className="flex items-center gap-2">
            <Label htmlFor="sort-filter" className="text-sm font-medium">
              Ordenar por:
            </Label>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger id="sort-filter" className="w-[180px]">
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Data (Mais Recente)</SelectItem>
                <SelectItem value="oldest">Data (Mais Antiga)</SelectItem>
                <SelectItem value="title-asc">Título (A-Z)</SelectItem>
                <SelectItem value="title-desc">Título (Z-A)</SelectItem>
                <SelectItem value="status">Status</SelectItem>
                <SelectItem value="urgency">Urgência</SelectItem>
                <SelectItem value="difficulty">Dificuldade</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="flex justify-center py-24">
            <Card className="max-w-md w-full text-center shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">
                  Nenhum trabalho encontrado
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Você ainda não possui trabalhos atribuídos ou os filtros
                  selecionados não retornaram resultados.
                </p>
              </CardHeader>
              <CardFooter className="flex flex-col gap-2 items-center">
                <span className="text-xs text-muted-foreground">
                  Tente ajustar os filtros ou aguarde novos trabalhos serem
                  enviados para você.
                </span>
              </CardFooter>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredJobs.map((job) => {
              const statusInfo = getStatusInfo(job.status);

              return (
                <Card key={job.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="flex justify-between flex-row items-start pb-3">
                    <CardTitle className="text-lg font-semibold pr-2">
                      {job.title}
                    </CardTitle>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                  </CardHeader>

                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-muted-foreground">Cliente: </span>
                        <span className="font-medium">{job.client}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-muted-foreground">Prazo: </span>
                        <span className="font-medium">{job.date}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="text-muted-foreground text-xs">
                            Urgência
                          </span>
                          <p className="font-medium">{job.urgency}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="text-muted-foreground text-xs">
                            Dificuldade
                          </span>
                          <p className="font-medium">{job.difficulty}</p>
                        </div>
                      </div>
                    </div>

                    {job.details && (
                      <div className="pt-2 border-t">
                        <p className="text-muted-foreground text-xs mb-1">
                          Descrição:
                        </p>
                        <p className="text-sm line-clamp-2">{job.details}</p>
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="flex gap-2 pt-4">
                    <JobDetailsDialog job={job} />
                    {statusInfo.label !== "Concluído" && (
                      <UploadDialog job={job} onUploadSuccess={loadJobs} />
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
