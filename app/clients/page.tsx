"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Sidebar from "@/app/sidebar/page";
import { toast } from "react-toastify";
import {
  Users,
  MapPin,
  ShoppingBag,
  MoreVertical,
  Eye,
  Mail,
  Phone,
  Calendar,
  UserCircle,
  Hash,
  Clock,
  Edit,
  Save,
  X,
} from "lucide-react";

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  async function loadClients() {
    try {
      const res = await fetch("/api/clients");
      const data = await res.json();
      setClients(data);
    } catch (error) {
      console.error("Erro ao carregar clientes:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, []);

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setEditForm({
      name: client.name,
      email: client.email,
      phone: client.phone || "",
    });
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (selectedClient) {
      setEditForm({
        name: selectedClient.name,
        email: selectedClient.email,
        phone: selectedClient.phone || "",
      });
    }
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    if (!selectedClient) return;

    try {
      setIsSaving(true);

      const res = await fetch(`/api/clients/${selectedClient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone || null,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Erro ao atualizar cliente");
      }

      const updatedClient = await res.json();

      // Atualizar a lista de clientes
      setClients((prev) =>
        prev.map((client) =>
          client.id === selectedClient.id
            ? {
                ...client,
                name: updatedClient.name,
                email: updatedClient.email,
                phone: updatedClient.phone,
              }
            : client
        )
      );

      // Atualizar o cliente selecionado
      setSelectedClient({
        ...selectedClient,
        name: updatedClient.name,
        email: updatedClient.email,
        phone: updatedClient.phone,
      });

      toast.success("Cliente atualizado com sucesso!");
      setIsEditing(false);
    } catch (error: any) {
      console.error("Erro ao atualizar cliente:", error);
      toast.error(error.message || "Erro ao atualizar cliente");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">
            Todos os Clientes
          </h1>

          <Card className="border-border">
            <CardHeader>
              <CardTitle>Lista de Clientes</CardTitle>
              <CardDescription>
                Informações completas de todos os clientes cadastrados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground">
                  Carregando clientes...
                </p>
              ) : clients.length === 0 ? (
                <p className="text-center text-muted-foreground">
                  Nenhum cliente encontrado.
                </p>
              ) : (
                <div className="space-y-4">
                  {clients.map((client) => (
                    <div
                      key={client.id}
                      className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">
                            {client.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Email: {client.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Abrir menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleViewDetails(client)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                              Ver mais
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>

        {selectedClient && (
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader className="space-y-4 pb-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 ring-4 ring-primary/10">
                    <UserCircle className="h-10 w-10 text-primary" />
                  </div>
                  <div className="flex-1">
                    <DialogTitle className="text-2xl font-bold">
                      {isEditing ? "Editar Cliente" : selectedClient.name}
                    </DialogTitle>
                    <DialogDescription className="text-base mt-1">
                      {isEditing
                        ? "Edite as informações do cliente abaixo"
                        : "Perfil completo do cliente"}
                    </DialogDescription>
                  </div>
                  {!isEditing && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleStartEdit}
                      className="shrink-0"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </DialogHeader>

              <Separator className="my-4" />

              <div className="space-y-6 py-2">
                {/* Informações Pessoais */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground/80 uppercase tracking-wide flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Informações Pessoais
                  </h3>
                  <div className="grid gap-4 pl-6">
                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                        <Hash className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          ID do Cliente
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          #{selectedClient.id}
                        </p>
                      </div>
                    </div>

                    {isEditing ? (
                      <>
                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                            <UserCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-2">
                            <Label htmlFor="edit-name" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Nome
                            </Label>
                            <Input
                              id="edit-name"
                              value={editForm.name}
                              onChange={(e) =>
                                setEditForm({ ...editForm, name: e.target.value })
                              }
                              className="w-full"
                            />
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                            <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-2">
                            <Label htmlFor="edit-email" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Email
                            </Label>
                            <Input
                              id="edit-email"
                              type="email"
                              value={editForm.email}
                              onChange={(e) =>
                                setEditForm({ ...editForm, email: e.target.value })
                              }
                              className="w-full"
                            />
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 shrink-0">
                            <Phone className="h-5 w-5 text-green-600 dark:text-green-400" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-2">
                            <Label htmlFor="edit-phone" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Telefone
                            </Label>
                            <Input
                              id="edit-phone"
                              type="tel"
                              value={editForm.phone}
                              onChange={(e) =>
                                setEditForm({ ...editForm, phone: e.target.value })
                              }
                              className="w-full"
                              placeholder="(00) 00000-0000"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                            <UserCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                              Nome
                            </p>
                            <p className="text-sm font-semibold text-foreground">
                              {selectedClient.name}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                            <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                              Email
                            </p>
                            <a
                              href={`mailto:${selectedClient.email}`}
                              className="text-sm font-medium text-foreground hover:text-primary transition-colors break-all"
                            >
                              {selectedClient.email}
                            </a>
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 shrink-0">
                            <Phone className="h-5 w-5 text-green-600 dark:text-green-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                              Telefone
                            </p>
                            {selectedClient.phone ? (
                              <a
                                href={`tel:${selectedClient.phone}`}
                                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                              >
                                {selectedClient.phone}
                              </a>
                            ) : (
                              <p className="text-sm text-muted-foreground italic">
                                Não informado
                              </p>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Informações da Conta */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground/80 uppercase tracking-wide flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Informações da Conta
                  </h3>
                  <div className="grid gap-4 pl-6">
                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 shrink-0">
                        <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          Cliente Desde
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {new Date(selectedClient.createdAt).toLocaleDateString(
                            "pt-BR",
                            {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            }
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {(() => {
                            const createdDate = new Date(
                              selectedClient.createdAt
                            );
                            const now = new Date();
                            const diffTime = Math.abs(
                              now.getTime() - createdDate.getTime()
                            );
                            const diffDays = Math.ceil(
                              diffTime / (1000 * 60 * 60 * 24)
                            );
                            const diffMonths = Math.floor(diffDays / 30);
                            const diffYears = Math.floor(diffDays / 365);

                            if (diffYears > 0) {
                              return `Há ${diffYears} ${diffYears === 1 ? "ano" : "anos"}`;
                            } else if (diffMonths > 0) {
                              return `Há ${diffMonths} ${diffMonths === 1 ? "mês" : "meses"}`;
                            } else {
                              return `Há ${diffDays} ${diffDays === 1 ? "dia" : "dias"}`;
                            }
                          })()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-4" />

              <DialogFooter className="gap-2">
                {isEditing ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      onClick={handleSaveEdit}
                      disabled={isSaving || !editForm.name || !editForm.email}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {isSaving ? "Salvando..." : "Salvar"}
                    </Button>
                  </>
                ) : (
                  <DialogClose asChild>
                    <Button type="button" variant="outline" size="lg">
                      Fechar
                    </Button>
                  </DialogClose>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
